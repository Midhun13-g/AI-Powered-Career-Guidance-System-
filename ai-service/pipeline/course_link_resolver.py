"""Resolve the exact page behind a course / learning-target recommendation.

Recommendations only carry a title, so the UI used to fall back to a Google
search whenever it wanted to let a candidate "view the course". Tavily Search is
used here to find the real Udemy/Coursera/official-docs page for that title and
the result is cached on disk, so a given title is only ever looked up once.

When no Tavily key is configured, or nothing confidently matching is found, the
recommendation simply keeps no URL and the frontend falls back to a search link.
"""

import json
import logging
import os
import re
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict, Iterable, List, Optional, Tuple
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

logger = logging.getLogger(__name__)

STORAGE_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "storage")
CACHE_PATH = os.path.join(STORAGE_DIR, "course_links_cache.json")

TAVILY_MAX_RESULTS = int(os.getenv("TAVILY_MAX_RESULTS", "6") or 6)
TAVILY_SEARCH_DEPTH = os.getenv("TAVILY_SEARCH_DEPTH", "basic") or "basic"
DEFAULT_BUDGET_SECONDS = float(os.getenv("COURSE_LINK_BUDGET_SECONDS", "25") or 25)
MAX_WORKERS = int(os.getenv("COURSE_LINK_WORKERS", "6") or 6)

RESOLVED_TTL_SECONDS = 30 * 24 * 3600
UNRESOLVED_TTL_SECONDS = 3 * 24 * 3600

# Provider label -> the domains that host that provider's catalogue.
PROVIDER_DOMAINS = {
    "udemy": ["udemy.com"],
    "coursera": ["coursera.org"],
    "coursera / stanford": ["coursera.org"],
    "coursera / deeplearning.ai": ["coursera.org"],
    "deeplearning.ai": ["deeplearning.ai", "coursera.org"],
    "edx": ["edx.org"],
    "udacity": ["udacity.com"],
    "pluralsight": ["pluralsight.com"],
    "linkedin": ["linkedin.com"],
    "linkedin learning": ["linkedin.com"],
    "codecademy": ["codecademy.com"],
    "datacamp": ["datacamp.com"],
    "kaggle": ["kaggle.com"],
    "educative.io": ["educative.io"],
    "testdriven.io": ["testdriven.io"],
    "scrimba": ["scrimba.com"],
    "frontend masters": ["frontendmasters.com"],
    "nptel": ["nptel.ac.in"],
    "simplilearn": ["simplilearn.com"],
    "great learning": ["mygreatlearning.com", "olympus.mygreatlearning.com"],
    "linux foundation / udemy": ["udemy.com", "training.linuxfoundation.org"],
    "a cloud guru / udemy": ["udemy.com", "acloudguru.com"],
    "google": ["developers.google.com", "grow.google", "cloud.google.com", "coursera.org"],
    "microsoft": ["learn.microsoft.com"],
    "aws": ["aws.amazon.com", "explore.skillbuilder.aws"],
    "freecodecamp": ["freecodecamp.org"],
    "mozilla": ["developer.mozilla.org"],
    "intellipaat": ["intellipaat.com"],
    "scaler": ["scaler.com"],
}

COURSE_PLATFORM_DOMAINS = [
    "udemy.com", "coursera.org", "edx.org", "udacity.com", "pluralsight.com",
    "linkedin.com", "codecademy.com", "datacamp.com", "kaggle.com",
    "educative.io", "scrimba.com", "frontendmasters.com", "nptel.ac.in",
    "simplilearn.com", "mygreatlearning.com", "freecodecamp.org",
    "training.linuxfoundation.org", "acloudguru.com",
]

