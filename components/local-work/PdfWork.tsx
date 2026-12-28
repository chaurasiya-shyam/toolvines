"use client";
import { useState, useEffect, useRef } from "react";
import { preparePdf, type PdfTask, type PdfResult } from "@/lib/local-work/pdf";
import type { Locale } from "@/lib/local-work/dictionary";
const t = {
  en: {
    heading: "PDF preparation",
    merge: "Join PDFs",
    extract: "Extract PDF pages",
    photos: "Photos to PDF",
    choose: "Choose files (in the desired order)",
    range: "Pages to extract (for example 1-3,5)",
    note: "Only use trusted source files. PDF links, annotations, interactive forms and signatures may be lost or invalidated. This is not a certified PDF sanitizer. Maximum 8 files, 12 MiB total, 80 pages. Your originals are not changed.",
    run: "Prepare PDF",
    cancel: "Cancel or clear",
    error:
      "Could not prepare this PDF. Check limits, page range, and input files. Encrypted or damaged PDFs are not supported.",
    busy: "Preparing…",
    ready: "Verified PDF page count and file length",
    pages: "pages",
    save: "Save PDF copy",
  },
  hi: {
    heading: "PDF तैयार करें",
    merge: "PDF जोड़ें",
    extract: "PDF के चुने हुए पन्ने निकालें",
    photos: "फोटो से PDF बनाएं",
    choose: "फाइलें सही क्रम में चुनें",
    range: "निकालने वाले पन्ने (जैसे १-३,५)",
    note: "केवल भरोसेमंद मूल फाइलें चुनें। PDF के लिंक, टिप्पणियां, भरने वाले फॉर्म और डिजिटल हस्ताक्षर हट सकते हैं या अमान्य हो सकते हैं। यह प्रमाणित PDF सुरक्षा जाँच नहीं है। अधिकतम 8 फाइलें, कुल 12 MiB और 80 पन्ने। मूल फाइलें नहीं बदलेंगी।",
    run: "PDF तैयार करें",
    cancel: "रद्द करें या हटाएं",
    error:
      "PDF नहीं बन पाई। सीमा, पन्नों की संख्या और फाइलें जाँचें। पासवर्ड वाली या खराब PDF स्वीकार नहीं है।",
    busy: "तैयार हो रही है…",
    ready: "जाँची हुई PDF के पन्ने और आकार",
    pages: "पन्ने",
    save: "PDF की कॉपी सेव करें",
  },
};
const control =
  "w-full rounded-lg border border-slate-400 dark:border-slate-600 bg-background px-3 py-3 min-h-12";
const button =
  "min-h-12 rounded-lg px-4 py-3 font-semibold bg-indigo-700 text-white disabled:opacity-50";
export function PdfWork({
  locale,
  initial = "merge",
}: {
  locale: Locale;
  initial?: PdfTask;
}) {
  const text = t[locale];
  const [task, setTask] = useState<PdfTask>(initial),
    [files, setFiles] = useState<File[]>([]),
    [range, setRange] = useState(""),
    [output, setOutput] = useState<PdfResult | null>(null),
    [url, setUrl] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const active = useRef<AbortController | null>(null),
    activeUrl = useRef(""),
    picker = useRef<HTMLInputElement>(null);
  useEffect(
    () => () => {
      active.current?.abort();
      if (activeUrl.current) URL.revokeObjectURL(activeUrl.current);
    },
    [],
  );
  function reset() {
    active.current?.abort();
    active.current = null;
    if (activeUrl.current) URL.revokeObjectURL(activeUrl.current);
    activeUrl.current = "";
    setOutput(null);
    setUrl("");
    setBusy(false);
    setError(false);
  }
  function clear() {
    reset();
    setFiles([]);
    if (picker.current) picker.current.value = "";
  }
  async function run() {
    reset();
    const c = new AbortController();
    active.current = c;
    setBusy(true);
    try {
      const result = await preparePdf(task, files, range, c.signal);
      if (c.signal.aborted) return;
      const u = URL.createObjectURL(result.blob);
      activeUrl.current = u;
      setUrl(u);
      setOutput(result);
    } catch {
      if (!c.signal.aborted) setError(true);
    } finally {
      if (active.current === c) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <section className="rounded-2xl border border-slate-300 dark:border-slate-700 p-5 space-y-4">
      <h2 className="text-xl font-bold">{text.heading}</h2>
      <label className="block">
        {text.heading}
        <select
          aria-label={text.heading}
          className={control}
          value={task}
          onChange={(e) => {
            clear();
            setTask(e.target.value as PdfTask);
          }}
        >
          <option value="merge">{text.merge}</option>
          <option value="extract">{text.extract}</option>
          <option value="photos">{text.photos}</option>
        </select>
      </label>
      <p>{text.note}</p>
      <label className="block">
        {text.choose}
        <input
          ref={picker}
          className={control}
          type="file"
          accept={
            task === "photos"
              ? "image/jpeg,image/png,image/webp"
              : "application/pdf"
          }
          multiple={task !== "extract"}
          onChange={(e) => {
            reset();
            setFiles(Array.from(e.target.files ?? []));
          }}
        />
      </label>
      {task === "extract" && (
        <label className="block">
          {text.range}
          <input
            className={control}
            maxLength={240}
            value={range}
            onChange={(e) => {
              reset();
              setRange(e.target.value);
            }}
          />
        </label>
      )}
      <div className="flex gap-3">
        <button
          type="button"
          className={button}
          disabled={!files.length || busy}
          onClick={() => void run()}
        >
          {busy ? text.busy : text.run}
        </button>
        <button type="button" className="underline min-h-12" onClick={clear}>
          {text.cancel}
        </button>
      </div>
      {error && <p role="alert">{text.error}</p>}
      <div aria-live="polite">
        {output && url && (
          <div>
            <p>
              {text.ready}: {output.pages} {text.pages}, {output.bytes} B
            </p>
            <a
              className={button + " inline-block"}
              href={url}
              download="toolvines-prepared.pdf"
            >
              {text.save}
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
