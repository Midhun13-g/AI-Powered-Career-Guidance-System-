import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Controls, MiniMap, ReactFlow, ReactFlowProvider, useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  FiArrowLeft, FiCheckCircle, FiChevronRight, FiCompass, FiExternalLink, FiLayers, FiMaximize,
  FiSearch, FiTarget, FiTrendingUp, FiZap,
} from 'react-icons/fi';
import api from '../../services/api';
import RoadmapDetailPanel from '../../components/roadmap/RoadmapDetailPanel';
import RoadmapLegend from '../../components/roadmap/RoadmapLegend';
import { nodeTypes } from '../../components/roadmap/DesignNodes';
import OuterEdge from '../../components/roadmap/OuterEdge';
import {
  computeLayout, handlesFor, levelOfPhase, LEVELS,
  GUTTER_LEFT, GUTTER_RIGHT, WING_LEFT_END, WING_RIGHT_START,
} from '../../roadmap/layout';

const edgeTypes = { outer: OuterEdge };

const NODE_TYPE = {
  ROOT: 'root',
  TOPIC: 'topic',
  SUBTOPIC: 'subtopic',
  ALTERNATIVE: 'alternative',
  RESOURCE: 'resource',
  LABEL: 'label',
  GROUPFRAME: 'groupframe',
};

function Stat({ icon: Icon, label, value, tone = 'text-neutral-900' }) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5">
      <Icon size={12} className="text-neutral-400" />
      <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400">{label}</span>
      <span className={`text-[11px] font-black ${tone}`}>{value}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ explorer */

const ROADMAP_TYPE_TABS = [
  { id: 'ALL', label: 'All Roadmaps' },
  { id: 'ROLE', label: 'Role-based' },
  { id: 'SKILL', label: 'Skill-based' },
];