DOCUMENTATION_DOMAINS = [
    "developer.mozilla.org", "docs.python.org", "react.dev", "nodejs.org",
    "typescriptlang.org", "postgresql.org", "dev.mysql.com", "mongodb.com",
    "redis.io", "docs.oracle.com", "spring.io", "kubernetes.io", "docker.com",
    "docs.docker.com", "learn.microsoft.com", "cloud.google.com",
    "aws.amazon.com", "docs.aws.amazon.com", "redux.js.org", "jestjs.io",
    "vitest.dev", "playwright.dev", "cypress.io", "selenium.dev",
    "docs.pytest.org", "swagger.io", "fastapi.tiangolo.com",
    "docs.djangoproject.com", "flask.palletsprojects.com", "git-scm.com",
    "docs.github.com", "graphql.org", "grpc.io", "kafka.apache.org",
    "spark.apache.org", "tensorflow.org", "pytorch.org", "scikit-learn.org",
    "pandas.pydata.org", "numpy.org", "developer.android.com",
    "reactnative.dev", "flutter.dev", "dart.dev", "getbootstrap.com",
    "tailwindcss.com", "vuejs.org", "svelte.dev", "angular.dev",
    "expressjs.com", "mongoosejs.com", "php.net", "laravel.com",
    "rust-lang.org", "go.dev", "kotlinlang.org", "sqlite.org", "elastic.co",
    "grafana.com", "prometheus.io", "developer.hashicorp.com", "jenkins.io",
    "docs.gitlab.com", "postman.com", "storybook.js.org", "webpack.js.org",
    "vitejs.dev", "eslint.org", "javascript.info", "roadmap.sh",
    "realpython.com", "freecodecamp.org", "geeksforgeeks.org", "w3schools.com",
    "css-tricks.com", "scotch.io", "developer.mozilla.org", "unity.com",
]

# Hosts that never point at a course or a learning resource.
BLOCKED_HOST_FRAGMENTS = (
    "indeed.", "glassdoor.", "naukri.", "ziprecruiter.", "monster.",
    "reddit.", "quora.", "facebook.", "twitter.", "x.com", "instagram.",
    "tiktok.", "pinterest.", "youtube.", "wikipedia.", "medium.", "amazon.",
    "flipkart.", "ebay.", "crunchbase.", "pitchbook.", "upwork.", "fiverr.",
    "researchgate.", "academia.edu", "scribd.",
)

# Filler words that carry no topic signal. Topic words ("learning", "development",
# "machine", ...) must stay: 'Machine Learning' is *about* learning.
STOPWORDS = {
    "the", "a", "an", "and", "or", "for", "with", "to", "of", "in", "on",
    "at", "by", "from", "using", "your", "you", "it", "its", "as", "into",
    "is", "are", "be", "that", "this", "these", "those", "i", "ii", "iii",
    "course", "courses", "online", "class", "classes", "training", "tutorial",
    "tutorials", "bootcamp", "masterclass", "specialization", "specialisation",
    "certification", "certificate", "complete", "guide", "part", "official",
    "docs", "documentation", "self", "paced", "hands", "project", "projects",
    "mastery", "more", "new", "full", "intro", "introduction", "overview",
}

_lock = threading.Lock()
_cache: Optional[Dict[str, Any]] = None
_cache_dirty = False

_client = None
_client_failed = False
_client_lock = threading.Lock()


# --------------------------------------------------------------------------- #
# Tiny helpers
# --------------------------------------------------------------------------- #

def _tokens(text: str) -> set:
    lowered = re.sub(r"[^a-z0-9+#]+", " ", str(text or "").lower())
    return {token for token in lowered.split() if token and token not in STOPWORDS and len(token) > 1}


def _slug(text: str) -> str:
    # Dots are dropped rather than turned into '-' so 'Node.js' -> 'nodejs'.
    cleaned = str(text or "").lower().replace(".", "")
    return re.sub(r"[^a-z0-9]+", "-", cleaned).strip("-")


def _host(url: str) -> str:
    try:
        return (urlparse(url).hostname or "").lower()
    except ValueError:
        return ""


