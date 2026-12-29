"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- each language opens as a full document, so the header, title and page language change together. */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { MouseEvent } from "react";
import { hasUnsavedWork, setUnsavedWork } from "@/lib/local-work/unsaved";
import {
  dictionary,
  type Locale,
  type WorkText,
} from "@/lib/local-work/dictionary";
import {
  convertLand,
  normalizeDigits,
  type Recipe,
  type LandUnit,
} from "@/lib/local-work/recipes";
import {
  prepareImage,
  type PreparedImage,
  type RasterFormat,
  type ImageFit,
} from "@/lib/image-processing/browser";
import { PdfWork } from "./PdfWork";
import { CalculatorWork } from "./CalculatorWork";
import {
  routeWorkspace,
  type WorkspaceRecipe,
} from "@/lib/local-work/workspace";
const control =
  "w-full rounded-lg border border-slate-400 dark:border-slate-600 bg-background px-3 py-3 min-h-12";
const button =
  "min-h-12 rounded-lg px-4 py-3 font-semibold bg-indigo-700 text-white disabled:opacity-50";
const panel =
  "rounded-2xl border border-slate-300 dark:border-slate-700 p-5 space-y-4";
const number = (s: string) =>
  s.trim() ? Number(normalizeDigits(s)) : undefined;
