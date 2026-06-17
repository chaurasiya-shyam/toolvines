type DemoMinifierProps = {
  tool?: {
    name: string;
    description: string;
  };
};

export default function DemoMinifier({ tool }: DemoMinifierProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-xl font-bold text-slate-900">{tool?.name ?? 'Demo Minifier'}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        {tool?.description ?? 'Demo Minifier in your browser with a fast and reliable workflow.' }
      </p>
      <p className="mt-4 text-sm text-amber-700">Coming soon: implement demo-minifier workflow.</p>
    </section>
  );
}