def _is_blocked_host(host: str) -> bool:
    return any(fragment in host for fragment in BLOCKED_HOST_FRAGMENTS)


def _host_in(host: str, domains: Iterable[str]) -> bool:
    return any(host == domain or host.endswith("." + domain) for domain in domains)


def _overlap(expected: str, candidate: str) -> float:
    expected_tokens = _tokens(expected)
    if not expected_tokens:
        return 0.0
    return len(expected_tokens & _tokens(candidate)) / len(expected_tokens)


# --------------------------------------------------------------------------- #
# Tavily client + on-disk cache
# --------------------------------------------------------------------------- #

def _get_client():
    """Return a cached Tavily client, or None when Tavily is not configured.

    The lock matters: lookups run in a thread pool, and without it every worker
    that arrives while the first one is still building the client would see no
    client and silently resolve nothing.
    """
    global _client, _client_failed
    if _client is not None or _client_failed:
        return _client
    with _client_lock:
        if _client is not None or _client_failed:
            return _client
        api_key = (os.getenv("TAVILY_API_KEY") or "").strip()
        if not api_key:
            logger.info("[course-links] TAVILY_API_KEY is not set - course links stay unresolved")
            _client_failed = True
            return None
        try:
            from tavily import TavilyClient
        except ImportError:
            logger.warning("[course-links] tavily-python is not installed - run `pip install -r requirements.txt`")
            _client_failed = True
            return None
        try:
            _client = TavilyClient(api_key=api_key)
        except Exception as ex:  # pragma: no cover - defensive
            logger.warning("[course-links] could not initialise Tavily client: %s", ex)
            _client_failed = True
            return None
    return _client


def _load_cache() -> Dict[str, Any]:
    global _cache
    if _cache is not None:
        return _cache
    _cache = {}
    try:
        if os.path.isfile(CACHE_PATH):
            with open(CACHE_PATH, "r", encoding="utf-8") as handle:
                data = json.load(handle)
            if isinstance(data, dict):
                _cache = data
    except Exception as ex:
        logger.warning("[course-links] could not read %s: %s", CACHE_PATH, ex)
        _cache = {}
    return _cache


def _cache_lookup(key: str) -> Optional[str]:
    with _lock:
        entry = _load_cache().get(key)
    if not isinstance(entry, dict):
        return None
    url = entry.get("url")
    age = time.time() - float(entry.get("ts") or 0)
    ttl = RESOLVED_TTL_SECONDS if url else UNRESOLVED_TTL_SECONDS
    if age > ttl:
        return None
    return url or ""


def _cache_store(key: str, url: Optional[str]) -> None:
    global _cache_dirty
    with _lock:
        _load_cache()[key] = {"url": url or "", "ts": time.time(), "status": "resolved" if url else "unresolved"}
        _cache_dirty = True


def _cache_flush() -> None:
    global _cache_dirty
    with _lock:
        if not _cache_dirty or _cache is None:
            return
        os.makedirs(STORAGE_DIR, exist_ok=True)
        try:
            with open(CACHE_PATH, "w", encoding="utf-8") as handle:
                json.dump(_cache, handle, indent=2, sort_keys=True)
            _cache_dirty = False
        except Exception as ex:
            logger.warning("[course-links] could not write %s: %s", CACHE_PATH, ex)


def _search(query: str, include_domains: Optional[List[str]] = None) -> Optional[List[Dict[str, Any]]]:
    """Run one Tavily query.

    Returns a list of results, or None when the search itself could not run
    (no key, network/API failure). A failed search is never cached as
    'no resource exists', so the next request simply tries again.
    """
    client = _get_client()
    if client is None:
        return None
    params: Dict[str, Any] = {
        "max_results": TAVILY_MAX_RESULTS,
        "search_depth": TAVILY_SEARCH_DEPTH,
    }
    if include_domains:
        params["include_domains"] = include_domains
    try:
        response = client.search(query, **params)
    except TypeError:
        # Older client signatures do not accept every kwarg.
        try:
            response = client.search(query)
        except Exception as ex:
            logger.warning("[course-links] Tavily search failed for %r: %s", query, ex)
            return None
    except Exception as ex:
        logger.warning("[course-links] Tavily search failed for %r: %s", query, ex)
        return None

    results = response.get("results") if isinstance(response, dict) else None
    return [item for item in (results or []) if isinstance(item, dict)]


