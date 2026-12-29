'use client';

export function FeedbackLink() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent('open-feedback', { detail: {} }))}
      className="min-h-10 cursor-pointer font-semibold text-indigo-700 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
    >
      Send feedback
    </button>
  );
}
