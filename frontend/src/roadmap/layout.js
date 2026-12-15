/**
 * Canvas composition for the backend roadmap.
 *
 * The official roadmap.sh export is a free-form editor file: rendered at card
 * size its absolute positions collide, and its group rectangles only contain a
 * fraction of the cards they visually surround. This module therefore arranges
 * the official graph in the shape of the published map - a central spine of
 * wide cards with chips in a left and a right wing, plus titled group boxes -
 * while every relationship still comes from the export's own edges. No node is
 * dropped and no edge is invented; only the drawing order is derived.
 */

const PAD = 28;
const WING_W = 232;          // one wing holds one column of chips
const CHIP_W = 216;
const CHIP_H = 46;
const CHIP_GAP = 6;
const SPINE_W = 320;
const SPINE_H = 64;
const LANE_GAP = 26;
const ROW_GAP = 14;
const GROUP_PAD = 8;
const GROUP_TITLE = 28;
const GROUP_W = WING_W;
const GROUP_CHIP_W = GROUP_W - GROUP_PAD * 2;

const LEFT_X = PAD;
const SPINE_X = LEFT_X + WING_W + LANE_GAP;
const RIGHT_X = SPINE_X + SPINE_W + LANE_GAP;
const WIDTH = RIGHT_X + WING_W + PAD;

// Clear vertical channels between each wing and the spine. Long and backward
// links are routed down these so they never cut across cards.
export const WING_LEFT_END = LEFT_X + WING_W;
export const WING_RIGHT_START = RIGHT_X;
export const GUTTER_LEFT = (WING_LEFT_END + SPINE_X) / 2;
export const GUTTER_RIGHT = (SPINE_X + SPINE_W + RIGHT_X) / 2;

/** Chips in one wing: a single column, so every parent link stays horizontal. */
function placeWing(place, children, x0, y) {
  children.forEach((child, index) => {
    place(child, x0, y + index * (CHIP_H + CHIP_GAP), CHIP_W, CHIP_H);
  });
  return children.length * (CHIP_H + CHIP_GAP) - CHIP_GAP;
}

export const PHASE_LEVEL = {
  foundations: 'beginner',
  databases: 'intermediate',
  apis: 'intermediate',
  serving: 'advanced',
  ai: 'advanced',
  scale: 'advanced',
};

