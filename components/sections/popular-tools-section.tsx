import { ToolCard } from '../tool-card';
import { tools } from '@/lib/catalog';

export function PopularToolsSection() {
  const popularTools = tools.filter((t) => t.featured && t.categoryId !== 'ai-tools');

  return (
    <section className="py-16 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Popular Tools</h2>
          <p className="text-lg text-slate-600">Frequently used for everyday workflows</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {popularTools.map(tool => (
            <ToolCard key={tool.id} {...tool} />
          ))}
        </div>
      </div>
    </section>
  );
}