def _search_ok(query: str, include_domains: Optional[List[str]] = None) -> Tuple[List[Dict[str, Any]], bool]:
    """Search and report whether the lookup actually completed."""
    results = _search(query, include_domains)
    return (results or []), results is not None


# Paths that belong to a course/certification page rather than a blog or docs page.
COURSE_PATH_HINTS = (
    "/course/", "/courses/", "/learn/", "/specializations/", "/professional-certificates/",
    "/projects/", "/certifications/", "/certificate/", "/training/", "/tutorials/",
    "/path/", "/paths/", "/class/", "/classes/", "/bootcamp/",
)
# Listing/blog pages that mention a course without being one.
LISTING_PATH_HINTS = (
    "/blog/", "/articles/", "/news/", "/posts/", "/questions/", "/answers/",
    "/report/", "/reports/", "/collections/", "/topics/", "/topic/", "/tags/",
    "/categories/", "/category/", "/lists/", "/search", "/best-", "-courses",
)

# Query parameters that only carry referral/campaign tracking.
TRACKING_PARAM_KEYS = {
    "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
    "c_correlation_id", "c_tenant_id", "ref", "referrer", "source", "fbclid",
    "gclid", "aff_id", "affid", "campaign_id", "transaction_id", "couponcode",
    "referralcode", "mc_cid", "mc_eid",
}


def _clean_url(url: str) -> str:
    parsed = urlparse(url)
    if not parsed.query:
        return url
    kept = [(key, value) for key, value in parse_qsl(parsed.query, keep_blank_values=True)
            if key.lower() not in TRACKING_PARAM_KEYS]
    return urlunparse(parsed._replace(query=urlencode(kept)))


def _pick_course_result(results: List[Dict[str, Any]], title: str, provider: str) -> Tuple[Optional[str], float]:
    """Best (url, score) for a course title among Tavily results."""
    provider_lower = str(provider or "").lower()
    best_url, best_score = None, 0.0
    for item in results:
        url = _clean_url(str(item.get("url") or "").strip())
        host = _host(url)
        if not url.startswith("http") or not host or _is_blocked_host(host):
            continue
        # Only the title and URL slug count: a blog post's body text mentions the
        # title words without being the course page.
        overlap = _overlap(title, f"{item.get('title') or ''} {url}")
        tavily_score = float(item.get("score") or 0)
        host_bonus = 0.25 if provider_lower and any(
            _host_in(host, domains) for label, domains in PROVIDER_DOMAINS.items() if label in provider_lower
        ) else 0.0
        lower_url = url.lower()
        if any(hint in lower_url for hint in LISTING_PATH_HINTS):
            # A catalogue/"best courses" page is not the course itself; keeping it
            # out lets the next search attempt find the real page.
            continue
        score = 0.6 * overlap + 0.3 * tavily_score + host_bonus
        if any(hint in lower_url for hint in COURSE_PATH_HINTS):
            score += 0.4
        # The exact course page keeps (almost) every distinctive title token; a
        # partial match is only accepted when it sits on the provider's own site.
        confident = overlap >= 0.55 or (host_bonus > 0 and overlap >= 0.32)
        if confident and score > best_score:
            best_url, best_score = url, score
    return best_url, best_score


