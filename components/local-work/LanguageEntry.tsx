"use client";
import Link from "next/link";
import { useSyncExternalStore } from "react";
function subscribe(change: () => void) {
  window.addEventListener("storage", change);
  window.addEventListener("tv-locale-changed", change);
  return () => {
    window.removeEventListener("storage", change);
    window.removeEventListener("tv-locale-changed", change);
  };
}
function snapshot() {
  try {
    return localStorage.getItem("tv_locale") === "en" ? "en" : "hi";
  } catch {
    return "hi";
  }
}
export function LanguageEntry() {
  const locale = useSyncExternalStore(subscribe, snapshot, () => "hi");
  return (
    <Link
      href={locale === "hi" ? "/hi" : "/local-work"}
      lang={locale}
      hrefLang={locale}
      prefetch={false}
      className="shrink-0 rounded-lg px-2 py-3 font-semibold text-sm text-indigo-700 dark:text-indigo-300 hover:underline"
    >
      {locale === "hi" ? "हिंदी" : "Local work"}
    </Link>
  );
}
