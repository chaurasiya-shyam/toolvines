"use client";
import { useState } from "react";
import { age, calculate } from "@/lib/local-work/calculators";
import type { Locale } from "@/lib/local-work/dictionary";
import { normalizeDigits } from "@/lib/local-work/recipes";
export type WorkCalculator = "age" | "gst" | "emi";
const copy = {
  en: {
    heading: "Daily calculations",
    age: "Age",
    gst: "GST total",
    emi: "Monthly loan EMI",
    date: "Date of birth (YYYY-MM-DD)",
    amount: "Amount before GST (₹)",
    principal: "Loan principal (₹)",
    gstRate: "GST rate (%)",
    interest: "Annual interest (%)",
    months: "Number of months",
    calculate: "Calculate",
    result: "Result",
    invalid:
      "Enter valid, non-negative numbers and a valid birth date or loan term.",
    note: "Only an estimate. Enter the GST rate applicable to your goods or service; verify current tax rules. EMI excludes lender charges and taxes.",
    years: "completed years",
  },
  hi: {
    heading: "रोजमर्रा की गणना",
    age: "उम्र",
    gst: "GST सहित कुल राशि",
    emi: "हर महीने की ऋण किस्त",
    date: "जन्म तारीख (YYYY-MM-DD)",
    amount: "GST से पहले की राशि (₹)",
    principal: "ऋण की मूल राशि (₹)",
    gstRate: "GST दर (%)",
    interest: "सालाना ब्याज (%)",
    months: "कुल महीने",
    calculate: "गणना करें",
    result: "नतीजा",
    invalid: "सही धनात्मक या शून्य संख्याएं और सही जन्म तारीख या ऋण अवधि भरें।",
    note: "केवल अनुमान। अपने सामान या सेवा पर लागू GST दर भरें; ताजा कर नियम जाँचें। ऋण किस्त में बैंक शुल्क और कर शामिल नहीं हैं।",
    years: "पूरे वर्ष",
  },
};
const control =
  "w-full rounded-lg border border-slate-400 dark:border-slate-600 bg-background px-3 py-3 min-h-12";
export function CalculatorWork({
  locale,
  initial = "age",
}: {
  locale: Locale;
  initial?: WorkCalculator;
}) {
  const t = copy[locale];
  const [kind, setKind] = useState<WorkCalculator>(initial),
    [a, setA] = useState(""),
    [b, setB] = useState(""),
    [c, setC] = useState(""),
    [result, setResult] = useState<number | null>(null),
    [error, setError] = useState(false);
  const clear = () => {
    setResult(null);
    setError(false);
  };
  const field = (
    label: string,
    value: string,
    set: (v: string) => void,
    mode: "text" | "decimal" = "decimal",
  ) => (
    <label className="block">
      {label}
      <input
        className={control}
        inputMode={mode}
        maxLength={32}
        value={value}
        onChange={(e) => {
          clear();
          set(e.target.value);
        }}
      />
    </label>
  );
  function run() {
    clear();
    try {
      if (kind === "age") {
        setResult(age(a));
        return;
      }
      if (
        [a, b, ...(kind === "emi" ? [c] : [])].some(
          (v) => !/^\d+(?:\.\d+)?$/.test(normalizeDigits(v.trim())),
        )
      )
        throw Error("invalid");
      const value = calculate(kind, a, b, c || 0);
      if (!Number.isFinite(value)) throw Error("invalid");
      setResult(value);
    } catch {
      setError(true);
    }
  }
  return (
    <section className="rounded-2xl border border-slate-300 dark:border-slate-700 p-5 space-y-4">
      <h2 className="text-xl font-bold">{t.heading}</h2>
      <label className="block">
        {t.heading}
        <select
          aria-label={t.heading}
          className={control}
          value={kind}
          onChange={(e) => {
            clear();
            setA("");
            setB("");
            setC("");
            setKind(e.target.value as WorkCalculator);
          }}
        >
          {(["age", "gst", "emi"] as const).map((value) => (
            <option key={value} value={value}>
              {t[value]}
            </option>
          ))}
        </select>
      </label>
      {kind === "age" ? (
        field(t.date, a, setA, "text")
      ) : (
        <>
          {field(kind === "gst" ? t.amount : t.principal, a, setA)}
          {field(kind === "gst" ? t.gstRate : t.interest, b, setB)}
          {kind === "emi" && field(t.months, c, setC)}
          <p>{t.note}</p>
        </>
      )}
      <button
        type="button"
        className="min-h-12 rounded-lg px-4 py-3 font-semibold bg-indigo-700 text-white"
        onClick={run}
      >
        {t.calculate}
      </button>
      {error && <p role="alert">{t.invalid}</p>}
      <div aria-live="polite">
        {result !== null && (
          <p>
            {t.result}:{" "}
            {kind === "age"
              ? new Intl.NumberFormat(
                  locale === "hi" ? "hi-IN" : "en-IN",
                ).format(result) +
                " " +
                t.years
              : new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
                  style: "currency",
                  currency: "INR",
                }).format(result)}
          </p>
        )}
      </div>
    </section>
  );
}
