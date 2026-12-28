"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- full-document navigation keeps sensitive workspace separate from other pages. */
import { useEffect, type MouseEvent } from "react";
import Image from "next/image";
import { dictionary } from "@/lib/local-work/dictionary";

const leaveWarning =
  "यह कार्यक्षेत्र छोड़ें? चुनी हुई फाइलें, भरी हुई जानकारी और सेव न किए गए नतीजे हट जाएंगे।";

function leave(event: MouseEvent<HTMLAnchorElement>, englishWorkspace = false) {
  // Opening another tab leaves the current workspace intact.
  if (
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.shiftKey &&
    !window.confirm(
      englishWorkspace ? dictionary.hi.switchWarning : leaveWarning,
    )
  ) {
    event.preventDefault();
    return;
  }
  if (englishWorkspace) {
    try {
      localStorage.setItem("tv_locale", "en");
      window.dispatchEvent(new Event("tv-locale-changed"));
    } catch {
      // Preference storage is optional.
    }
  }
}

/** The page content already declares lang=hi in SSR. Set the HTML language on hydration. */
export function HindiDocumentLanguage() {
  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = "hi";
    return () => {
      document.documentElement.lang = previous;
    };
  }, []);
  return null;
}

export function HindiNavbar() {
  return (
    <header lang="hi" className="border-b border-border bg-background">
      <nav aria-label="मुख्य मेनू" className="mx-auto max-w-4xl px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            href="#main-content"
            className="inline-flex min-h-12 items-center gap-2 font-bold text-lg text-indigo-700 dark:text-indigo-300"
          >
            <Image
              src="/icon.svg"
              width={32}
              height={32}
              alt=""
              className="dark:hidden"
            />
            <Image
              src="/icon-light.svg"
              width={32}
              height={32}
              alt=""
              className="hidden dark:block"
            />
            ToolVines <span className="text-sm font-medium">हिंदी</span>
          </a>
          <a
            href="/local-work"
            hrefLang="en"
            onClick={(event) => leave(event, true)}
            className="min-h-12 inline-flex items-center rounded-lg border border-indigo-500 px-3 font-semibold hover:underline"
          >
            अंग्रेजी (<span lang="en">English</span>)
          </a>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 py-1 text-sm font-medium">
          <a
            className="inline-flex items-center min-h-11 underline"
            href="#work-command"
          >
            काम खोजें
          </a>
          <a
            className="inline-flex items-center min-h-11 underline"
            href="#work-tools"
          >
            टूल चुनें
          </a>
          <a
            className="inline-flex items-center min-h-11 underline"
            href="#work-help"
          >
            मदद
          </a>
          <a
            className="inline-flex items-center min-h-11 underline"
            href="/tools"
            hrefLang="en"
            onClick={leave}
          >
            सभी टूल (अंग्रेजी)
          </a>
        </div>
      </nav>
    </header>
  );
}

export function HindiFooter() {
  return (
    <footer lang="hi" className="border-t border-border bg-card py-8">
      <div className="mx-auto max-w-4xl px-4 space-y-5">
        <p className="text-xl font-bold">ToolVines · हिंदी</p>
        <p>
          फोटो और PDF तैयार करें, आवेदन की जरूरतें जाँचें और रोजमर्रा की गणना
          करें।
        </p>
        <div className="grid sm:grid-cols-2 gap-5">
          <section>
            <h2 className="font-semibold">सहायता</h2>
            <ul className="space-y-2 mt-2">
              <li>
                <a href="#work-help" className="underline">
                  हिंदी में काम करने का तरीका
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  hrefLang="en"
                  onClick={leave}
                  className="underline"
                >
                  संपर्क (अंग्रेजी पृष्ठ)
                </a>
              </li>
              <li>
                <a
                  href="/about"
                  hrefLang="en"
                  onClick={leave}
                  className="underline"
                >
                  हमारे बारे में (अंग्रेजी पृष्ठ)
                </a>
              </li>
            </ul>
          </section>
          <section>
            <h2 className="font-semibold">नीतियां और शर्तें</h2>
            <ul className="space-y-2 mt-2">
              <li>
                <a
                  href="/privacy"
                  hrefLang="en"
                  onClick={leave}
                  className="underline"
                >
                  गोपनीयता नीति (अंग्रेजी)
                </a>
              </li>
              <li>
                <a
                  href="/terms"
                  hrefLang="en"
                  onClick={leave}
                  className="underline"
                >
                  सेवा की शर्तें (अंग्रेजी)
                </a>
              </li>
              <li>
                <a
                  href="/cookie-policy"
                  hrefLang="en"
                  onClick={leave}
                  className="underline"
                >
                  कुकी नीति (अंग्रेजी)
                </a>
              </li>
              <li>
                <a
                  href="/disclaimer"
                  hrefLang="en"
                  onClick={leave}
                  className="underline"
                >
                  अस्वीकरण (अंग्रेजी)
                </a>
              </li>
            </ul>
          </section>
        </div>
        <p className="text-sm">
          ToolVines, NeelStack Solutions Private Limited का उत्पाद है। हिंदी
          कार्यक्षेत्र के अलावा बाकी टूल और नीतियां अभी अंग्रेजी में हैं।
        </p>
      </div>
    </footer>
  );
}