def resolve_course_url(title: str, provider: str = "", skill: str = "") -> Optional[str]:
    """Return the exact course page for a catalogue title, or None."""
    title = str(title or "").strip()
    provider = str(provider or "").strip()
    if not title:
        return None

    cache_key = f"course|{_slug(title)}|{_slug(provider)}"
    cached = _cache_lookup(cache_key)
    if cached is not None:
        return cached or None

    provider_domains: List[str] = []
    provider_lower = provider.lower()
    for label, domains in PROVIDER_DOMAINS.items():
        if label in provider_lower:
            provider_domains.extend(domains)

    query = " ".join(part for part in (title, provider, "course") if part).strip()
    attempts: List[Optional[List[str]]] = [provider_domains or COURSE_PLATFORM_DOMAINS]
    if provider_domains:
        attempts.append(COURSE_PLATFORM_DOMAINS)
    attempts.append(None)  # last resort: the whole web, still title-checked

    # The provider's own catalogue is tried first and a broader search only runs
    # when it holds nothing that looks like the course.
    url, searched = None, False
    for domains in attempts:
        results, ok = _search_ok(query, domains)
        searched = searched or ok
        url, _ = _pick_course_result(results, title, provider)
        if url:
            break

    if url or searched:
        _cache_store(cache_key, url)
    if url:
        logger.info("[course-links] '%s' (%s) -> %s", title, provider or "unknown provider", url)
    else:
        logger.info("[course-links] no confident course page found for '%s' (%s)", title, provider or "unknown provider")
    return url


# Canonical starting point for the skills this pipeline recommends today. These
# are the technology's own documentation/tutorial entry pages, which is exactly
# the page a learner wants when they click a learning target. Anything not listed
# is resolved with Tavily below.
SKILL_RESOURCES = {
    "aws": "https://aws.amazon.com/getting-started/",
    "amazon web services": "https://aws.amazon.com/getting-started/",
    "ci cd": "https://docs.github.com/en/actions/get-started/quickstart",
    "communication": "https://www.coursera.org/learn/wharton-communication-skills",
    "critical thinking": "https://www.coursera.org/learn/critical-thinking-skills",
    "css": "https://developer.mozilla.org/en-US/docs/Web/CSS",
    "css3": "https://developer.mozilla.org/en-US/docs/Web/CSS",
    "deep learning": "https://docs.pytorch.org/tutorials/beginner/deep_learning_60min_blitz.html",
    "docker": "https://docs.docker.com/get-started/",
    "fastapi": "https://fastapi.tiangolo.com/tutorial/",
    "git": "https://git-scm.com/book/en/v2",
    "html": "https://developer.mozilla.org/en-US/docs/Web/HTML",
    "html5": "https://developer.mozilla.org/en-US/docs/Web/HTML",
    "java": "https://dev.java/learn/",
    "javascript": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
    "jenkins": "https://www.jenkins.io/doc/pipeline/tour/getting-started/",
    "kubernetes": "https://kubernetes.io/docs/tutorials/kubernetes-basics/",
    "bash": "https://www.gnu.org/software/bash/manual/bash.html",
    "linux": "https://ubuntu.com/tutorials/command-line-for-beginners",
    "machine learning": "https://developers.google.com/machine-learning/crash-course",
    "microservices": "https://microservices.io/patterns/index.html",
    "microsoft azure": "https://learn.microsoft.com/en-us/training/azure/",
    "azure": "https://learn.microsoft.com/en-us/training/azure/",
    "mongodb": "https://www.mongodb.com/docs/manual/tutorial/getting-started/",
    "nodejs": "https://nodejs.org/en/learn/getting-started/introduction-to-nodejs",
    "numpy": "https://numpy.org/learn/",
    "pandas": "https://pandas.pydata.org/docs/getting_started/index.html",
    "postgresql": "https://www.postgresql.org/docs/current/tutorial.html",
    "problem solving": "https://www.coursera.org/learn/problem-solving",
    "pytorch": "https://docs.pytorch.org/tutorials/beginner/basics/intro.html",
    "python": "https://docs.python.org/3/tutorial/index.html",
    "react": "https://react.dev/learn",
    "reactjs": "https://react.dev/learn",
    "redis": "https://redis.io/docs/latest/develop/get-started/",
    "rest api": "https://restfulapi.net/",
    "restful api": "https://restfulapi.net/",
    "scikit learn": "https://scikit-learn.org/stable/getting_started.html",
    "sklearn": "https://scikit-learn.org/stable/getting_started.html",
    "shell scripting": "https://www.gnu.org/software/bash/manual/bash.html",
    "spring": "https://spring.io/guides/gs/spring-boot",
    "react hooks": "https://react.dev/learn",
    "react native": "https://reactnative.dev/docs/getting-started",
    "sql": "https://www.postgresql.org/docs/current/tutorial.html",
    "spring boot": "https://spring.io/guides/gs/spring-boot",
    "tailwind css": "https://tailwindcss.com/docs",
    "tensorflow": "https://www.tensorflow.org/tutorials",
    "typescript": "https://www.typescriptlang.org/docs/handbook/intro.html",
}


