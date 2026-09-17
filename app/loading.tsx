export default function Loading() {
  return (
    <main className="min-h-[70vh] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl shadow-xl">
          {/* Top 3D Laser Progress Line */}
          <div className="h-1 w-full bg-slate-100 dark:bg-slate-850">
            <div className="tv-route-loading-bar h-full w-1/3" />
          </div>

          {/* Ambient Glow */}
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-cyan-400/15 blur-3xl" />

          <div className="space-y-6 p-6 sm:p-8">
            {/* Header Skeletons */}
            <div className="h-4 w-28 rounded-full bg-slate-200/80 dark:bg-slate-800 animate-pulse" />
            <div className="h-10 w-2/3 max-w-md rounded-2xl bg-slate-200/80 dark:bg-slate-800 animate-pulse" />
            <div className="space-y-2">
              <div className="h-4 w-full max-w-xl rounded-full bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
              <div className="h-4 w-5/6 max-w-lg rounded-full bg-slate-100 dark:bg-slate-800/60 animate-pulse" />
            </div>

            {/* Grid Skeletons */}
            <div className="grid gap-5 pt-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800/70 bg-white/70 dark:bg-slate-900/60 p-5 shadow-xs animate-pulse space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
                    <div className="h-5 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
                  </div>
                  <div className="h-5 w-3/4 rounded-xl bg-slate-200 dark:bg-slate-800" />
                  <div className="space-y-1.5">
                    <div className="h-3.5 w-full rounded-full bg-slate-100 dark:bg-slate-800/60" />
                    <div className="h-3.5 w-4/5 rounded-full bg-slate-100 dark:bg-slate-800/60" />
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between">
                    <div className="h-4 w-20 rounded-full bg-slate-100 dark:bg-slate-800/60" />
                    <div className="h-4 w-12 rounded-full bg-slate-100 dark:bg-slate-800/60" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

