import { Handle, Position } from '@xyflow/react';
import {
  FiCheck, FiChevronDown, FiChevronRight, FiExternalLink, FiLock,
} from 'react-icons/fi';
import { phaseDot } from '../../roadmap/layout';

const HANDLE = '!h-1.5 !w-1.5 !border-0 !bg-slate-300 opacity-0 transition group-hover:opacity-100';

/* Every side can be both a source and a target: edges pick the facing side. */
function Ports() {
  return (
    <>
      <Handle type="source" position={Position.Left} id="left" className={HANDLE} />
      <Handle type="source" position={Position.Right} id="right" className={HANDLE} />
      <Handle type="source" position={Position.Top} id="top" className={HANDLE} />
      <Handle type="source" position={Position.Bottom} id="bottom" className={HANDLE} />
      <Handle type="target" position={Position.Left} id="t-left" className={HANDLE} />
      <Handle type="target" position={Position.Right} id="t-right" className={HANDLE} />
      <Handle type="target" position={Position.Top} id="t-top" className={HANDLE} />
      <Handle type="target" position={Position.Bottom} id="t-bottom" className={HANDLE} />
    </>
  );
}

function StatusDot({ status, locked }) {
  if (status === 'COMPLETED' || status === 'MASTERED') {
    return (
      <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
        <FiCheck size={8} strokeWidth={4} />
      </span>
    );
  }
  if (locked) return <FiLock size={10} className="shrink-0 text-slate-400" />;
  if (status === 'IN_PROGRESS') {
    return <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[#2b78e4] bg-white" />;
  }
  return <span className="h-2 w-2 shrink-0 rounded-full border border-slate-300 bg-white" />;
}

const DIM = 'opacity-20 saturate-0';

export function RootNode({ data }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center text-center">
      <Ports />
      <h1 className="text-[30px] font-black leading-none tracking-tight text-slate-900">
        {data.pathName || data.node.title}
      </h1>
      <p className="mt-2 text-[9px] font-bold uppercase tracking-[0.28em] text-slate-400">
        CareerAI Visual Map · Start Here
      </p>
    </div>
  );
}

export function SectionNode() {
  return null;
}

export function ClusterNode() {
  return null;
}

export function TopicNode({ data, selected }) {
  const { node, collapsed, childCount, onToggle, level } = data;
  const ring = selected ? 'ring-2 ring-[#2b78e4] ring-offset-1' : '';
  return (
    <div
      className={`group relative flex h-full w-full items-center gap-2 rounded-md border border-[#e2cd72] bg-[#fdf3bf] px-3 py-1.5 shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition hover:border-[#c9ae3e] ${
        node.status === 'COMPLETED' || node.status === 'MASTERED' ? 'border-emerald-300 bg-[#f2f8ea]' : ''
      } ${ring} ${data.dimmed ? DIM : ''}`}
    >
      <Ports />
      <StatusDot status={node.status} locked={node.locked} />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-[12.5px] font-extrabold leading-[1.25] tracking-tight text-slate-900" title={node.title}>
          {node.title}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-[8.5px] font-bold uppercase tracking-[0.12em] text-amber-800/60">
          <span className={`h-1.5 w-1.5 rounded-full ${phaseDot(node.phaseId)}`} />
          {level}
          {node.resourceCount > 0 && <span className="normal-case tracking-normal">· {node.resourceCount} resources</span>}
        </p>
      </div>
      {childCount > 0 && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onToggle?.(node.id);
          }}
          className="nodrag shrink-0 rounded border border-[#d8c266] bg-white/70 p-0.5 text-amber-800/70 transition hover:bg-white hover:text-amber-900"
          aria-label={collapsed ? `Show ${childCount} items under ${node.title}` : `Hide items under ${node.title}`}
        >
          {collapsed ? <FiChevronRight size={11} /> : <FiChevronDown size={11} />}
        </button>
      )}
    </div>
  );
}