_RESOURCE_INDEX: Optional[Dict[str, str]] = None


def _resource_index() -> Dict[str, str]:
    global _RESOURCE_INDEX
    if _RESOURCE_INDEX is None:
        _RESOURCE_INDEX = {_slug(key): url for key, url in SKILL_RESOURCES.items()}
    return _RESOURCE_INDEX


def _segments(text: str) -> set:
    """Word segments of a slug, plural-insensitive ('rest-apis' -> {rest, api})."""
    parts = [segment for segment in _slug(text).split("-") if segment]
    return {segment[:-1] if len(segment) > 3 and segment.endswith("s") else segment for segment in parts}


def curated_learning_resource(skill: str) -> Optional[str]:
    """Return the curated documentation link for a well-known skill."""
    slug = _slug(skill)
    if len(slug) < 2:
        return None
    index = _resource_index()
    if slug in index:
        return index[slug]
    # 'React Hooks' -> react.dev, 'REST APIs' -> restfulapi.net, ... Only whole
    # word matches count, so 'Digital Marketing' never matches 'git'.
    skill_segments = _segments(slug)
    candidates = [key for key in index if _segments(key) and _segments(key) <= skill_segments]
    if not candidates:
        return None
    return index[max(candidates, key=len)]


def resolve_learning_target_url(skill: str) -> Optional[str]:
    """Return an official documentation page or a course for a learning target."""
    skill = str(skill or "").strip()
    if not skill:
        return None

    cache_key = f"target|{_slug(skill)}"
    cached = _cache_lookup(cache_key)
    if cached is not None:
        return cached or None

    curated = curated_learning_resource(skill)
    if curated:
        _cache_store(cache_key, curated)
        logger.info("[course-links] learning target '%s' -> %s (curated)", skill, curated)
        return curated

    # The technology's own docs site (typescriptlang.org for TypeScript,
    # nodejs.org for Node.js, docs.docker.com for Docker) is the best target, so
    # search only there when such a site is known.
    own_docs = _doc_domains_for(skill)
    attempts: List[Tuple[List[str], str]] = []
    if own_docs:
        attempts.append((own_docs, f"{skill} official documentation guide"))
    attempts.append((DOCUMENTATION_DOMAINS, f"{skill} official documentation tutorial"))
    # Soft skills ("Attention to detail") and niche topics are taught as courses.
    attempts.append((COURSE_PLATFORM_DOMAINS, f"{skill} course tutorial for beginners"))

    url, searched = None, False
    for domains, query in attempts:
        results, ok = _search_ok(query, domains)
        searched = searched or ok
        url = _pick_learning_result(results, domains, skill)
        if url:
            break

    if url or searched:
        _cache_store(cache_key, url)
    if url:
        logger.info("[course-links] learning target '%s' -> %s", skill, url)
    else:
        logger.info("[course-links] no learning resource found for '%s'", skill)
    return url


