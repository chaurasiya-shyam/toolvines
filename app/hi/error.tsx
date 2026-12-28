"use client";
export default function HindiError({ reset }: { reset: () => void }) {
  return (
    <section
      lang="hi"
      className="mx-auto max-w-3xl py-12 px-4 space-y-4"
      role="alert"
    >
      <h1 className="text-2xl font-bold">पृष्ठ खुल नहीं पाया</h1>
      <p>
        कुछ तकनीकी समस्या हुई। कृपया दोबारा कोशिश करें। सेव न की गई फाइलें
        दोबारा चुननी पड़ सकती हैं।
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-xl bg-indigo-700 text-white px-5 py-3"
      >
        दोबारा कोशिश करें
      </button>
    </section>
  );
}