export function SubtopicNode({ data, selected }) {
  const { node } = data;
  return (
    <div
      className={`group relative flex h-full w-full items-center gap-1.5 rounded-md border border-[#ecdfa8] bg-[#fdfbe8] px-2.5 py-1 shadow-[0_1px_1px_rgba(15,23,42,0.04)] transition hover:border-[#d8c266] ${
        node.status === 'COMPLETED' || node.status === 'MASTERED' ? 'border-emerald-300 bg-emerald-50' : ''
      } ${selected ? 'ring-2 ring-[#2b78e4] ring-offset-1' : ''} ${data.dimmed ? DIM : ''}`}
    >
      <Ports />
      <StatusDot status={node.status} locked={node.locked} />
      <span className="line-clamp-2 min-w-0 flex-1 text-[10.5px] font-semibold leading-[1.2] text-slate-700" title={node.title}>
        {node.title}
      </span>
      {node.resourceCount > 0 && (
        <span className="shrink-0 text-[8.5px] font-bold text-amber-800/40">{node.resourceCount}</span>
      )}
    </div>
  );
}

export function AlternativeNode({ data, selected }) {
  const { node } = data;
  return (
    <div
      className={`group relative flex h-full w-full items-center gap-1.5 rounded-md border border-violet-300 bg-violet-50 px-2.5 py-1 transition hover:border-violet-400 ${
        node.status === 'COMPLETED' || node.status === 'MASTERED' ? 'border-emerald-300 bg-emerald-50' : ''
      } ${selected ? 'ring-2 ring-violet-500 ring-offset-1' : ''} ${data.dimmed ? DIM : ''}`}
    >
      <Ports />
      <span className="h-2 w-2 shrink-0 rounded-full border border-violet-400 bg-white" />
      <span className="line-clamp-2 min-w-0 flex-1 text-[10.5px] font-semibold leading-[1.2] text-violet-900" title={node.title}>
        {node.title}
      </span>
      <span className="shrink-0 rounded-[3px] bg-violet-200/70 px-1 py-px text-[7.5px] font-black uppercase tracking-wide text-violet-600">
        alt
      </span>
    </div>
  );
}

export function ResourceNode({ data, selected }) {
  const { node } = data;
  return (
    <a
      href={node.externalUrl || '#'}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(event) => event.stopPropagation()}
      className={`group relative flex h-full w-full items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 transition hover:border-slate-500 ${
        selected ? 'ring-2 ring-slate-500 ring-offset-1' : ''
      } ${data.dimmed ? DIM : ''}`}
    >
      <Ports />
      <FiExternalLink size={10} className="shrink-0 text-slate-400" />
      <span className="line-clamp-2 min-w-0 flex-1 text-[10.5px] font-bold leading-[1.2] text-slate-700" title={node.title}>
        {node.title}
      </span>
    </a>
  );
}

export function LabelNode({ data }) {
  return (
    <div className={`group relative flex h-full w-full items-center ${data.dimmed ? DIM : ''}`}>
      <Ports />
      <span className="truncate text-[12px] font-black uppercase tracking-[0.1em] text-slate-500" title={data.node.title}>
        {data.node.title}
      </span>
    </div>
  );
}

export function GroupFrameNode({ data, selected }) {
  const { node, groupTitle, childCount, collapsed, onToggle } = data;
  return (
    <div
      className={`group relative h-full w-full rounded-lg border border-slate-300 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition ${
        selected ? 'ring-2 ring-slate-400 ring-offset-1' : ''
      } ${data.dimmed ? DIM : ''}`}
    >
      <Ports />
      {groupTitle ? (
        <div className="flex items-start justify-between gap-1 px-2.5 pt-1.5">
          <span className="line-clamp-3 break-words text-[9px] font-bold uppercase leading-[1.25] tracking-[0.08em] text-slate-500">
            {groupTitle}
          </span>
          {childCount > 0 && onToggle && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onToggle(node.id);
              }}
              className="nodrag shrink-0 rounded p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label={collapsed ? `Show ${childCount} items in ${groupTitle}` : `Hide items in ${groupTitle}`}
            >
              {collapsed ? <FiChevronRight size={11} /> : <FiChevronDown size={11} />}
            </button>
          )}
        </div>
      ) : null}
      {collapsed && childCount > 0 ? (
        <span className="absolute inset-x-2.5 bottom-1.5 text-[9px] font-bold text-slate-400">
          {childCount} items hidden
        </span>
      ) : null}
    </div>
  );
}

export const nodeTypes = {
  root: RootNode,
  section: SectionNode,
  cluster: ClusterNode,
  topic: TopicNode,
  subtopic: SubtopicNode,
  alternative: AlternativeNode,
  resource: ResourceNode,
  label: LabelNode,
  groupframe: GroupFrameNode,
};
