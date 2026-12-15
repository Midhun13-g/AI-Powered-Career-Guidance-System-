package com.careerguidance.service;

import com.careerguidance.constant.AttemptStatus;
import com.careerguidance.dto.roadmap.RoadmapDtos;
import com.careerguidance.entity.AiCareerAnalysis;
import com.careerguidance.entity.Assessment;
import com.careerguidance.entity.AssessmentAttempt;
import com.careerguidance.entity.CareerPath;
import com.careerguidance.entity.RoadmapEdge;
import com.careerguidance.entity.RoadmapNode;
import com.careerguidance.entity.RoadmapPhase;
import com.careerguidance.entity.StudentNodeProgress;
import com.careerguidance.entity.StudentProfile;
import com.careerguidance.entity.StudentSkill;
import com.careerguidance.entity.TopicResource;
import com.careerguidance.repository.AiCareerAnalysisRepository;
import com.careerguidance.repository.AssessmentAttemptRepository;
import com.careerguidance.repository.AssessmentRepository;
import com.careerguidance.repository.CareerPathRepository;
import com.careerguidance.repository.RoadmapEdgeRepository;
import com.careerguidance.repository.RoadmapNodeRepository;
import com.careerguidance.repository.RoadmapPhaseRepository;
import com.careerguidance.repository.StudentNodeProgressRepository;
import com.careerguidance.repository.StudentProfileRepository;
import com.careerguidance.repository.StudentSkillRepository;
import com.careerguidance.repository.TopicResourceRepository;
import com.careerguidance.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Reads the stored roadmap graph and overlays a student's existing skills,
 * skill gaps and progress. The resume analysis pipeline is reused read-only;
 * nothing here re-runs skill extraction or recommendation.
 */
@Service
public class RoadmapService {

    private static final Logger log = LoggerFactory.getLogger(RoadmapService.class);
    private static final Set<String> VALID_STATUSES = Set.of("NOT_STARTED", "IN_PROGRESS", "COMPLETED");
    private static final List<String> PRICE_ORDER = List.of(
            "OFFICIAL_DOCUMENTATION", "OPEN_SOURCE", "FREE", "FREEMIUM", "PAID", "UNKNOWN");
    private static final String DESCRIPTION_NOTE =
            "The source topic write-up and diagrams are not redistributed here (roadmap.sh licence). "
                    + "Use the original roadmap link for the full explanation.";

    private final CareerPathRepository careerPathRepository;
    private final RoadmapPhaseRepository phaseRepository;
    private final RoadmapNodeRepository nodeRepository;
    private final RoadmapEdgeRepository edgeRepository;
    private final TopicResourceRepository resourceRepository;
    private final StudentNodeProgressRepository progressRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final AiCareerAnalysisRepository analysisRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final AssessmentRepository assessmentRepository;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    public RoadmapService(CareerPathRepository careerPathRepository,
                          RoadmapPhaseRepository phaseRepository,
                          RoadmapNodeRepository nodeRepository,
                          RoadmapEdgeRepository edgeRepository,
                          TopicResourceRepository resourceRepository,
                          StudentNodeProgressRepository progressRepository,
                          StudentSkillRepository studentSkillRepository,
                          StudentProfileRepository studentProfileRepository,
                          AiCareerAnalysisRepository analysisRepository,
                          AssessmentAttemptRepository attemptRepository,
                          AssessmentRepository assessmentRepository,
                          UserRepository userRepository,
                          ObjectMapper objectMapper) {
        this.careerPathRepository = careerPathRepository;
        this.phaseRepository = phaseRepository;
        this.nodeRepository = nodeRepository;
        this.edgeRepository = edgeRepository;
        this.resourceRepository = resourceRepository;
        this.progressRepository = progressRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.studentProfileRepository = studentProfileRepository;
        this.analysisRepository = analysisRepository;
        this.attemptRepository = attemptRepository;
        this.assessmentRepository = assessmentRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
    }

    // ------------------------------------------------------------------ list

