/**
 * Tailwind writes every see-through colour twice: once for browsers without `color-mix`, and once
 * inside `@supports`. Tailwind 4 itself needs newer browsers than that (Chrome 111, Safari 16.4),
 * so the first copy is never used. This keeps only the real one, about a fifth of the stylesheet.
 */
const COLOR_MIX = /^\(color:\s*color-mix\(in lab,\s*red,\s*red\)\)$/;

module.exports = () => ({
  postcssPlugin: 'toolvines-modern-colors',
  OnceExit(root) {
    root.walkAtRules('supports', (supports) => {
      if (!COLOR_MIX.test(supports.params) || !supports.nodes) return;
      const parent = supports.parent;

      for (const rule of [...supports.nodes]) {
        const previous = supports.prev();
        const isSameRule =
          rule.type === 'rule' && previous && previous.type === 'rule' && previous.selector === rule.selector;
        if (!isSameRule) {
          parent.insertBefore(supports, rule);
          continue;
        }
        rule.walkDecls((modern) => {
          previous.each((old) => {
            if (old.type === 'decl' && old.prop === modern.prop) old.remove();
          });
        });
        previous.append(rule.nodes);
        rule.remove();
      }
      supports.remove();
    });
  },
});
module.exports.postcss = true;
