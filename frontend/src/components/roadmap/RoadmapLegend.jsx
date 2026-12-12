const NODE_STYLES = [
  { label: 'Topic', className: 'border-[#e2cd72] bg-[#fdf3bf]' },
  { label: 'Subtopic', className: 'border-[#ecdfa8] bg-[#fdfbe8]' },
  { label: 'Alternative', className: 'border-violet-300 bg-violet-50' },
  { label: 'Resource link', className: 'border-slate-300 bg-white' },
  { label: 'Group box', className: 'border-slate-300 bg-white' },
];

const EDGES = [
  { label: 'Main path (solid)', className: 'bg-[#2b78e4]' },
  { label: 'Order not strict (dotted)', className: 'bg-[#2b78e4]/50' },
];

const STATUSES = [
  { label: 'Completed', className: 'border-emerald-400 bg-emerald-50' },
  { label: 'In progress', className: 'border-blue-400 bg-blue-50' },
  { label: 'Locked', className: 'border-neutral-300 bg-neutral-100' },
];

export default function RoadmapLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2">
      <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-neutral-400">Legend</span>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {NODE_STYLES.map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 text-[10px] font-semibold text-neutral-700">
            <span className={`h-3 w-4 rounded-[3px] border ${item.className}`} />
            {item.label}
          </div>
        ))}
      </div>

      <div className="hidden h-3 w-px bg-neutral-200 sm:block" />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {EDGES.map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 text-[10px] font-medium text-neutral-600">
            <span className={`h-0.5 w-5 ${item.className}`} />
            {item.label}
          </div>
        ))}
      </div>

      <div className="hidden h-3 w-px bg-neutral-200 sm:block" />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {STATUSES.map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 text-[10px] font-medium text-neutral-600">
            <span className={`h-2.5 w-2.5 rounded-sm border ${item.className}`} />
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}