    @Transactional(readOnly = true)
    public List<RoadmapDtos.Summary> listPaths(Long userId) {
        return listPaths(userId, null);
    }

    @Transactional(readOnly = true)
    public List<RoadmapDtos.Summary> listPaths(Long userId, String roadmapType) {
        List<CareerPath> paths = careerPathRepository.findAll(
                Sort.by(Sort.Order.desc("hasGraph"), Sort.Order.asc("name")));
        String normalizedType = (roadmapType == null || roadmapType.isBlank() || "all".equalsIgnoreCase(roadmapType))
                ? null
                : roadmapType.trim().toUpperCase();
        // Aggregate once instead of walking every graph for every catalogue row.
        Map<String, Integer> totals = new HashMap<>();
        for (Object[] row : nodeRepository.countTopicsByPath()) {
            totals.put((String) row[0], ((Number) row[1]).intValue());
        }
        Map<String, Integer> completedByPath = new HashMap<>();
        if (userId != null) {
            for (Object[] row : progressRepository.countCompletedTopicsByPath(userId)) {
                completedByPath.put((String) row[0], ((Number) row[1]).intValue());
            }
        }
        List<RoadmapDtos.Summary> out = new ArrayList<>(paths.size());
        for (CareerPath path : paths) {
            String type = normalizedType(path);
            if (normalizedType != null && !normalizedType.equals(type)) {
                continue;
            }
            int fallback = path.getTopicCount() == null ? 0 : path.getTopicCount();
            int total = path.isHasGraph() ? totals.getOrDefault(path.getId(), fallback) : fallback;
            int completed = path.isHasGraph() ? completedByPath.getOrDefault(path.getId(), 0) : 0;
            out.add(new RoadmapDtos.Summary(
                    path.getId(), path.getName(), path.getCategory(), type, path.getDescription(),
                    path.getRoadmapUrl(), total, path.isHasGraph(), completed, total,
                    percent(completed, total)));
        }
        return out;
    }

    private String normalizedType(CareerPath path) {
        return path.getRoadmapType() == null || path.getRoadmapType().isBlank()
                ? "SKILL"
                : path.getRoadmapType().toUpperCase();
    }

    private RoadmapDtos.Summary summary(CareerPath path, Long userId, PersonalizationContext context) {
        int total = path.getTopicCount() == null ? 0 : path.getTopicCount();
        int completed = 0;
        if (path.isHasGraph()) {
            List<RoadmapNode> leaves = leaves(path.getId());
            total = leaves.size();
            Map<String, String> stored = storedStatuses(userId, path.getId());
            completed = (int) leaves.stream()
                    .filter(node -> isComplete(effectiveStatus(node, stored, context)))
                    .count();
        }
        return new RoadmapDtos.Summary(
                path.getId(), path.getName(), path.getCategory(), normalizedType(path), path.getDescription(),
                path.getRoadmapUrl(), total, path.isHasGraph(), completed, total,
                percent(completed, total));
    }

    // ----------------------------------------------------------------- graph