# Sites that teach a topic but are not the project's own documentation.
AGGREGATOR_DOMAINS = {
    "w3schools.com", "geeksforgeeks.org", "freecodecamp.org", "javascript.info",
    "realpython.com", "css-tricks.com", "scotch.io", "roadmap.sh",
    "tutorialspoint.com", "learn.microsoft.com", "javatpoint.com", "educative.io",
}


def _skill_tokens(skill: str) -> List[str]:
    """Distinctive lowercase tokens of a skill name, longest first."""
    tokens = [token for token in re.sub(r"[^a-z0-9]+", " ", str(skill or "").lower()).split() if len(token) >= 2]
    return sorted(set(tokens), key=len, reverse=True)


def _brand_match(skill: str, host: str) -> bool:
    """True when the domain belongs to the technology itself.

    'TypeScript' -> typescriptlang.org, 'Node.js' -> nodejs.org,
    'Docker' -> docs.docker.com, 'Spring Boot' -> spring.io.
    """
    labels = [label for label in host.lower().split(".") if len(label) >= 3]
    if not labels:
        return False
    tokens = _skill_tokens(skill)
    for token in tokens:
        # Short words ("js", "ci") match too many unrelated hosts.
        if len(token) < 4 and len(tokens) > 1:
            continue
        for label in labels:
            if label.startswith(token) or token.startswith(label):
                return True
    return False


def _doc_domains_for(skill: str) -> List[str]:
    """Documentation domains that belong to the skill's own project."""
    return [domain for domain in DOCUMENTATION_DOMAINS if _brand_match(skill, domain)]


def _is_listing_url(url: str) -> bool:
    """True for catalogue/search pages such as coursera.org/courses?query=python."""
    parsed = urlparse(url)
    if parsed.query and re.search(r"(query|search|q)=", parsed.query, re.I):
        return True
    last = [part for part in parsed.path.split("/") if part]
    if last and last[-1].lower() in {"courses", "course", "search", "catalog", "categories", "browse", "collections", "explore"}:
        return True
    return False


def _pick_learning_result(results: List[Dict[str, Any]], domains: List[str], skill: str) -> Optional[str]:
    expected = _tokens(skill)
    best_url, best_score = None, 0.0
    for item in results:
        url = str(item.get("url") or "").strip()
        host = _host(url)
        if not url.startswith("http") or not host or _is_blocked_host(host):
            continue
        if not _host_in(host, domains) or _is_listing_url(url):
            continue
        candidate = _tokens(f"{item.get('title') or ''} {url}")
        overlap = len(expected & candidate) / len(expected) if expected else 0.0
        # Every distinctive word of the skill has to appear, otherwise a page that
        # merely mentions one word ("...that require attention") would qualify.
        if expected and expected <= candidate:
            score = 1.0
        elif overlap >= 0.75:
            score = overlap
        else:
            continue
        if _brand_match(skill, host):
            score += 2.0
        elif not _host_in(host, AGGREGATOR_DOMAINS):
            score += 0.5
        path_segments = [part for part in urlparse(url).path.split("/") if part]
        if len(path_segments) <= 2:
            score += 0.25
        # coursera.org/learn/problem-solving is the course itself, not its listing.
        if _segments(skill) and _segments(" ".join(path_segments)) >= _segments(skill):
            score += 0.5
        if score > best_score:
            best_url, best_score = url, score
    return best_url


# --------------------------------------------------------------------------- #
# Payload walking (used by the analysis pipeline and the heal endpoint)
# --------------------------------------------------------------------------- #

_COURSE_KEYS = ("course_name", "courseName", "recommendation_type", "recommendationType")
_URL_KEYS = ("course_url", "courseUrl", "url", "link", "course_link", "courseLink", "href", "website")


def _existing_url(node: Dict[str, Any]) -> Optional[str]:
    for key in _URL_KEYS:
        value = node.get(key)
        if isinstance(value, str) and value.strip().startswith("http"):
            return value.strip()
    return None


