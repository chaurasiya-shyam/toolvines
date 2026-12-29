"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- full-document navigation isolates sensitive local work from scripts already loaded on another route. */
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { dictionary } from "@/lib/local-work/dictionary";
import { hasUnsavedWork } from "@/lib/local-work/unsaved";

type Locale = "en" | "hi";

const copy = {
  en: {
    button: "Language: English (EN)",
    short: "EN",
    hindiNote: "Photo, PDF and calculator workspace",
    workspace: "English workspace",
    workspaceNote: "Photo, PDF and calculator tasks in one place",
  },
  hi: {
    button: "भाषा: हिंदी",
    short: "हिं",
  },
} as const;

const itemClass =
  "flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 dark:text-slate-300";
const linkClass = `${itemClass} hover:bg-slate-100 dark:hover:bg-slate-800`;

const noSubscription = () => () => {};

/** The English page someone came from, or the English version of this workspace. */
export function englishReturnHref(referrer: string, host: string): string {
  try {
    const url = new URL(referrer);
    const apex = host.replace(/^www\./, "");
    if (url.host !== host && !url.host.endsWith(`.${apex}`)) return "/local-work";
    if (/^\/(hi|admin|api)(\/|$)/.test(url.pathname)) return "/local-work";
    return url.href;
  } catch {
    return "/local-work";
  }
}

/** Asks first only when something was entered. Opening another tab keeps the work. */
function confirmLeave(event: MouseEvent<HTMLAnchorElement>, current: Locale) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (hasUnsavedWork() && !window.confirm(dictionary[current].switchWarning))
    event.preventDefault();
}

/**
 * Language menu for the header. Only the photo, PDF and calculator workspace is translated,
 * so the Hindi option says so instead of promising a Hindi version of the whole site.
 */
export function LanguageMenu({
  current,
  className = "",
}: {
  current: Locale;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const t = copy[current];
  const englishHref = useSyncExternalStore(
    noSubscription,
    () => englishReturnHref(document.referrer, window.location.host),
    () => "/local-work",
  );

  // Back can restore this page exactly as it was left, with the menu still open.
  useEffect(() => {
    const close = (event: PageTransitionEvent) => {
      if (event.persisted) setOpen(false);
    };
    window.addEventListener("pageshow", close);
    return () => window.removeEventListener("pageshow", close);
  }, []);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className={`relative shrink-0 ${className}`}
      onBlur={(event) => {
        if (event.relatedTarget && !root.current?.contains(event.relatedTarget))
          setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label={t.button}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <Globe className="h-4 w-4" aria-hidden="true" />
        {t.short}
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      <ul
        id={menuId}
        hidden={!open}
        className="absolute right-0 top-full z-30 mt-1 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900"
      >
        <li>
          {current === "en" ? (
            <span lang="en" aria-current="true" className={`${itemClass} font-semibold`}>
              English
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            </span>
          ) : (
            <a
              href={englishHref}
              lang="en"
              hrefLang="en"
              onClick={(event) => confirmLeave(event, current)}
              className={linkClass}
            >
              English
            </a>
          )}
        </li>
        <li>
          {current === "hi" ? (
            <span lang="hi" aria-current="true" className={`${itemClass} font-semibold`}>
              हिंदी
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            </span>
          ) : (
            <a
              href="/hi"
              hrefLang="hi"
              onClick={(event) => confirmLeave(event, current)}
              className={linkClass}
            >
              <span>
                <span lang="hi">हिंदी</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  {copy.en.hindiNote}
                </span>
              </span>
            </a>
          )}
        </li>
        {current === "en" && (
          <li>
            <a href="/local-work" hrefLang="en" className={linkClass}>
              <span>
                {copy.en.workspace}
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  {copy.en.workspaceNote}
                </span>
              </span>
            </a>
          </li>
        )}
      </ul>
    </div>
  );
}