    @Transactional(readOnly = true)
    public RoadmapDtos.Graph getGraph(Long userId, String slug) {
        CareerPath path = careerPathRepository.findById(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Career path not found: " + slug));
        if (!path.isHasGraph()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "No visual roadmap is available for this career path yet.");
        }

        List<RoadmapNode> nodes = nodeRepository.findByPathIdOrderByOrderIndexAsc(slug);
        List<RoadmapEdge> edges = edgeRepository.findByPathId(slug);
        PersonalizationContext context = context(userId);
        Map<String, String> stored = storedStatuses(userId, slug);

        Map<String, Long> resourceCounts = new HashMap<>();
        for (TopicResource resource : resourceRepository.findByNodePathId(slug)) {
            resourceCounts.merge(resource.getNode().getId(), 1L, Long::sum);
        }
        Map<String, Long> childCounts = new HashMap<>();
        for (RoadmapNode node : nodes) {
            if (node.getParent() != null) {
                childCounts.merge(node.getParent().getId(), 1L, Long::sum);
            }
        }

        Map<String, List<RoadmapNode>> incoming = incomingMainEdges(edges);
        Set<String> recommended = recommend(nodes, stored, context);

        List<RoadmapDtos.Node> nodeDtos = new ArrayList<>(nodes.size());
        for (RoadmapNode node : nodes) {
            nodeDtos.add(nodeDto(node, stored, context, incoming, recommended,
                    resourceCounts.getOrDefault(node.getId(), 0L).intValue(),
                    childCounts.getOrDefault(node.getId(), 0L).intValue()));
        }

        List<RoadmapDtos.Phase> phases = phaseRepository.findByPathIdOrderByOrderIndexAsc(slug).stream()
                .map(phase -> new RoadmapDtos.Phase(phase.getPhaseKey(), phase.getName(), phase.getOrderIndex()))
                .toList();

        List<RoadmapDtos.Edge> edgeDtos = edges.stream()
                .map(edge -> new RoadmapDtos.Edge(edge.getId(), edge.getSource().getId(),
                        edge.getTarget().getId(), edge.getEdgeType()))
                .toList();

        List<RoadmapNode> leaves = leaves(slug);
        int completed = (int) leaves.stream()
                .filter(node -> isComplete(effectiveStatus(node, stored, context)))
                .count();

        RoadmapDtos.Summary summary = new RoadmapDtos.Summary(
                path.getId(), path.getName(), path.getCategory(), normalizedType(path), path.getDescription(),
                path.getRoadmapUrl(), leaves.size(), true, completed, leaves.size(),
                percent(completed, leaves.size()));

        return new RoadmapDtos.Graph(summary, phases, nodeDtos, edgeDtos,
                new LinkedHashMap<>(stored), personalization(context, leaves, stored, recommended));
    }

    // ----------------------------------------------------------------- detail