export const LEVELS = [
  { id: 'all', label: 'All levels' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
];

export const PHASE_ACCENT = {
  foundations: { border: 'border-sky-200', header: 'bg-sky-50', dot: 'bg-sky-500' },
  databases: { border: 'border-emerald-200', header: 'bg-emerald-50', dot: 'bg-emerald-500' },
  apis: { border: 'border-amber-200', header: 'bg-amber-50', dot: 'bg-amber-500' },
  serving: { border: 'border-cyan-200', header: 'bg-cyan-50', dot: 'bg-cyan-500' },
  ai: { border: 'border-fuchsia-200', header: 'bg-fuchsia-50', dot: 'bg-fuchsia-500' },
  scale: { border: 'border-violet-200', header: 'bg-violet-50', dot: 'bg-violet-500' },
};

const PHASE_DOT = {
  foundations: 'bg-sky-400',
  databases: 'bg-emerald-400',
  apis: 'bg-amber-400',
  serving: 'bg-cyan-400',
  ai: 'bg-fuchsia-400',
  scale: 'bg-violet-400',
};

export function levelOfPhase(phaseId) {
  return PHASE_LEVEL[phaseId] || 'intermediate';
}

export function phaseDot(phaseId) {
  return PHASE_DOT[phaseId] || 'bg-slate-300';
}

const byOfficialOrder = (a, b) => (a.y - b.y) || (a.x - b.x);

/**
 * Lays the visible graph out as one continuous spine. Children of a topic or of
 * a group rectangle are placed in the two wings next to their header, so the
 * hierarchy stays readable without a global graph layout pass.
 */
const isPromoOrCopyrightNode = (node) => {
  const title = (node.title || '').trim().toLowerCase();
  if (!title) return false;
  return title.includes('find the detailed version')
    || title === 'roadmap.sh'
    || title.includes('visit beginner friendly version')
    || title.includes('beginner friendly version');
};

export async function computeLayout(graph, { collapsed = new Set(), level = 'all' } = {}) {
  const nodes = (graph.nodes || []).filter((node) => !isPromoOrCopyrightNode(node));
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const visible = new Set(nodes
    .filter((node) => level === 'all' || !node.phaseId || levelOfPhase(node.phaseId) === level)
    .map((node) => node.id));

  // Official containment, restricted to visible nodes on both ends.
  const childrenOf = new Map();
  nodes.forEach((node) => {
    if (!node.parentId || !visible.has(node.id) || !visible.has(node.parentId)) return;
    if (!childrenOf.has(node.parentId)) childrenOf.set(node.parentId, []);
    childrenOf.get(node.parentId).push(node);
  });

  const candidates = new Set();
  childrenOf.forEach((children, id) => { if (children.length) candidates.add(id); });
  const isNestedHeader = (id) => {
    const parentId = byId.get(id)?.parentId;
    return Boolean(parentId && candidates.has(parentId));
  };
  const headers = new Set([...candidates].filter((id) => !isNestedHeader(id)));

  const owned = new Set();
  headers.forEach((id) => (childrenOf.get(id) || []).forEach((child) => owned.add(child.id)));

  const units = [];
  nodes
    .filter((node) => visible.has(node.id) && !owned.has(node.id) && node.nodeType !== 'ROOT')
    .sort(byOfficialOrder)
    .forEach((node) => {
      if (headers.has(node.id)) {
        const children = [...(childrenOf.get(node.id) || [])].sort(byOfficialOrder);
        units.push({
          node,
          group: node.nodeType === 'GROUPFRAME',
          collapsed: collapsed.has(node.id),
          children: collapsed.has(node.id) ? [] : children,
          childCount: children.length,
        });
        return;
      }
      units.push({ node, group: node.nodeType === 'GROUPFRAME', children: [], childCount: 0 });
    });

  // Draw order follows the official links (a topic is emitted before the topics
  // it points at, e.g. "More about Databases" before "Testing"), with the
  // export's own y only as the tie-break. This keeps arrows pointing down the map.
  const unitOf = new Map();
  units.forEach((unit, index) => {
    unitOf.set(unit.node.id, index);
    unit.children.forEach((child) => unitOf.set(child.id, index));
  });
  const flows = Array.from({ length: units.length }, () => new Set());
  const indegree = new Array(units.length).fill(0);
  (graph.edges || []).forEach((edge) => {
    const from = unitOf.get(edge.sourceId || edge.source);
    const to = unitOf.get(edge.targetId || edge.target);
    if (from == null || to == null || from === to) return;
    if (flows[from].has(to)) return;
    flows[from].add(to);
    indegree[to] += 1;
  });
  const byY = (a, b) => units[a].node.y - units[b].node.y;
  const ready = units.map((_, index) => index).filter((index) => indegree[index] === 0).sort(byY);
  const ordered = [];
  const emitted = new Set();
  while (ready.length) {
    const index = ready.shift();
    ordered.push(units[index]);
    emitted.add(index);
    flows[index].forEach((next) => {
      indegree[next] -= 1;
      if (indegree[next] === 0) ready.push(next);
    });
    ready.sort(byY);
  }
  // Anything caught in a cycle keeps its original position at the end.
  units.forEach((unit, index) => { if (!emitted.has(index)) ordered.push(unit); });

  const positions = new Map();
  const titles = new Map();
  const place = (node, x, y, width, height) => positions.set(node.id, { x, y, width, height });

  let cursor = 0;
  const root = nodes.find((node) => node.nodeType === 'ROOT' && visible.has(node.id));
  if (root) {
    place(root, (WIDTH - SPINE_W) / 2, 0, SPINE_W, 96);
    cursor = 96 + 26;
  }

  const chips = [];
  const flushChips = () => {
    if (!chips.length) return;
    for (let index = 0; index < chips.length; index += 2) {
      const y = cursor + Math.floor(index / 2) * (CHIP_H + CHIP_GAP);
      place(chips[index], LEFT_X, y, CHIP_W, CHIP_H);
      if (chips[index + 1]) place(chips[index + 1], RIGHT_X, y, CHIP_W, CHIP_H);
    }
    cursor += Math.ceil(chips.length / 2) * (CHIP_H + CHIP_GAP) - CHIP_GAP + ROW_GAP;
    chips.length = 0;
  };

  let groupRow = null;
  ordered.forEach((unit) => {
    if (unit.group) {
      const ownTitle = (unit.node.title || '').trim();
      if (!ownTitle && unit.childCount === 0) {
        // A group rectangle without title and contents is just a divider.
        flushChips();
        place(unit.node, SPINE_X - 40, cursor, SPINE_W + 80, 34);
        cursor += 34 + ROW_GAP;
        return;
      }
      // A label child is the box title, so it is not repeated as a card.
      const labelChild = !ownTitle && !unit.collapsed
        ? unit.children.find((child) => child.nodeType === 'LABEL' && (child.title || '').trim())
        : null;
      titles.set(unit.node.id, ownTitle);
      const kids = labelChild
        ? unit.children.filter((child) => child.id !== labelChild.id)
        : unit.children;
      const lines = ownTitle ? Math.min(3, Math.ceil(ownTitle.length / 40)) : 0;
      const titleH = labelChild ? 26 : ownTitle ? 10 + lines * 10 : 10;
      const rows = kids.length;
      const height = titleH
        + Math.max(rows * (CHIP_H + CHIP_GAP) - CHIP_GAP, 0)
        + GROUP_PAD
        + (unit.collapsed ? 18 : 0);

      let side = 'left';
      if (groupRow?.open) {
        side = groupRow.left ? 'right' : 'left';
        groupRow.open = false;
      } else {
        groupRow = { y: cursor, height, left: true, open: true };
      }
      groupRow.height = Math.max(groupRow.height, height);

      const boxX = side === 'left' ? LEFT_X - GROUP_PAD : RIGHT_X - GROUP_PAD;
      place(unit.node, boxX, groupRow.y, GROUP_W, height);
      if (labelChild) {
        place(labelChild, boxX + GROUP_PAD, groupRow.y + 5, GROUP_W - GROUP_PAD * 2, 18);
      }
      kids.forEach((child, index) => {
        place(
          child,
          boxX + GROUP_PAD,
          groupRow.y + titleH + index * (CHIP_H + CHIP_GAP),
          GROUP_CHIP_W,
          CHIP_H,
        );
      });
      cursor = groupRow.y + groupRow.height + ROW_GAP;
      if (!groupRow.open) groupRow = null;
      return;
    }
    groupRow = null;

    if (unit.children.length) {
      flushChips();
      const y = cursor;
      place(unit.node, SPINE_X, y, SPINE_W, SPINE_H);
      const half = Math.ceil(unit.children.length / 2);
      const leftHeight = placeWing(place, unit.children.slice(0, half), LEFT_X, y);
      const rightHeight = placeWing(place, unit.children.slice(half), RIGHT_X, y);
      cursor = y + Math.max(SPINE_H, leftHeight, rightHeight) + ROW_GAP;
      return;
    }

    const type = unit.node.nodeType;
    if (type === 'LABEL') {
      flushChips();
      // Headings live in the left margin so connectors stay clear of the text.
      place(unit.node, LEFT_X, cursor, WING_W - 8, 32);
      cursor += 32 + ROW_GAP;
      return;
    }
    if (type === 'GROUPFRAME') {
      flushChips();
      titles.set(unit.node.id, (unit.node.title || '').trim());
      place(unit.node, SPINE_X - 40, cursor, SPINE_W + 80, 38);
      cursor += 38 + ROW_GAP;
      return;
    }
    if (type === 'TOPIC' || type === 'ROOT') {
      flushChips();
      place(unit.node, SPINE_X, cursor, SPINE_W, SPINE_H);
      cursor += SPINE_H + ROW_GAP;
      return;
    }
    chips.push(unit.node);
  });
  flushChips();

  const height = Math.max(cursor - ROW_GAP, 0) + PAD;
  return {
    positions,
    titles,
    width: WIDTH,
    height,
    toggleable: [...headers],
  };
}

/** Use the facing edges so wing chips are linked from the side, spine cards from below. */
export function handlesFor(from, to) {
  if (!from || !to) return { sourceHandle: 'bottom', targetHandle: 't-top' };
  if (to.x >= from.x + from.width - 12) return { sourceHandle: 'right', targetHandle: 't-left' };
  if (to.x + to.width <= from.x + 12) return { sourceHandle: 'left', targetHandle: 't-right' };
  if (to.y >= from.y) return { sourceHandle: 'bottom', targetHandle: 't-top' };
  return { sourceHandle: 'top', targetHandle: 't-bottom' };
}