function ImageWork({
  t,
  title,
  seed,
  requireLimit = false,
  fileKind = "photo",
}: {
  t: WorkText;
  title: string;
  seed?: Extract<Recipe, { kind: "image" }>;
  requireLimit?: boolean;
  fileKind?: "photo" | "signature";
}) {
  const [file, setFile] = useState<File | null>(null),
    [max, setMax] = useState(
      seed?.maxKb?.toString() ?? (requireLimit ? "" : "50"),
    ),
    [min, setMin] = useState(""),
    [width, setWidth] = useState(seed?.width?.toString() ?? ""),
    [height, setHeight] = useState(seed?.height?.toString() ?? ""),
    [format, setFormat] = useState<RasterFormat>("jpeg"),
    [fit, setFit] = useState<ImageFit>("contain");
  const [output, setOutput] = useState<PreparedImage | null>(null),
    [url, setUrl] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const running = useRef<AbortController | null>(null),
    input = useRef<HTMLInputElement | null>(null),
    activeUrl = useRef("");
  useEffect(
    () => () => {
      running.current?.abort();
      if (activeUrl.current) URL.revokeObjectURL(activeUrl.current);
    },
    [],
  );
  function reset() {
    running.current?.abort();
    running.current = null;
    if (activeUrl.current) URL.revokeObjectURL(activeUrl.current);
    activeUrl.current = "";
    setBusy(false);
    setOutput(null);
    setUrl("");
    setError("");
  }
  function field(label: string, value: string, change: (v: string) => void) {
    return (
      <label className="block space-y-1">
        <span>{label}</span>
        <input
          inputMode="numeric"
          className={control}
          value={value}
          onChange={(e) => {
            reset();
            change(e.target.value);
          }}
        />
      </label>
    );
  }
  async function run() {
    reset();
    if (!file) return;
    const w = number(width),
      h = number(height),
      upper = number(max),
      lower = number(min);
    if (
      (w === undefined) !== (h === undefined) ||
      [w, h].some(
        (v) =>
          v !== undefined && (!Number.isSafeInteger(v) || v < 1 || v > 8192),
      ) ||
      (w && h && w * h > 16000000) ||
      upper === undefined ||
      !Number.isSafeInteger(upper) ||
      upper < 1 ||
      upper > 20000 ||
      (lower !== undefined &&
        (!Number.isSafeInteger(lower) || lower < 1 || lower > upper))
    ) {
      setError(t.invalid);
      return;
    }
    const controller = new AbortController();
    running.current = controller;
    setBusy(true);
    try {
      const result = await prepareImage(file, {
        format,
        width: w,
        height: h,
        maxBytes: upper * 1000,
        fit,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (lower !== undefined && result.bytes < lower * 1000) {
        setError(t.belowMin);
        return;
      }
      if (
        result.bytes > upper * 1000 ||
        result.format !== format ||
        (w !== undefined && result.width !== w) ||
        (h !== undefined && result.height !== h)
      )
        throw new Error("verification");
      const preparedUrl = URL.createObjectURL(result.blob);
      activeUrl.current = preparedUrl;
      setUrl(preparedUrl);
      setOutput(result);
    } catch {
      if (!controller.signal.aborted) setError(t.failed);
    } finally {
      if (running.current === controller) {
        setBusy(false);
        running.current = null;
      }
    }
  }
  return (
    <section className={panel}>
      <h2 className="text-xl font-bold">{title}</h2>
      <label className="block space-y-2">
        <span>{t.select}</span>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={control}
          onChange={(e) => {
            reset();
            setFile(e.target.files?.[0] ?? null);
          }}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        {field(t.max, max, setMax)}
        {field(t.min, min, setMin)}
        {field(t.width, width, setWidth)}
        {field(t.height, height, setHeight)}
      </div>
      <p className="text-sm">{t.dimensions}</p>
      <label className="block">
        {t.format}
        <select
          className={control}
          value={format}
          onChange={(e) => {
            reset();
            setFormat(e.target.value as RasterFormat);
          }}
        >
          <option value="jpeg">JPEG</option>
          <option value="png">PNG</option>
          <option value="webp">WebP</option>
        </select>
      </label>
      <label className="block">
        {t.fit}
        <select
          className={control}
          value={fit}
          onChange={(e) => {
            reset();
            setFit(e.target.value as ImageFit);
          }}
        >
          <option value="contain">{t.contain}</option>
          <option value="cover">{t.cover}</option>
        </select>
      </label>
      <p className="text-sm">{t.limits}</p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={button}
          disabled={!file || busy}
          onClick={() => void run()}
        >
          {busy ? t.busy : t.prepare}
        </button>
        <button
          type="button"
          className="min-h-12 underline px-3"
          onClick={() => {
            reset();
            setFile(null);
            if (input.current) input.current.value = "";
          }}
        >
          {t.clear}
        </button>
        {busy && (
          <button
            type="button"
            className="min-h-12 underline px-3"
            onClick={reset}
          >
            {t.cancel}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      {output && url && (
        <div className="space-y-3" aria-live="polite">
          <p className="font-semibold">
            {t.ready}: {output.width} × {output.height} px · {output.bytes}{" "}
            bytes · {output.format.toUpperCase()}
          </p>
          <img
            src={url}
            alt={t.preview}
            className="max-h-64 max-w-full object-contain"
          />
          <a
            href={url}
            download={
              "toolvines-" +
              fileKind +
              "." +
              (output.format === "jpeg" ? "jpg" : output.format)
            }
            className={button + " inline-block"}
          >
            {t.download}
          </a>
          <p>{t.original}</p>
        </div>
      )}
    </section>
  );
}
function LandWork({ t, locale }: { t: WorkText; locale: Locale }) {
  const [amount, setAmount] = useState("1"),
    [from, setFrom] = useState<LandUnit>("bigha"),
    [to, setTo] = useState<LandUnit>("m2"),
    [factor, setFactor] = useState(""),
    [biswa, setBiswa] = useState(""),
    [value, setValue] = useState<number | null>(null),
    [error, setError] = useState(false);
  const clear = () => {
    setValue(null);
    setError(false);
  };
  const unit = (label: string, v: LandUnit, set: (v: LandUnit) => void) => (
    <label className="block">
      {label}
      <select
        className={control}
        value={v}
        onChange={(e) => {
          clear();
          set(e.target.value as LandUnit);
        }}
      >
        {Object.entries(t.units).map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
  const numeric = (label: string, v: string, set: (v: string) => void) => (
    <label className="block">
      {label}
      <input
        className={control}
        inputMode="decimal"
        value={v}
        onChange={(e) => {
          clear();
          set(e.target.value);
        }}
      />
    </label>
  );
  return (
    <section className={panel}>
      <h2 className="text-xl font-bold">{t.land}</h2>
      {numeric(t.amount, amount, setAmount)}
      <div className="grid sm:grid-cols-2 gap-3">
        {unit(t.from, from, setFrom)}
        {unit(t.to, to, setTo)}
      </div>
      <p>{t.localFactors}</p>
      {(["bigha", "biswa"].includes(from) || ["bigha", "biswa"].includes(to)) &&
        numeric(t.factor, factor, setFactor)}
      {(from === "biswa" || to === "biswa") &&
        numeric(t.biswaFactor, biswa, setBiswa)}
      <button
        type="button"
        className={button}
        onClick={() => {
          clear();
          try {
            setValue(
              convertLand(
                number(amount) ?? NaN,
                from,
                to,
                number(factor) ?? NaN,
                number(biswa) ?? NaN,
              ),
            );
          } catch {
            setError(true);
          }
        }}
      >
        {t.convert}
      </button>
      {error && <p role="alert">{t.landInvalid}</p>}
      <div aria-live="polite">
        {value !== null && (
          <p>
            {t.result}:{" "}
            {new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
              maximumSignificantDigits: 10,
            }).format(value)}{" "}
            {t.units[to]}
          </p>
        )}
      </div>
      <p>{t.approx}</p>
    </section>
  );
}
export function LocalWork({ locale }: { locale: Locale }) {
  const t = dictionary[locale];
  const [query, setQuery] = useState(""),
    [recipe, setRecipe] = useState<WorkspaceRecipe>({ kind: "image" }),
    [revision, setRevision] = useState(0),
    [message, setMessage] = useState("");
  useEffect(() => {
    setUnsavedWork(false);
    return () => setUnsavedWork(false);
  }, []);
  function choose(next: WorkspaceRecipe) {
    setRecipe(next);
    setRevision((i) => i + 1);
    setMessage("");
  }
  function route() {
    const next = routeWorkspace(query);
    if (!next) {
      setMessage(t.noMatch);
      return;
    }
    choose(next);
    setMessage(t.routed);
    setQuery("");
  }
  function preference(event: MouseEvent<HTMLAnchorElement>, next: Locale) {
    if (next === locale) {
      event.preventDefault();
      return;
    }
    if (
      hasUnsavedWork() &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey &&
      !window.confirm(t.switchWarning)
    )
      event.preventDefault();
  }
  return (
    <main
      lang={locale}
      className="mx-auto max-w-4xl px-4 py-8 space-y-6"
      onChangeCapture={() => setUnsavedWork(true)}
    >
      <div className="flex items-center justify-between gap-2">
        <Link href="/tools" prefetch={false} className="underline">
          {t.more}
        </Link>
        <nav aria-label={t.language} className="flex gap-4">
          <a
            lang="hi"
            href="/hi"
            hrefLang="hi"
            onClick={(event) => preference(event, "hi")}
            aria-current={locale === "hi" ? "page" : undefined}
            className="underline"
          >
            हिंदी
          </a>
          <a
            lang="en"
            href="/local-work"
            hrefLang="en"
            onClick={(event) => preference(event, "en")}
            aria-current={locale === "en" ? "page" : undefined}
            className="underline"
          >
            English
          </a>
        </nav>
      </div>
      <h1 className="text-3xl font-bold">{t.title}</h1>
      <p>{t.subtitle}</p>
      <p className="rounded-lg bg-indigo-50 dark:bg-indigo-950 p-4">
        {t.local}
      </p>
      <form
        id="work-command"
        onSubmit={(e) => {
          e.preventDefault();
          route();
        }}
        className={panel}
      >
        <label className="block">
          {t.command}
          <input
            className={control}
            maxLength={160}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.placeholder}
          />
        </label>
        <div className="flex gap-3">
          <button className={button}>{t.route}</button>
          <button
            type="button"
            className="underline"
            onClick={() => {
              setQuery("");
              setMessage("");
            }}
          >
            {t.close}
          </button>
        </div>
        <p>
          {t.help}: {t.example1}; {t.example2}; {t.example3}
        </p>
        {message && <p role="status">{message}</p>}
      </form>
      <div id="work-tools" className="flex flex-wrap gap-3">
        {(["image", "application", "land"] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={recipe.kind === kind}
            className={button}
            onClick={() => choose({ kind })}
          >
            {t[kind]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className={button}
          aria-pressed={recipe.kind === "pdf"}
          onClick={() => choose({ kind: "pdf" })}
        >
          {locale === "hi" ? "PDF तैयार करें" : "PDF preparation"}
        </button>
        <button
          type="button"
          className={button}
          aria-pressed={recipe.kind === "calculator"}
          onClick={() => choose({ kind: "calculator" })}
        >
          {locale === "hi" ? "उम्र, GST, EMI" : "Age, GST, EMI"}
        </button>
      </div>
      {recipe.kind === "pdf" && (
        <PdfWork key={revision} locale={locale} initial={recipe.task} />
      )}
      {recipe.kind === "calculator" && (
        <CalculatorWork key={revision} locale={locale} initial={recipe.task} />
      )}
      {recipe.kind === "image" && (
        <ImageWork key={revision} title={t.image} t={t} seed={recipe} />
      )}
      {recipe.kind === "application" && (
        <div key={revision} className="space-y-4">
          <h2 className="text-xl font-bold">{t.application}</h2>
          <p>{t.packHelp}</p>
          <p className="border border-amber-500 rounded-lg p-3">{t.packNote}</p>
          <ImageWork title={t.photo} t={t} requireLimit />
          <ImageWork
            title={t.signature}
            t={t}
            requireLimit
            fileKind="signature"
          />
          <fieldset className={panel}>
            <legend>{t.checklist}</legend>
            {[t.checkSource, t.checkPhoto, t.checkSign, t.checkPortal].map(
              (label) => (
                <label key={label} className="flex gap-3 items-start">
                  <input type="checkbox" className="size-5 mt-1" />
                  {label}
                </label>
              ),
            )}
          </fieldset>
        </div>
      )}
      {recipe.kind === "land" && (
        <LandWork key={revision} t={t} locale={locale} />
      )}
      <section
        id="work-help"
        className={panel}
        aria-labelledby="work-help-title"
      >
        <h2 id="work-help-title" className="text-xl font-bold">
          {locale === "hi" ? "काम कैसे करें" : "How to use the workspace"}
        </h2>
        {locale === "hi" ? (
          <ol className="list-decimal pl-6 space-y-2">
            <li>
              ऊपर काम लिखें या कोई टूल चुनें। नाम, पहचान संख्या और पासवर्ड न
              लिखें।
            </li>
            <li>
              फाइल चुनें और सही पिक्सेल, आकार या पन्नों की जानकारी भरें। आवेदन
              के लिए ताजा आधिकारिक सूचना पढ़ें।
            </li>
            <li>
              बना हुआ नतीजा जाँचें और कॉपी सेव करें। मूल फाइल नहीं बदलती। किसी
              सरकारी पोर्टल पर आवेदन अपने आप नहीं भेजा जाता।
            </li>
            <li>
              भूमि, GST या ऋण की गणना को अनुमान मानें और स्थानीय नियम या सही दर
              जाँचें।
            </li>
          </ol>
        ) : (
          <ol className="list-decimal pl-6 space-y-2">
            <li>
              Describe a task or choose a tool. Do not enter names, identity
              numbers or passwords.
            </li>
            <li>
              Choose files and enter your requested dimensions, size or page
              range. Check current official instructions for applications.
            </li>
            <li>
              Review the result and save a copy. Originals stay unchanged. No
              automatic government portal submission.
            </li>
            <li>
              Use land, GST and loan calculations as estimates and verify local
              rules and rates.
            </li>
          </ol>
        )}
      </section>
    </main>
  );
}
