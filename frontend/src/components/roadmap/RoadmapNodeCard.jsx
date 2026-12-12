import { Handle, Position } from '@xyflow/react';
import { FiCheck, FiChevronDown, FiChevronRight, FiExternalLink, FiLock, FiStar } from 'react-icons/fi';

const MARKERS = {
  RECOMMENDED: { color: 'bg-fuchsia-500', label: 'Personal recommendation' },
  ALTERNATIVE: { color: 'bg-emerald-500', label: 'Alternative option' },
  ANY_ORDER: { color: 'bg-sky-500', label: 'Learn in any order' },
  EXTERNAL: { color: 'bg-violet-600', label: 'Linked roadmap' },
};

function Marker({ marker }) {
  const info = MARKERS[marker];
  if (!info) return null;
  return (
    <span
      title={info.label}
      className={`absolute -right-1 -top-1 h-2 w-2 rounded-full ring-2 ring-white ${info.color}`}
    />
  );
}

export default function RoadmapNodeCard({ data, selected }) {
  const { node, highlight, dimmed, collapsed, onToggleCollapse } = data;
  const isRoot = node.nodeType === 'ROOT';
  const isGroup = node.nodeType === 'GROUP';
  const isLink = node.nodeType === 'LINK';
  const isChild = Boolean(node.parentId);

  const handles = !isChild ? (
    <>
      <Handle type="target" position={Position.Left} id="left" className="!h-1.5 !w-1.5 !border-0 !bg-blue-300" />
      <Handle type="source" position={Position.Right} id="right" className="!h-1.5 !w-1.5 !border-0 !bg-blue-300" />
      <Handle type="target" position={Position.Top} id="top" className="!h-1.5 !w-1.5 !border-0 !bg-blue-300" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="!h-1.5 !w-1.5 !border-0 !bg-blue-300" />
    </>
  ) : null;

  // Official roadmap exports place invisible grouping rectangles behind the
  // topics; render them as a faint frame so the layout reads like roadmap.sh.
  if (node.nodeType === 'SECTION') {
    return (
      <div className={`relative h-full w-full rounded-xl border border-dashed border-neutral-200 bg-neutral-50/40 ${dimmed ? 'opacity-20' : ''}`}>
        {handles}
        {node.title?.trim() ? (
          <span className="absolute left-2 top-1.5 max-w-[calc(100%-16px)] text-[9px] font-semibold leading-tight text-neutral-400">
            {node.title}
          </span>
        ) : null}
      </div>
    );
  }

  // Section headings published as separate labels in the official graph.
  if (node.nodeType === 'LABEL') {
    return (
      <div className={`relative flex h-full w-full items-center ${dimmed ? 'opacity-25' : ''}`}>
        {handles}
        <span className="text-[12px] font-extrabold leading-[1.15] tracking-tight text-neutral-800">
          {node.title}
        </span>
      </div>
    );
  }

  const stateRing = selected
    ? 'ring-2 ring-[#0038FF] ring-offset-1'
    : highlight
      ? 'ring-2 ring-amber-500 ring-offset-1'
      : node.recommended
        ? 'ring-1 ring-fuchsia-400'
        : '';

  if (isRoot) {
    return (
      <div className={`flex h-full w-full flex-col items-center justify-center ${dimmed ? 'opacity-30' : ''}`}>
        {handles}
        <span className="text-[22px] font-black tracking-tight text-neutral-950">{node.title}</span>
        <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-400">
          Career roadmap
        </span>
      </div>
    );
  }

  if (isGroup) {
    return (
      <div
        className={`relative h-full w-full rounded-xl border-2 border-[#f0c33c] bg-[#fef9c3] shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition ${stateRing} ${
          dimmed ? 'opacity-25' : ''
        }`}
      >
        {handles}
        <Marker marker={node.marker} />
        <div className="flex h-[26px] items-center justify-between gap-1 rounded-t-[10px] border-b border-[#f0c33c]/70 bg-[#fde68a] px-2">
          <span className="truncate text-[10.5px] font-extrabold leading-none text-neutral-900">
            {node.title}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            {node.mastered && <FiCheck size={11} className="text-emerald-700" />}
            {node.locked && <FiLock size={10} className="text-neutral-500" />}
            <button
              type="button"
              title={collapsed ? 'Expand branch' : 'Collapse branch'}
              onClick={(event) => {
                event.stopPropagation();
                onToggleCollapse?.(node.id);
              }}
              className="rounded p-0.5 text-neutral-600 hover:bg-white/60 hover:text-neutral-900"
            >
              {collapsed ? <FiChevronRight size={12} /> : <FiChevronDown size={12} />}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full w-full items-center gap-1 rounded-md border px-1.5 text-left transition ${
        isLink
          ? 'border-violet-400 bg-violet-300/90 text-violet-950'
          : 'border-[#f0c33c]/80 bg-[#fffbeb] text-neutral-800'
      } ${stateRing} ${dimmed ? 'opacity-25' : ''} ${node.locked ? 'opacity-70' : ''} ${
        node.status === 'COMPLETED' ? '!border-emerald-400 !bg-emerald-50' : ''
      } ${node.status === 'MASTERED' ? '!border-emerald-300 !bg-emerald-50/80' : ''} ${
        node.status === 'IN_PROGRESS' ? '!border-blue-400 !bg-blue-50' : ''
      }`}
    >
      {handles}
      <Marker marker={node.marker} />
      <span className="flex h-3 w-3 shrink-0 items-center justify-center">
        {node.status === 'COMPLETED' ? (
          <FiCheck size={11} className="text-emerald-600" />
        ) : node.locked ? (
          <FiLock size={10} className="text-neutral-500" />
        ) : node.recommended ? (
          <FiStar size={10} className="text-fuchsia-500" />
        ) : null}
      </span>
      <span className="line-clamp-2 min-w-0 flex-1 text-[9.5px] font-semibold leading-[1.15]" title={node.title}>
        {node.title}
      </span>
      {isLink && <FiExternalLink size={9} className="shrink-0 text-violet-700" />}
    </div>
  );
}
