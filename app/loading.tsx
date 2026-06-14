export default function Loading() {
  return (
    <main className="min-h-[60vh] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-1 w-full bg-slate-100">
            <div className="tv-route-loading-bar h-full w-1/3" />
          </div>
          <div className="space-y-5 p-6 sm:p-8">
            <div className="h-4 w-24 rounded-full bg-slate-200" />
            <div className="h-10 w-2/3 rounded-2xl bg-slate-200" />
            <div className="h-4 w-full rounded-full bg-slate-100" />
            <div className="h-4 w-5/6 rounded-full bg-slate-100" />
            <div className="grid gap-4 pt-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="h-6 w-1/4 rounded-full bg-slate-200" />
                  <div className="mt-4 h-5 w-2/3 rounded-full bg-slate-200" />
                  <div className="mt-3 h-4 w-full rounded-full bg-slate-100" />
                  <div className="mt-2 h-4 w-4/5 rounded-full bg-slate-100" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
