import { Sparkles, Zap, Shield, Users } from 'lucide-react';

export function FeaturesSection() {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">Why Choose ToolVines?</h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Everything you need to be productive, all in one place
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="text-center">
            <div className="w-14 h-14 bg-indigo-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-7 h-7 text-indigo-600" />
            </div>
            <h3 className="font-semibold text-slate-900 mb-2">Practical Quality</h3>
            <p className="text-sm text-slate-600">Tool interfaces focused on clear controls and dependable output.</p>
          </div>

          <div className="text-center">
            <div className="w-14 h-14 bg-teal-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Zap className="w-7 h-7 text-teal-600" />
            </div>
            <h3 className="font-semibold text-slate-900 mb-2">Lightning Fast</h3>
            <p className="text-sm text-slate-600">Process your files in seconds, not minutes.</p>
          </div>

          <div className="text-center">
            <div className="w-14 h-14 bg-indigo-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Shield className="w-7 h-7 text-indigo-600" />
            </div>
            <h3 className="font-semibold text-slate-900 mb-2">100% Secure</h3>
            <p className="text-sm text-slate-600">Bank-level encryption for all your data.</p>
          </div>

          <div className="text-center">
            <div className="w-14 h-14 bg-teal-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Users className="w-7 h-7 text-teal-600" />
            </div>
            <h3 className="font-semibold text-slate-900 mb-2">Always Free</h3>
            <p className="text-sm text-slate-600">Get started instantly with no credit card required.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
