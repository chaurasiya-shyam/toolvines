import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { route } from "./core/intent";
import { clearCaptureCache } from "./platform/capture";
import { clearExportCache } from "./platform/export";
import { onImport, pendingImport, readImport } from "./platform/import";
import { strings } from "./strings";
import {
  Age,
  Arrange,
  Compress,
  CopyText,
  Emi,
  FormCheck,
  Gst,
  Join,
  Land,
  PageToPhoto,
  PdfToWord,
  PhotosToPdf,
  WordToPdf,
} from "./tools";
import { Photo } from "./photo";
import { Reader } from "./viewers";
import {
  Icon,
  IconButton,
  PDF_TYPE,
  PHOTO_TYPES,
  WORD_ACCEPT,
  isPdf,
  isWord,
} from "./ui";
import "./style.css";

const SCREENS = {
  reader: Reader,
  pdfWord: PdfToWord,
  wordPdf: WordToPdf,
  pdfCompress: Compress,
  merge: Join,
  edit: Arrange,
  pdfImage: PageToPhoto,
  image: Photo,
  photoPdf: PhotosToPdf,
  ocr: CopyText,
  pack: FormCheck,
  age: Age,
  emi: Emi,
  gst: Gst,
  land: Land,
};
const GROUPS = [
  [
    "groupPdf",
    [
      "reader",
      "pdfWord",
      "wordPdf",
      "pdfCompress",
      "merge",
      "edit",
      "pdfImage",
    ],
  ],
  ["groupPhoto", ["image", "photoPdf", "ocr", "pack"]],
  ["groupCalc", ["age", "emi", "gst", "land"]],
];

function stored(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function store(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The phone may block storage. The app works without it.
  }
}
function firstLanguage() {
  const saved = stored("tv-lang");
  if (saved === "hi" || saved === "en") return saved;
  return navigator.language?.startsWith("hi") ? "hi" : "en";
}

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 512 512" aria-hidden="true">
      <rect width="512" height="512" rx="116" fill="#147A5C" />
      <path
        d="M78 112 C150 112 200 130 222 188 L256 276 V420 C224 420 202 406 190 376 Z"
        fill="#FFFFFF"
      />
      <path
        d="M434 112 C362 112 312 130 290 188 L256 276 V420 C288 420 310 406 322 376 Z"
        fill="#A9E5CB"
      />
    </svg>
  );
}

function App() {
  const [lang, setLang] = useState(firstLanguage);
  const t = (key) => strings[lang][key] ?? strings[lang].error;
  // The open tool, with the file or settings it was opened with.
  const [screen, setScreen] = useState(null);
  const [recent, setRecent] = useState(() =>
    (Array.isArray(stored("tv-recents")) ? stored("tv-recents") : []).filter(
      (id) => Object.hasOwn(SCREENS, id),
    ),
  );
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    document.documentElement.lang = lang;
    store("tv-lang", lang);
  }, [lang]);
  useEffect(() => {
    void clearExportCache();
    void clearCaptureCache();
    // A file opened with ToolVines from another app goes straight to its tool.
    let busy = false;
    const check = async () => {
      if (busy) return;
      busy = true;
      try {
        if (await pendingImport()) show.current.file(await readImport());
      } catch {
        show.current.problem("invalidFile");
      } finally {
        busy = false;
      }
    };
    return onImport(check);
  }, []);
  // The phone's back button closes the tool, not the app.
  useEffect(() => {
    const back = () => {
      setScreen(null);
      window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  function open(id, options = {}) {
    if (!screen) history.pushState({ tool: id }, "");
    setScreen({ id, options, key: Date.now() });
    setNotice("");
    window.scrollTo(0, 0);
    const next = [id, ...recent.filter((x) => x !== id)].slice(0, 4);
    setRecent(next);
    store("tv-recents", next);
  }
  function openFile(file) {
    if (!file.size) return setNotice("invalidFile");
    if (isPdf(file) || isWord(file)) open("reader", { file });
    else open("image", { file });
  }
  const show = useRef({});
  show.current = {
    file: openFile,
    problem(key) {
      if (screen) history.back();
      setNotice(key);
    },
  };
  const Screen = screen && SCREENS[screen.id];
  return (
    <>
      <header>
        {Screen ? (
          <>
            <IconButton
              icon="back"
              label={t("back")}
              onClick={() => history.back()}
            />
            <h1>{t(screen.id)}</h1>
          </>
        ) : (
          <div className="brand">
            <Mark />
            ToolVines
          </div>
        )}
        <button
          className="language"
          onClick={() => setLang(lang === "en" ? "hi" : "en")}
          aria-label={
            t("language") + ": " + (lang === "en" ? "हिंदी" : "English")
          }
        >
          {lang === "en" ? "हिंदी" : "English"}
        </button>
      </header>
      <main>
        {Screen ? (
          <Screen
            key={screen.key}
            t={t}
            open={open}
            carried={screen.options.file}
            preset={screen.options}
          />
        ) : (
          <>
            <label className="open-file">
              <Icon id="file" />
              <span>
                <strong>{t("openFile")}</strong>
                {t("openHint")}
              </span>
              <input
                type="file"
                aria-label={t("openFile")}
                accept={[PDF_TYPE, WORD_ACCEPT, PHOTO_TYPES].join(",")}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) openFile(file);
                }}
              />
            </label>
            <form
              className="finder"
              onSubmit={(e) => {
                e.preventDefault();
                const found = route(query);
                if (found) open(found.tool, found);
                else setNotice("unknown");
              }}
            >
              <input
                type="search"
                enterKeyHint="search"
                value={query}
                maxLength={160}
                placeholder={t("search")}
                aria-label={t("search")}
                onChange={(e) => setQuery(e.target.value)}
              />
              <IconButton
                icon="find"
                label={t("find")}
                type="submit"
                disabled={!query.trim()}
              />
            </form>
            {notice && (
              <p role="status" className="problem">
                {t(notice)}
              </p>
            )}
            {recent.length > 1 && (
              <section>
                <h2>{t("recent")}</h2>
                <div className="chips">
                  {recent.map((id) => (
                    <button key={id} onClick={() => open(id)}>
                      {t(id)}
                    </button>
                  ))}
                </div>
              </section>
            )}
            {GROUPS.map(([group, ids]) => (
              <section key={group}>
                <h2>{t(group)}</h2>
                <div className="grid">
                  {ids.map((id) => (
                    <button className="tile" key={id} onClick={() => open(id)}>
                      <Icon id={id} />
                      {t(id)}
                    </button>
                  ))}
                </div>
              </section>
            ))}
            <p className="privacy">{t("privacy")}</p>
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