def _is_course_entry(node: Any) -> bool:
    if not isinstance(node, dict):
        return False
    title = node.get("course_name") or node.get("courseName") or node.get("title")
    if not isinstance(title, str) or not title.strip():
        return False
    if _existing_url(node):
        return False
    if any(key in node for key in _COURSE_KEYS):
        return True
    # Catalogue-shaped entries without an explicit type still look like courses.
    provider_shaped = ("provider" in node or "difficulty" in node or "base_rating" in node)
    skill_shaped = ("target_skill" in node or "skill" in node)
    return provider_shaped and skill_shaped


def _collect_course_entries(node: Any, found: List[Dict[str, Any]]) -> None:
    if isinstance(node, dict):
        if _is_course_entry(node):
            found.append(node)
            return
        for value in node.values():
            _collect_course_entries(value, found)
    elif isinstance(node, list):
        for item in node:
            _collect_course_entries(item, found)


def _entry_lookup(entry: Dict[str, Any]) -> Tuple[str, Dict[str, str]]:
    """Return (cache key, lookup description) for one course entry."""
    title = str(entry.get("course_name") or entry.get("courseName") or entry.get("title") or "").strip()
    provider = str(entry.get("provider") or "").strip()
    skill = str(entry.get("target_skill") or entry.get("skill") or "").strip()
    rec_type = str(entry.get("recommendation_type") or entry.get("recommendationType") or "").lower()
    is_learning_target = "learning" in rec_type or (not provider and skill and title.lower().startswith(skill.lower()))
    if is_learning_target:
        target = skill or title
        return f"target|{_slug(target)}", {"kind": "target", "skill": target}
    return f"course|{_slug(title)}|{_slug(provider)}", {"kind": "course", "title": title, "provider": provider}


def attach_course_links(payload: Any, budget_seconds: float = DEFAULT_BUDGET_SECONDS) -> Tuple[Any, Dict[str, Any]]:
    """Fill in `course_url` for every course-like entry in a payload, in place."""
    stats = {"entries": 0, "resolved": 0, "unresolved": 0, "from_cache": 0, "skipped": 0}
    entries: List[Dict[str, Any]] = []
    _collect_course_entries(payload, entries)
    stats["entries"] = len(entries)
    if not entries:
        _cache_flush()
        return payload, stats

    if _get_client() is None:
        stats["skipped"] = len(entries)
        return payload, stats

    # One lookup per distinct title/skill, then fan the result out to every entry.
    lookups: Dict[str, Dict[str, str]] = {}
    for entry in entries:
        key, lookup = _entry_lookup(entry)
        lookups.setdefault(key, lookup)

    deadline = time.monotonic() + max(1.0, float(budget_seconds))
    resolved: Dict[str, Optional[str]] = {}

    def _work(item: Tuple[str, Dict[str, str]]) -> Tuple[str, Optional[str], bool]:
        key, lookup = item
        cached = _cache_lookup(key)
        if cached is not None:
            return key, cached or None, True
        if time.monotonic() >= deadline:
            return key, None, False
        if lookup.get("kind") == "target":
            return key, resolve_learning_target_url(lookup.get("skill", "")), False
        return key, resolve_course_url(lookup.get("title", ""), lookup.get("provider", "")), False

    with ThreadPoolExecutor(max_workers=max(1, min(MAX_WORKERS, len(lookups)))) as pool:
        for key, url, was_cached in pool.map(_work, list(lookups.items())):
            resolved[key] = url
            if was_cached:
                stats["from_cache"] += 1

    for entry in entries:
        key, _ = _entry_lookup(entry)
        url = resolved.get(key)
        if url:
            entry["course_url"] = url
            stats["resolved"] += 1
        else:
            stats["unresolved"] += 1

    _cache_flush()
    logger.info(
        "[course-links] resolved %s/%s recommendation links (%s cached)",
        stats["resolved"], stats["entries"], stats["from_cache"],
    )
    return payload, stats
