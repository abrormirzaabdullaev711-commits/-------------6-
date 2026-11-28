export default function LoadingSkeleton({ variant = 'grid', count = 6 }) {
  if (variant === 'detail') {
    return (
      <div className="animate-pulse space-y-6">
        <div className="aspect-video w-full rounded-2xl bg-slate-800/80 border border-slate-800" />
        <div className="space-y-3">
          <div className="h-6 w-32 rounded-full bg-slate-800" />
          <div className="h-8 w-3/4 rounded-lg bg-slate-800" />
          <div className="h-4 w-1/2 rounded bg-slate-800/70" />
        </div>
        <div className="h-28 w-full rounded-2xl bg-slate-900 border border-slate-800" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/70"
        >
          <div className="aspect-video w-full bg-slate-800/80" />
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <div className="h-5 w-24 rounded-full bg-slate-800" />
              <div className="h-4 w-14 rounded bg-slate-800" />
            </div>
            <div className="h-5 w-11/12 rounded bg-slate-800" />
            <div className="h-4 w-2/3 rounded bg-slate-800/70" />
            <div className="flex items-center gap-2 pt-2 border-t border-slate-800/60">
              <div className="h-7 w-7 rounded-full bg-slate-800" />
              <div className="h-4 w-28 rounded bg-slate-800" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
