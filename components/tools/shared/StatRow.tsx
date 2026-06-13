export function StatRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${highlight ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'bg-slate-50 text-slate-700'}`}>
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