function RoadmapCard({ path, activeGoalSlug, onSetGoal, settingGoalSlug }) {
  const available = path.hasGraph;
  const isRole = (path.roadmapType || '').toUpperCase() === 'ROLE';
  const isGoal = activeGoalSlug && activeGoalSlug === path.id;
  const saving = settingGoalSlug === path.id;

  const card = (
    <div className={`flex h-full flex-col justify-between rounded-xl border bg-white p-4 transition ${
      isGoal
        ? 'border-[#0038FF] ring-2 ring-[#0038FF]/15 shadow-sm'
        : available
          ? 'border-neutral-200 hover:border-[#0038FF]/40 hover:shadow-md'
          : 'border-neutral-100 opacity-80'
    }`}>
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-black leading-snug text-neutral-900">{path.name}</h3>
          <div className="flex shrink-0 items-center gap-1">
            <span className={`rounded-full px-2 py-0.5 text-[9px] font-bold ${
              isRole ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'
            }`}>
              {isRole ? 'Role' : 'Skill'}
            </span>
            {available
              ? <span className="rounded-full bg-[#0038FF]/10 px-2 py-0.5 text-[9px] font-bold text-[#0038FF]">Interactive</span>
              : <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[9px] font-bold text-neutral-400">Catalogue</span>}
          </div>
        </div>
        <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
          {path.category || 'Uncategorised'}
        </p>
      </div>
      <div className="mt-4 space-y-2.5">
        <div className="flex items-center justify-between text-[10px] font-semibold text-neutral-500">
          <span>{path.topicCount} topics</span>
          {available && <span>{path.completionPercent}% complete</span>}
        </div>
        {available && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
            <div className="h-full rounded-full bg-[#0038FF]" style={{ width: `${path.completionPercent}%` }} />
          </div>
        )}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {available ? (
            <Link
              to={`/roadmaps/${path.id}`}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-[#0038FF] hover:underline"
            >
              Open visual roadmap
              <FiChevronRight size={11} />
            </Link>
          ) : (
            <span className="text-[10px] font-bold text-neutral-400">Graph not imported yet</span>
          )}
          <button
            type="button"
            disabled={saving || isGoal}
            onClick={() => onSetGoal(path)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
              isGoal
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-[#0038FF] hover:bg-blue-50 hover:text-[#0038FF]'
            }`}
          >
            {isGoal ? <><FiCheckCircle size={10} /> Active Goal</> : saving ? 'Saving…' : <><FiTarget size={10} /> Set as Goal</>}
          </button>
        </div>
      </div>
    </div>
  );
  return <div key={path.id}>{card}</div>;
}

function PathExplorer({ paths, loading, goal, onSetGoal, settingGoalSlug }) {
  const [query, setQuery] = useState('');
  const [roadmapType, setRoadmapType] = useState('ROLE');
  const [category, setCategory] = useState('all');

  const typeCounts = useMemo(() => {
    const roleCount = paths.filter((p) => (p.roadmapType || '').toUpperCase() === 'ROLE').length;
    const skillCount = paths.length - roleCount;
    return { ALL: paths.length, ROLE: roleCount, SKILL: skillCount };
  }, [paths]);

  const pathsByType = useMemo(() => {
    if (roadmapType === 'ALL') return paths;
    return paths.filter((p) => ((p.roadmapType || 'SKILL').toUpperCase() === roadmapType));
  }, [paths, roadmapType]);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(pathsByType.map((p) => p.category).filter(Boolean)))],
    [pathsByType],
  );

  useEffect(() => {
    if (category !== 'all' && !categories.includes(category)) {
      setCategory('all');
    }
  }, [categories, category]);

  const filtered = useMemo(() => pathsByType.filter((path) => {
    const matchesQuery = !query.trim()
      || path.name.toLowerCase().includes(query.trim().toLowerCase());
    const matchesCategory = category === 'all' || path.category === category;
    return matchesQuery && matchesCategory;
  }), [pathsByType, query, category]);

  const roleFiltered = useMemo(
    () => filtered.filter((p) => (p.roadmapType || '').toUpperCase() === 'ROLE'),
    [filtered],
  );
  const skillFiltered = useMemo(
    () => filtered.filter((p) => (p.roadmapType || 'SKILL').toUpperCase() !== 'ROLE'),
    [filtered],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#0038FF]">Career roadmaps</p>
          <h1 className="mt-1 text-2xl font-black tracking-tight text-neutral-900">
            Visual learning paths
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-neutral-500">
            Structured learning journeys inspired by roadmap.sh: switch between Role-based career paths
            and Skill-based technology tracks, each grouped into interactive sections.
          </p>
        </div>
        <div className="relative">
          <FiSearch size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search career paths"
            className="w-56 rounded-lg border border-neutral-200 bg-white py-1.5 pl-7 pr-2 text-xs text-neutral-700 outline-none focus:border-[#0038FF]"
          />
        </div>
      </div>

      {goal?.goalName && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0038FF]/25 bg-blue-50/70 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0038FF] text-white">
              <FiTarget size={15} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#0038FF]">Active Career Goal</p>
              <p className="text-sm font-black text-neutral-900">{goal.goalName}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {goal.hasGraph && goal.goalSlug && (
              <Link
                to={`/roadmaps/${goal.goalSlug}`}
                className="rounded-lg bg-[#0038FF] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#0029cc]"
              >
                Open Visual Map
              </Link>
            )}
            <Link
              to="/courses"
              className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0038FF] hover:bg-blue-50"
            >
              Recommended Courses
            </Link>
            <Link
              to="/assessments/coding"
              className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0038FF] hover:bg-blue-50"
            >
              Coding Practice
            </Link>
            <Link
              to="/assessments/categories"
              className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0038FF] hover:bg-blue-50"
            >
              Assessments
            </Link>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 pb-3">
        {ROADMAP_TYPE_TABS.map((tab) => {
          const active = roadmapType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoadmapType(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? 'border-[#0038FF] bg-[#0038FF] text-white shadow-sm'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:border-blue-200 hover:text-[#0038FF]'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                active ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-500'
              }`}>
                {typeCounts[tab.id] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {categories.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCategory(item)}
            className={`rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
              category === item
                ? 'border-[#0038FF] bg-blue-50 text-[#0038FF]'
                : 'border-neutral-200 bg-white text-neutral-500 hover:border-blue-200'
            }`}
          >
            {item === 'all' ? 'All categories' : item}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-xs text-neutral-500">Loading career paths…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-200 bg-white p-8 text-center">
          <p className="text-xs font-semibold text-neutral-500">No roadmaps match your current filters.</p>
        </div>
      ) : roadmapType === 'ALL' ? (
        <div className="space-y-6">
          {roleFiltered.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-neutral-700">
                  Role-based Roadmaps ({roleFiltered.length})
                </h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {roleFiltered.map((path) => (
                  <RoadmapCard
                    key={path.id}
                    path={path}
                    activeGoalSlug={goal?.goalSlug}
                    onSetGoal={onSetGoal}
                    settingGoalSlug={settingGoalSlug}
                  />
                ))}
              </div>
            </section>
          )}
          {skillFiltered.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-neutral-700">
                  Skill-based Roadmaps ({skillFiltered.length})
                </h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {skillFiltered.map((path) => (
                  <RoadmapCard
                    key={path.id}
                    path={path}
                    activeGoalSlug={goal?.goalSlug}
                    onSetGoal={onSetGoal}
                    settingGoalSlug={settingGoalSlug}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((path) => (
            <RoadmapCard
              key={path.id}
              path={path}
              activeGoalSlug={goal?.goalSlug}
              onSetGoal={onSetGoal}
              settingGoalSlug={settingGoalSlug}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------- canvas */

function RoadmapWorkspace({ graph, setGraph, goal, onSetGoal, settingGoalSlug }) {
  const { fitView, setCenter, setViewport } = useReactFlow();
  const canvasRef = useRef(null);
  const [layout, setLayout] = useState(null);
  const [layoutBusy, setLayoutBusy] = useState(true);
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [level, setLevel] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const fitted = useRef(false);

  const nodesById = useMemo(() => new Map(graph.nodes.map((node) => [node.id, node])), [graph.nodes]);

  useEffect(() => {
    let cancelled = false;
    setLayoutBusy(true);
    computeLayout(graph, { collapsed, level })
      .then((result) => {
        if (cancelled) return;
        setLayout(result);
        setLayoutBusy(false);
      })
      .catch(() => {
        if (!cancelled) {
          setLayoutBusy(false);
          setFeedback({ type: 'error', text: 'Could not lay out the roadmap.' });
        }
      });
    return () => { cancelled = true; };
  }, [graph, collapsed, level]);

  const toggleGroup = useCallback((groupId) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  }, []);

  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return new Set();
    return new Set(graph.nodes
      .filter((node) => node.title?.toLowerCase().includes(term))
      .map((node) => node.id));
  }, [graph.nodes, query]);

  const searchResults = useMemo(() => {
    if (!query.trim()) return [];
    return graph.nodes.filter((node) => matches.has(node.id)).slice(0, 7);
  }, [graph.nodes, matches, query]);

  const rfNodes = useMemo(() => {
    if (!layout) return [];
    const content = [];
    layout.positions.forEach((position, id) => {
      const node = nodesById.get(id);
      if (!node) return;
      const highlight = matches.size > 0 && matches.has(id);
      const childCount = graph.nodes.filter((candidate) => candidate.parentId === id).length;
      content.push({
        id,
        type: NODE_TYPE[node.nodeType] || 'subtopic',
        position: { x: position.x, y: position.y },
        data: {
          node,
          level: levelOfPhase(node.phaseId),
          pathName: graph.path?.name,
          groupTitle: layout.titles.get(id) || '',
          childCount,
          collapsed: collapsed.has(id),
          onToggle: toggleGroup,
          highlight,
          dimmed: matches.size > 0 && !highlight,
        },
        style: { width: position.width, height: position.height },
        draggable: false,
        selectable: node.nodeType !== 'GROUPFRAME',
        zIndex: node.nodeType === 'GROUPFRAME' ? 1 : 2,
      });
    });
    return content;
  }, [layout, nodesById, matches, toggleGroup, collapsed, graph.nodes, graph.path]);

  const rfEdges = useMemo(() => {
    if (!layout) return [];
    return graph.edges
      .filter((edge) => layout.positions.has(edge.source) && layout.positions.has(edge.target))
      .map((edge) => {
        const from = layout.positions.get(edge.source);
        const to = layout.positions.get(edge.target);
        const main = edge.type === 'MAIN';
        const sourceNode = nodesById.get(edge.source);
        const targetNode = nodesById.get(edge.target);
        const related = (targetNode?.parentId === edge.source && sourceNode?.nodeType !== 'GROUPFRAME')
          || (sourceNode?.parentId === edge.target && targetNode?.nodeType !== 'GROUPFRAME');
        // A topic and its own wing chips are always joined side to side.
        const simple = related && to.x < from.x
          ? { sourceHandle: 'left', targetHandle: 't-right' }
          : related && to.x > from.x
            ? { sourceHandle: 'right', targetHandle: 't-left' }
            : handlesFor(from, to);
        const anchor = (box, handle) => {
          if (handle === 'left') return { x: box.x, y: box.y + box.height / 2 };
          if (handle === 'right') return { x: box.x + box.width, y: box.y + box.height / 2 };
          if (handle === 'top') return { x: box.x + box.width / 2, y: box.y };
          return { x: box.x + box.width / 2, y: box.y + box.height };
        };

        // Does the plain connector pass over another card? If so (or if it points
        // back up the map) it is routed down a free gutter instead.
        const p0 = anchor(from, simple.sourceHandle);
        const p3 = anchor(to, simple.targetHandle.replace('t-', ''));
        const horizontal = simple.sourceHandle === 'left' || simple.sourceHandle === 'right';
        const mid = horizontal ? (p0.x + p3.x) / 2 : (p0.y + p3.y) / 2;
        const polyline = horizontal
          ? [p0, { x: mid, y: p0.y }, { x: mid, y: p3.y }, p3]
          : [p0, { x: p0.x, y: mid }, { x: p3.x, y: mid }, p3];

        let blocked = false;
        for (let index = 0; index < polyline.length - 1 && !blocked; index += 1) {
          const a = polyline[index];
          const b = polyline[index + 1];
          for (const [id, box] of layout.positions) {
            if (id === edge.source || id === edge.target) continue;
            // Group boxes are backgrounds: a line may pass over them.
            if (nodesById.get(id)?.nodeType === 'GROUPFRAME') continue;
            const length = Math.hypot(b.x - a.x, b.y - a.y);
            const steps = Math.max(2, Math.ceil(length / 6));
            for (let step = 0; step <= steps; step += 1) {
              const x = a.x + ((b.x - a.x) * step) / steps;
              const y = a.y + ((b.y - a.y) * step) / steps;
              if (x > box.x + 3 && x < box.x + box.width - 3
                && y > box.y + 3 && y < box.y + box.height - 3) {
                blocked = true;
                break;
              }
            }
            if (blocked) break;
          }
        }

        const routed = blocked || to.y < from.y - 120;
        const fromCenter = from.x + from.width / 2;
        const toCenter = to.x + to.width / 2;
        const side = fromCenter < WING_LEFT_END
          ? 'left'
          : fromCenter >= WING_RIGHT_START
            ? 'right'
            : toCenter < layout.width / 2 ? 'left' : 'right';
        const corridorX = side === 'left' ? GUTTER_LEFT : GUTTER_RIGHT;
        const sourceHandle = routed
          ? (corridorX >= fromCenter ? 'right' : 'left')
          : simple.sourceHandle;
        const targetHandle = routed
          ? (corridorX >= toCenter ? 't-right' : 't-left')
          : simple.targetHandle;
        return {
          id: edge.id,
          source: edge.source,
          target: edge.target,
          type: routed ? 'outer' : 'smoothstep',
          pathOptions: { borderRadius: 10 },
          sourceHandle,
          targetHandle,
          data: routed ? { corridorX, side } : undefined,
          style: {
            stroke: '#2b78e4',
            strokeWidth: main ? 1.9 : 1.7,
            strokeDasharray: main ? undefined : '2 4',
            strokeLinecap: 'round',
            opacity: main ? 0.9 : 0.7,
          },
        };
      });
  }, [graph.edges, layout, nodesById]);

  useEffect(() => {
    if (!layout || fitted.current) return;
    const root = graph.nodes.find((node) => node.nodeType === 'ROOT');
    const position = root ? layout.positions.get(root.id) : null;
    if (!position) return;
    fitted.current = true;
    const width = canvasRef.current?.clientWidth || 900;
    const zoom = width < 640 ? 0.55 : 0.88;
    requestAnimationFrame(() => setViewport({
      x: width / 2 - (position.x + position.width / 2) * zoom,
      y: 16,
      zoom,
    }));
  }, [layout, graph.nodes, setViewport]);

  const focusNode = useCallback((node) => {
    const position = layout?.positions.get(node.id);
    if (!position) return;
    setCenter(position.x + node.width / 2, position.y + node.height / 2, { zoom: 1.05, duration: 400 });
  }, [layout, setCenter]);

  const loadDetail = useCallback(async (nodeId) => {
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/api/roadmaps/nodes/${nodeId}`);
      setDetail(data);
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.message || 'Could not load topic details.' });
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const selectNode = useCallback((nodeId) => {
    setSelectedId(nodeId);
    setFeedback(null);
    loadDetail(nodeId);
  }, [loadDetail]);

  const onNodeClick = useCallback((_, node) => {
    selectNode(node.id);
  }, [selectNode]);

  const handleProgress = async (status) => {
    if (!selectedId) return;
    setSaving(true);
    setFeedback(null);
    try {
      const { data } = await api.put(`/api/roadmaps/nodes/${selectedId}/progress`, { status });
      setGraph((current) => {
        if (!current) return current;
        return {
          ...current,
          nodes: current.nodes.map((node) => (
            node.id === data.nodeId
              ? { ...node, status: data.status, mastered: data.masterySource !== 'SELF' && data.status === 'COMPLETED' }
              : node
          )),
          path: { ...current.path, completionPercent: data.completionPercent },
        };
      });
      setDetail((current) => (
        current && current.node.id === data.nodeId
          ? { ...current, node: { ...current.node, status: data.status } }
          : current
      ));
      setFeedback({ type: 'ok', text: `Progress saved: ${status.toLowerCase().replace('_', ' ')}.` });
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.message || 'Could not save progress.' });
    } finally {
      setSaving(false);
    }
  };

  const handleValidate = async () => {
    if (!selectedId) return;
    setValidating(true);
    setFeedback(null);
    try {
      const { data } = await api.post(`/api/roadmaps/nodes/${selectedId}/validate`);
      setFeedback({ type: data.validated ? 'ok' : 'error', text: data.message });
      if (data.validated) {
        setGraph((current) => {
          if (!current) return current;
          return {
            ...current,
            nodes: current.nodes.map((node) => (
              node.id === data.progress.nodeId ? { ...node, status: data.progress.status, mastered: true } : node
            )),
            path: { ...current.path, completionPercent: data.progress.completionPercent },
          };
        });
      }
    } catch (error) {
      setFeedback({ type: 'error', text: error.response?.data?.message || 'Could not validate mastery.' });
    } finally {
      setValidating(false);
    }
  };

  const personalization = graph.personalization || {};
  const selectedNode = selectedId ? nodesById.get(selectedId) : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/roadmaps"
            className="rounded-lg border border-neutral-200 bg-white p-2 text-neutral-500 hover:border-blue-200 hover:text-[#0038FF]"
            aria-label="Back to career roadmaps"
          >
            <FiArrowLeft size={14} />
          </Link>
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#0038FF]">
              {graph.path.category || 'Career path'}
            </p>
            <h1 className="truncate text-xl font-black tracking-tight text-neutral-900">
              {graph.path.name}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Stat icon={FiLayers} label="Topics" value={graph.path.totalTopics} />
          <Stat icon={FiTrendingUp} label="Complete" value={`${graph.path.completionPercent}%`} tone="text-[#0038FF]" />
          <Stat icon={FiTarget} label="Target" value={personalization.targetRole || 'No analysis'} />
          <Stat icon={FiZap} label="Gaps" value={personalization.missingSkills?.length ?? 0} tone="text-fuchsia-600" />
          <Stat icon={FiCompass} label="Mastered" value={personalization.masteredNodes ?? 0} tone="text-emerald-600" />
          <button
            type="button"
            disabled={settingGoalSlug === graph.path.id || goal?.goalSlug === graph.path.id}
            onClick={() => onSetGoal(graph.path)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
              goal?.goalSlug === graph.path.id
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-[#0038FF] bg-[#0038FF] text-white hover:bg-[#0029cc]'
            }`}
          >
            {goal?.goalSlug === graph.path.id
              ? <><FiCheckCircle size={12} /> Active Goal</>
              : settingGoalSlug === graph.path.id
                ? 'Saving…'
                : <><FiTarget size={12} /> Set as My Goal</>}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-white p-2">
        <div className="relative">
          <FiSearch size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search 155 topics…"
            className="w-56 rounded-lg border border-neutral-200 py-1.5 pl-7 pr-2 text-xs outline-none focus:border-[#0038FF]"
          />
          {searchResults.length > 0 && (
            <div className="absolute left-0 top-full z-30 mt-1 w-72 overflow-hidden rounded-lg border border-neutral-200 bg-white shadow-lg">
              {searchResults.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => {
                    setQuery('');
                    focusNode(node);
                    selectNode(node.id);
                  }}
                  className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-[11px] font-semibold text-neutral-700 hover:bg-blue-50"
                >
                  <span className="truncate">{node.title}</span>
                  <span className="shrink-0 text-[9px] font-bold uppercase text-neutral-400">{node.nodeType}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <select
          value={level}
          onChange={(event) => setLevel(event.target.value)}
          className="rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-neutral-600 outline-none focus:border-[#0038FF]"
          aria-label="Filter by level"
        >
          {LEVELS.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setCollapsed(new Set(layout?.toggleable || []))}
          className="rounded-lg border border-neutral-200 px-2 py-1.5 text-[10px] font-bold text-neutral-600 hover:border-blue-200"
        >
          Collapse groups
        </button>
        <button
          type="button"
          onClick={() => setCollapsed(new Set())}
          className="rounded-lg border border-neutral-200 px-2 py-1.5 text-[10px] font-bold text-neutral-600 hover:border-blue-200"
        >
          Expand all
        </button>
        <button
          type="button"
          onClick={() => fitView({ padding: 0.08, duration: 350 })}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2 py-1.5 text-[10px] font-bold text-neutral-600 hover:border-blue-200"
        >
          <FiMaximize size={11} /> Fit
        </button>
        {layoutBusy && <span className="text-[10px] font-semibold text-neutral-400">laying out…</span>}
        {graph.path.roadmapUrl && (
          <a
            href={graph.path.roadmapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-[10px] font-bold text-neutral-400 hover:text-[#0038FF]"
          >
            Source roadmap <FiExternalLink size={10} />
          </a>
        )}
      </div>

      <RoadmapLegend />

      <div
        ref={canvasRef}
        className="relative h-[calc(100vh-320px)] min-h-[620px] overflow-hidden rounded-2xl border border-slate-200 bg-white [color-scheme:light]"
        style={{
          backgroundImage: 'radial-gradient(circle, #e6ebf2 1px, transparent 1px)',
          backgroundSize: '26px 26px',
        }}
      >
        <ReactFlow
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          colorMode="light"
          style={{ background: 'transparent' }}
          onNodeClick={onNodeClick}
          onPaneClick={() => { setSelectedId(null); setDetail(null); }}
          minZoom={0.08}
          maxZoom={1.6}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable
          panOnScroll
          selectionOnDrag={false}
          proOptions={{ hideAttribution: true }}
        >
          <Controls showInteractive={false} position="bottom-left" />
          <MiniMap
            pannable
            zoomable
            position="bottom-right"
            className="hidden rounded-lg border border-slate-200 md:block"
            style={{ width: 168, height: 126, background: '#ffffff' }}
            nodeColor={(node) => {
              if (node.type === 'topic') return '#fdf3bf';
              if (node.type === 'alternative') return '#ddd6fe';
              if (node.type === 'resource') return '#e2e8f0';
              if (node.type === 'groupframe') return '#ffffff';
              return '#fdfbe8';
            }}
            maskColor="rgba(248,250,252,0.65)"
          />
        </ReactFlow>

        {selectedId && (
          <RoadmapDetailPanel
            detail={detail}
            loading={detailLoading}
            level={selectedNode ? levelOfPhase(selectedNode.phaseId) : null}
            onClose={() => { setSelectedId(null); setDetail(null); setFeedback(null); }}
            onProgress={handleProgress}
            onValidate={handleValidate}
            onSelectNode={(nodeId) => {
              const node = nodesById.get(nodeId);
              if (node) focusNode(node);
              selectNode(nodeId);
            }}
            saving={saving}
            validating={validating}
            feedback={feedback}
          />
        )}

        {!selectedId && feedback && (
          <div className={`absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-lg border px-3 py-1.5 text-[11px] font-semibold shadow ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}>
            {feedback.text}
          </div>
        )}
      </div>

      <p className="text-[10px] leading-relaxed text-neutral-400">
        All {graph.nodes.length} nodes and {graph.edges.length} connectors come from the official roadmap.sh
        export: solid lines are main-path links, dotted lines are links whose order is not strict.
        The spine-and-chips composition and the group boxes are drawn from the export&apos;s own grouping
        for readability, not learning dependencies. Topic write-ups are not copied — use the source
        roadmap link for the licensed explanation.
      </p>
    </div>
  );
}

/* --------------------------------------------------------------------- page */

export default function RoadmapPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [paths, setPaths] = useState([]);
  const [pathsLoading, setPathsLoading] = useState(true);
  const [graph, setGraph] = useState(null);
  const [graphLoading, setGraphLoading] = useState(false);
  const [goal, setGoal] = useState(null);
  const [settingGoalSlug, setSettingGoalSlug] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setPathsLoading(true);
    Promise.all([
      api.get('/api/roadmaps'),
      api.get('/api/roadmaps/goal').catch(() => ({ data: null })),
    ])
      .then(([pathsRes, goalRes]) => {
        if (!active) return;
        setPaths(Array.isArray(pathsRes.data) ? pathsRes.data : []);
        if (goalRes?.data?.goalName || goalRes?.data?.goalSlug) {
          setGoal(goalRes.data);
        }
      })
      .catch(() => { if (active) setError('Could not load career paths.'); })
      .finally(() => { if (active) setPathsLoading(false); });
    return () => { active = false; };
  }, []);

  const handleSetGoal = useCallback(async (path) => {
    if (!path?.id) return;
    setSettingGoalSlug(path.id);
    try {
      const { data } = await api.put('/api/roadmaps/goal', {
        goalSlug: path.id,
        goalName: path.name,
      });
      setGoal(data);
      window.dispatchEvent(new CustomEvent('career-goal-updated', { detail: data }));
    } catch {
      setError('Could not save career goal.');
    } finally {
      setSettingGoalSlug(null);
    }
  }, []);

  useEffect(() => {
    if (!slug) {
      setGraph(null);
      setError(null);
      return undefined;
    }
    let active = true;
    setGraphLoading(true);
    setError(null);
    api.get(`/api/roadmaps/${slug}`)
      .then(({ data }) => { if (active) setGraph(data); })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Could not load this roadmap.');
      })
      .finally(() => { if (active) setGraphLoading(false); });
    return () => { active = false; };
  }, [slug]);

  if (!slug) {
    return (
      <PathExplorer
        paths={paths}
        loading={pathsLoading}
        goal={goal}
        onSetGoal={handleSetGoal}
        settingGoalSlug={settingGoalSlug}
      />
    );
  }

  if (graphLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-xs font-semibold text-neutral-500">
        Loading the roadmap graph…
      </div>
    );
  }

  if (error || !graph) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => navigate('/roadmaps')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0038FF]"
        >
          <FiArrowLeft size={12} /> Back to roadmaps
        </button>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
          {error || 'Roadmap not found.'}
        </div>
      </div>
    );
  }

  return (
    <ReactFlowProvider>
      <RoadmapWorkspace
        graph={graph}
        setGraph={setGraph}
        goal={goal}
        onSetGoal={handleSetGoal}
        settingGoalSlug={settingGoalSlug}
      />
    </ReactFlowProvider>
  );
}