    @Transactional(readOnly = true)
    public RoadmapDtos.Detail getNodeDetail(Long userId, String nodeId) {
        RoadmapNode node = nodeRepository.findById(nodeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Roadmap node not found: " + nodeId));
        CareerPath path = node.getPath();
        PersonalizationContext context = context(userId);
        Map<String, String> stored = storedStatuses(userId, path.getId());

        List<RoadmapEdge> edges = edgeRepository.findByPathId(path.getId());
        Map<String, List<RoadmapNode>> incoming = incomingMainEdges(edges);
        Set<String> recommended = recommend(nodeRepository.findByPathIdOrderByOrderIndexAsc(path.getId()), stored, context);

        List<TopicResource> resources = new ArrayList<>(resourceRepository.findByNodeId(nodeId));
        resources.sort(Comparator
                .comparingInt((TopicResource r) -> priceRank(r.getPricingType()))
                .thenComparing(TopicResource::getTitle, String.CASE_INSENSITIVE_ORDER));

        List<RoadmapDtos.Resource> resourceDtos = resources.stream()
                .map(r -> new RoadmapDtos.Resource(r.getTitle(), r.getProvider(), r.getUrl(),
                        r.getResourceType(), r.getPricingType(), r.getVerificationStatus()))
                .toList();

        List<RoadmapDtos.Subtopic> subtopics = nodeRepository.findByParentIdOrderByOrderIndexAsc(nodeId).stream()
                .map(child -> new RoadmapDtos.Subtopic(child.getId(), child.getTitle(), child.getNodeType()))
                .toList();

        List<RoadmapDtos.Prerequisite> prerequisites = incoming.getOrDefault(nodeId, List.of()).stream()
                .map(source -> new RoadmapDtos.Prerequisite(source.getId(), source.getTitle(),
                        effectiveStatus(source, stored, context)))
                .toList();

        List<RoadmapDtos.Assessment> assessments = relatedAssessments(node);
        RoadmapDtos.Node nodeDto = nodeDto(node, stored, context, incoming, recommended,
                resourceDtos.size(), subtopics.size());

        List<String> focus = new ArrayList<>();
        focus.add("Study " + node.getTitle());
        for (RoadmapDtos.Subtopic subtopic : subtopics.stream().limit(6).toList()) {
            focus.add("Work through " + subtopic.title());
        }

        StudentNodeProgress progress = progressRepository.findByStudentIdAndNodeId(userId, nodeId).orElse(null);

        return new RoadmapDtos.Detail(nodeDto, node.getDescription(), DESCRIPTION_NOTE, focus,
                subtopics, prerequisites, resourceDtos, assessments,
                personalization(context, leaves(path.getId()), stored, recommended),
                path.getRoadmapUrl(), progress == null ? "NONE" : progress.getMasterySource());
    }

    // --------------------------------------------------------------- progress

    @Transactional
    public RoadmapDtos.ProgressUpdate updateProgress(Long userId, String nodeId, String status) {
        if (status == null || !VALID_STATUSES.contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Status must be NOT_STARTED, IN_PROGRESS or COMPLETED.");
        }
        RoadmapNode node = nodeRepository.findById(nodeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Roadmap node not found: " + nodeId));
        String slug = node.getPath().getId();
        PersonalizationContext context = context(userId);
        Map<String, String> stored = storedStatuses(userId, slug);

        if ("COMPLETED".equals(status) && isLocked(node, incomingMainEdges(edgeRepository.findByPathId(slug)), stored, context)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Complete the prerequisite topics before marking this node complete.");
        }

        StudentNodeProgress row = progressRepository.findByStudentIdAndNodeId(userId, nodeId)
                .orElseGet(() -> {
                    StudentNodeProgress fresh = new StudentNodeProgress();
                    fresh.setStudent(userRepository.getReferenceById(userId));
                    fresh.setNode(node);
                    return fresh;
                });
        row.setStatus(status);
        row.setMasterySource("SELF");
        progressRepository.save(row);

        stored.put(nodeId, status);
        return progressUpdate(userId, node, slug, stored, context);
    }

    @Transactional
    public RoadmapDtos.ValidationResult validateMastery(Long userId, String nodeId) {
        RoadmapNode node = nodeRepository.findById(nodeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Roadmap node not found: " + nodeId));
        String slug = node.getPath().getId();
        PersonalizationContext context = context(userId);
        Map<String, String> stored = storedStatuses(userId, slug);

        for (AssessmentAttempt attempt : attemptRepository.findByStudentIdOrderByStartedAtDesc(userId)) {
            if (attempt.getStatus() != AttemptStatus.SUBMITTED) {
                continue;
            }
            Assessment assessment = attempt.getAssessment();
            if (assessment == null) {
                continue;
            }
            boolean relevant = textMatchesNode(assessment.getTitle() + " " + assessment.getCategory(), node);
            double passing = assessment.getPassingPercentage() == null ? 60.0 : assessment.getPassingPercentage();
            double scored = attempt.getPercentage() == null ? 0.0 : attempt.getPercentage();
            if (relevant && scored >= passing) {
                StudentNodeProgress row = progressRepository.findByStudentIdAndNodeId(userId, nodeId)
                        .orElseGet(() -> {
                            StudentNodeProgress fresh = new StudentNodeProgress();
                            fresh.setStudent(userRepository.getReferenceById(userId));
                            fresh.setNode(node);
                            return fresh;
                        });
                row.setStatus("COMPLETED");
                row.setMasterySource("ASSESSMENT");
                progressRepository.save(row);
                stored.put(nodeId, "COMPLETED");
                return new RoadmapDtos.ValidationResult(true,
                        "Mastery validated by \"" + assessment.getTitle() + "\" (" + Math.round(scored) + "%).",
                        progressUpdate(userId, node, slug, stored, context));
            }
        }

        return new RoadmapDtos.ValidationResult(false,
                "No passed assessment covers this topic yet. Take a related assessment to validate mastery.",
                progressUpdate(userId, node, slug, stored, context));
    }

    // ------------------------------------------------------------- personalization

    private PersonalizationContext context(Long userId) {
        Map<String, String> known = new LinkedHashMap<>();
        for (StudentSkill skill : studentSkillRepository.findByStudentId(userId)) {
            if (skill.getSkill() != null && skill.getSkill().getSkillName() != null) {
                known.putIfAbsent(skill.getSkill().getSkillName(), skill.getSkill().getSkillName());
            }
        }
        Optional<StudentProfile> profile = studentProfileRepository.findByUserId(userId);
        profile.ifPresent(p -> {
            if (p.getSkills() != null) {
                p.getSkills().stream().filter(s -> s != null && !s.isBlank())
                        .forEach(s -> known.putIfAbsent(s.trim(), s.trim()));
            }
        });

        Set<String> knownNormalized = new HashSet<>();
        known.keySet().forEach(skill -> knownNormalized.add(normalize(skill)));

        List<String> missing = new ArrayList<>();
        Set<String> missingNormalized = new LinkedHashSet<>();
        AiCareerAnalysis latest = analysisRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream().findFirst().orElse(null);
        if (latest != null) {
            JsonNode gaps = parseJson(latest.getSkillGaps());
            if (gaps != null && gaps.isArray()) {
                for (JsonNode gap : gaps) {
                    String skill = text(gap, "skill");
                    if (skill != null && !skill.isBlank()) {
                        missing.add(skill.trim());
                        missingNormalized.add(normalize(skill));
                    }
                }
            }
            if (missing.isEmpty()) {
                JsonNode priorities = parseJson(latest.getLearningPriorities());
                if (priorities != null && priorities.isArray()) {
                    for (JsonNode priority : priorities) {
                        if (priority.isTextual() && !priority.asText().isBlank()) {
                            missing.add(priority.asText().trim());
                            missingNormalized.add(normalize(priority.asText()));
                        }
                    }
                }
            }
        }

        return new PersonalizationContext(
                knownNormalized,
                new ArrayList<>(known.keySet()),
                missing,
                missingNormalized,
                latest == null ? null : latest.getSelectedRoleId(),
                latest != null);
    }

    private RoadmapDtos.Personalization personalization(PersonalizationContext context, List<RoadmapNode> leaves,
                                                        Map<String, String> stored, Set<String> recommended) {
        int mastered = 0;
        for (RoadmapNode leaf : leaves) {
            if ("MASTERED".equals(effectiveStatus(leaf, stored, context))) {
                mastered++;
            }
        }
        return new RoadmapDtos.Personalization(
                context.knownSkills().stream().limit(40).toList(),
                context.missingSkills().stream().limit(20).toList(),
                context.targetRole(), context.hasAnalysis(), mastered, recommended.size());
    }

    private Set<String> recommend(List<RoadmapNode> nodes, Map<String, String> stored, PersonalizationContext context) {
        if (context.missingNormalized().isEmpty()) {
            return Set.of();
        }
        return nodes.stream()
                .filter(node -> isLearnable(node.getNodeType()))
                .filter(node -> !isComplete(effectiveStatus(node, stored, context)))
                .filter(node -> matchesSkills(node, context.missingNormalized()))
                .sorted(Comparator
                        .comparingInt((RoadmapNode n) -> n.getPhase() == null ? 99 : n.getPhase().getOrderIndex())
                        .thenComparingInt(RoadmapNode::getOrderIndex))
                .limit(6)
                .map(RoadmapNode::getId)
                .collect(java.util.stream.Collectors.toCollection(LinkedHashSet::new));
    }

    // ------------------------------------------------------------------ helpers

    private RoadmapDtos.Node nodeDto(RoadmapNode node, Map<String, String> stored, PersonalizationContext context,
                                     Map<String, List<RoadmapNode>> incoming, Set<String> recommended,
                                     int resourceCount, int childCount) {
        String status = effectiveStatus(node, stored, context);
        return new RoadmapDtos.Node(
                node.getId(),
                node.getParent() == null ? null : node.getParent().getId(),
                node.getTitle(),
                node.getNodeType(),
                node.getPhase() == null ? null : node.getPhase().getPhaseKey(),
                node.getPhase() == null ? null : node.getPhase().getName(),
                node.getMarker(),
                node.getX(), node.getY(), node.getWidth(), node.getHeight(), node.getOrderIndex(),
                splitSkills(node.getSkillsCsv()),
                node.getSourceTopicId(), node.getSourceFile(), node.getExternalUrl(),
                status,
                isLocked(node, incoming, stored, context),
                recommended.contains(node.getId()),
                "MASTERED".equals(status),
                resourceCount,
                childCount);
    }

    /** Topic, subtopic and alternative nodes are the units a learner can mark. */
    private static boolean isLearnable(String nodeType) {
        return "TOPIC".equals(nodeType) || "SUBTOPIC".equals(nodeType) || "ALTERNATIVE".equals(nodeType);
    }

    private List<RoadmapNode> leaves(String slug) {
        return nodeRepository.findByPathIdOrderByOrderIndexAsc(slug).stream()
                .filter(node -> isLearnable(node.getNodeType()))
                .toList();
    }

    private Map<String, String> storedStatuses(Long userId, String slug) {
        Map<String, String> stored = new HashMap<>();
        for (StudentNodeProgress row : progressRepository.findByStudentIdAndNodePathId(userId, slug)) {
            stored.put(row.getNode().getId(), row.getStatus());
        }
        return stored;
    }

    private Map<String, List<RoadmapNode>> incomingMainEdges(List<RoadmapEdge> edges) {
        Map<String, List<RoadmapNode>> incoming = new HashMap<>();
        for (RoadmapEdge edge : edges) {
            if (!"MAIN".equals(edge.getEdgeType())) {
                continue;
            }
            incoming.computeIfAbsent(edge.getTarget().getId(), key -> new ArrayList<>()).add(edge.getSource());
        }
        return incoming;
    }

    /**
     * Only leaf prerequisites lock a node. Group/root connectors are visual
     * structure, not gating conditions, and group rows are not markable.
     */
    private boolean isLocked(RoadmapNode node, Map<String, List<RoadmapNode>> incoming,
                             Map<String, String> stored, PersonalizationContext context) {
        if (!isLearnable(node.getNodeType())) {
            return false;
        }
        for (RoadmapNode source : incoming.getOrDefault(node.getId(), List.of())) {
            if (!isLearnable(source.getNodeType())) {
                continue;
            }
            String sourceStatus = effectiveStatus(source, stored, context);
            if (!isComplete(sourceStatus)) {
                return true;
            }
        }
        return false;
    }

    private String effectiveStatus(RoadmapNode node, Map<String, String> stored, PersonalizationContext context) {
        String status = stored.getOrDefault(node.getId(), "NOT_STARTED");
        if ("COMPLETED".equals(status)) {
            return "COMPLETED";
        }
        if (matchesSkills(node, context.knownNormalized())) {
            return "MASTERED";
        }
        return status;
    }

    private boolean isComplete(String status) {
        return "COMPLETED".equals(status) || "MASTERED".equals(status);
    }

    private boolean matchesSkills(RoadmapNode node, Set<String> normalizedSkills) {
        if (normalizedSkills.isEmpty() || node.getSkillsCsv() == null) {
            return false;
        }
        for (String raw : node.getSkillsCsv().split("\\|")) {
            String candidate = normalize(raw);
            if (candidate.length() < 3) {
                continue;
            }
            if (normalizedSkills.contains(candidate)) {
                return true;
            }
            if (candidate.length() > 5) {
                for (String skill : normalizedSkills) {
                    if (skill.length() > 5 && (skill.contains(candidate) || candidate.contains(skill))) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    private boolean textMatchesNode(String text, RoadmapNode node) {
        String haystack = normalize(text);
        if (haystack.isEmpty()) {
            return false;
        }
        Set<String> needles = new LinkedHashSet<>();
        needles.add(normalize(node.getTitle()));
        needles.addAll(splitSkills(node.getSkillsCsv()).stream().map(RoadmapService::normalize).toList());
        for (String needle : needles) {
            if (needle.length() >= 3 && haystack.contains(needle)) {
                return true;
            }
        }
        return false;
    }

    private List<RoadmapDtos.Assessment> relatedAssessments(RoadmapNode node) {
        List<RoadmapDtos.Assessment> out = new ArrayList<>();
        for (Assessment assessment : assessmentRepository.findAll()) {
            if (out.size() >= 3) {
                break;
            }
            if (textMatchesNode(assessment.getTitle() + " " + assessment.getCategory(), node)) {
                out.add(new RoadmapDtos.Assessment(assessment.getId(), assessment.getTitle(),
                        assessment.getCategory(), assessment.getDifficulty(),
                        assessment.getTotalQuestions(), assessment.getStatus() == null ? null : assessment.getStatus().name()));
            }
        }
        return out;
    }

    private RoadmapDtos.ProgressUpdate progressUpdate(Long userId, RoadmapNode node, String slug,
                                                      Map<String, String> stored, PersonalizationContext context) {
        List<RoadmapNode> leaves = leaves(slug);
        int completed = (int) leaves.stream()
                .filter(leaf -> isComplete(effectiveStatus(leaf, stored, context)))
                .count();
        StudentNodeProgress row = progressRepository.findByStudentIdAndNodeId(userId, node.getId()).orElse(null);
        return new RoadmapDtos.ProgressUpdate(node.getId(),
                stored.getOrDefault(node.getId(), "NOT_STARTED"),
                row == null ? "SELF" : row.getMasterySource(),
                percent(completed, leaves.size()));
    }

    private static List<String> splitSkills(String csv) {
        if (csv == null || csv.isBlank()) {
            return List.of();
        }
        List<String> out = new ArrayList<>();
        for (String part : csv.split("\\|")) {
            String trimmed = part.trim();
            if (!trimmed.isEmpty()) {
                out.add(trimmed);
            }
        }
        return out;
    }

    // ------------------------------------------------------------------ goal & courses

    @Transactional(readOnly = true)
    public RoadmapDtos.CareerGoal getCareerGoal(Long userId) {
        if (userId == null) {
            return new RoadmapDtos.CareerGoal(null, null, null, null, null, false);
        }
        Optional<StudentProfile> profileOpt = studentProfileRepository.findByUserId(userId);
        String slug = profileOpt.map(StudentProfile::getCareerGoalSlug).orElse(null);
        String name = profileOpt.map(StudentProfile::getCareerGoal).orElse(null);

        if ((slug == null || slug.isBlank()) && (name == null || name.isBlank())) {
            AiCareerAnalysis latest = analysisRepository.findByUserIdOrderByCreatedAtDesc(userId)
                    .stream()
                    .findFirst()
                    .orElse(null);
            if (latest != null && latest.getSelectedRoleId() != null && !latest.getSelectedRoleId().isBlank()) {
                name = latest.getSelectedRoleId();
            }
        }

        CareerPath matched = resolveCareerPath(slug, name);
        if (matched != null) {
            return new RoadmapDtos.CareerGoal(
                    matched.getId(),
                    matched.getName(),
                    matched.getCategory(),
                    normalizedType(matched),
                    matched.getRoadmapUrl(),
                    matched.isHasGraph());
        }
        return new RoadmapDtos.CareerGoal(slug, name, null, null, null, false);
    }

    @Transactional
    public RoadmapDtos.CareerGoal setCareerGoal(Long userId, String goalSlug, String goalName) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        CareerPath matched = resolveCareerPath(goalSlug, goalName);
        String resolvedSlug = matched != null ? matched.getId() : (goalSlug != null && !goalSlug.isBlank() ? goalSlug.trim() : null);
        String resolvedName = matched != null ? matched.getName() : (goalName != null && !goalName.isBlank() ? goalName.trim() : resolvedSlug);
        if (resolvedName == null || resolvedName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A career goal slug or name is required.");
        }

        StudentProfile profile = studentProfileRepository.findByUserId(userId).orElseGet(() -> {
            StudentProfile created = new StudentProfile();
            created.setUser(userRepository.getReferenceById(userId));
            return created;
        });
        profile.setCareerGoalSlug(resolvedSlug);
        profile.setCareerGoal(resolvedName);
        studentProfileRepository.save(profile);

        if (matched != null) {
            return new RoadmapDtos.CareerGoal(
                    matched.getId(),
                    matched.getName(),
                    matched.getCategory(),
                    normalizedType(matched),
                    matched.getRoadmapUrl(),
                    matched.isHasGraph());
        }
        return new RoadmapDtos.CareerGoal(resolvedSlug, resolvedName, null, null, null, false);
    }

    @Transactional(readOnly = true)
    public RoadmapDtos.GoalCoursesResponse getGoalCourses(Long userId) {
        RoadmapDtos.CareerGoal goal = getCareerGoal(userId);
        if (goal.goalSlug() == null || goal.goalSlug().isBlank()) {
            return new RoadmapDtos.GoalCoursesResponse(goal, List.of());
        }
        List<TopicResource> resources = resourceRepository.findByNodePathId(goal.goalSlug());
        List<RoadmapDtos.GoalCourse> courses = resources.stream()
                .filter(res -> res.getUrl() != null && !res.getUrl().isBlank())
                .sorted(Comparator.comparingInt((TopicResource res) -> priceRank(res.getPricingType()))
                        .thenComparing(res -> res.getNode() != null ? res.getNode().getOrderIndex() : 0))
                .map(res -> new RoadmapDtos.GoalCourse(
                        res.getNode() != null ? res.getNode().getId() : null,
                        res.getNode() != null ? res.getNode().getTitle() : "Topic",
                        res.getNode() != null && res.getNode().getPhase() != null ? res.getNode().getPhase().getName() : "Core",
                        res.getTitle(),
                        res.getProvider(),
                        res.getUrl(),
                        res.getResourceType(),
                        res.getPricingType()))
                .toList();
        return new RoadmapDtos.GoalCoursesResponse(goal, courses);
    }

    private CareerPath resolveCareerPath(String slug, String name) {
        if (slug != null && !slug.isBlank()) {
            Optional<CareerPath> byId = careerPathRepository.findById(slug.trim().toLowerCase());
            if (byId.isPresent()) {
                return byId.get();
            }
        }
        if (name != null && !name.isBlank()) {
            String target = normalize(name);
            List<CareerPath> all = careerPathRepository.findAll();
            for (CareerPath path : all) {
                if (normalize(path.getId()).equals(target) || normalize(path.getName()).equals(target)) {
                    return path;
                }
            }
            for (CareerPath path : all) {
                String normName = normalize(path.getName());
                if (!normName.isEmpty() && (target.contains(normName) || normName.contains(target))) {
                    return path;
                }
            }
        }
        return null;
    }

    private static int priceRank(String pricingType) {
        int index = pricingType == null ? -1 : PRICE_ORDER.indexOf(pricingType);
        return index < 0 ? 99 : index;
    }

    private static double percent(int completed, int total) {
        if (total <= 0) {
            return 0.0;
        }
        return Math.round((completed * 1000.0) / total) / 10.0;
    }

    private JsonNode parseJson(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readTree(raw);
        } catch (Exception ex) {
            log.debug("Could not parse stored analysis JSON: {}", ex.getMessage());
            return null;
        }
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        return value == null || value.isNull() ? null : value.asText();
    }

    private static String normalize(String value) {
        if (value == null) {
            return "";
        }
        StringBuilder out = new StringBuilder(value.length());
        for (char ch : value.toLowerCase().toCharArray()) {
            if (Character.isLetterOrDigit(ch)) {
                out.append(ch);
            }
        }
        return out.toString();
    }

    private record PersonalizationContext(
            Set<String> knownNormalized,
            List<String> knownSkills,
            List<String> missingSkills,
            Set<String> missingNormalized,
            String targetRole,
            boolean hasAnalysis
    ) {
    }
}
