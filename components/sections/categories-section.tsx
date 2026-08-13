import Link from 'next/link';
import { categories, getToolsByCategory } from '@/lib/catalog';

export function CategoriesSection() {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Browse by Category</h2>
          <p className="text-lg text-slate-600">Find exactly what you need</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
          {categories.map(cat => (
            <Link key={cat.id} href={`/categories/${cat.id}`} prefetch={false} className="group flex min-h-28 flex-col items-center justify-center bg-white border border-slate-300 rounded-lg p-4 text-center hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer">
              <div>
                <p className="text-3xl mb-2">{cat.icon}</p>
                <p className="font-semibold text-sm text-slate-900 group-hover:text-indigo-600 transition-colors">{cat.name}</p>
                <p className="text-xs text-slate-500 mt-1">{getToolsByCategory(cat.id).length} tools</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
