/** Skeleton / shimmer loading primitives. */

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse rounded-lg bg-slate-700/40 ${className}`} />
  );
}

/** Three KPI card skeletons in a row. */
export function KPISkeletons() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {[1, 2, 3].map(i => (
        <div key={i} className="bg-slate-800/60 rounded-2xl p-6 border border-slate-700/50 space-y-4">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-8 w-32" />
        </div>
      ))}
    </div>
  );
}

/** A single chart-sized skeleton block. */
export function ChartSkeleton() {
  return (
    <div className="bg-slate-800/60 rounded-2xl p-6 border border-slate-700/50">
      <Skeleton className="h-4 w-40 mb-8" />
      <Skeleton className="h-[300px] w-full rounded-xl" />
    </div>
  );
}

/** A list of item skeletons (for configs, transactions, etc). */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/50 flex items-center gap-4">
          <Skeleton className="w-10 h-10 rounded-lg shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/5" />
          </div>
          <Skeleton className="h-8 w-16 rounded-lg" />
        </div>
      ))}
    </div>
  );
}
