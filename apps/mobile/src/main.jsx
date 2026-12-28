import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  prepareImage,
  inspectImage,
} from "../../../lib/image-processing/browser.ts";
import { route, calculate, age } from "./core/intent";
import {
  exportFile,
  shareFile,
  native,
  clearExportCache,
} from "./platform/export";
import { pendingImport, discardImport, readImport } from "./platform/import";
import { capturePhoto, clearCaptureCache } from "./platform/capture";
import "./style.css";
const pdf = () => import("./core/pdf");
const merge = (...a) => pdf().then((m) => m.merge(...a));
const edit = (...a) => pdf().then((m) => m.edit(...a));
const photoPdf = (...a) => pdf().then((m) => m.photoPdf(...a));
const compressPdf = (...a) => pdf().then((m) => m.compressPdf(...a));
const openReader = (...a) => pdf().then((m) => m.openReader(...a));
const renderPage = (...a) => pdf().then((m) => m.renderPage(...a));
const pdfImage = (...a) => pdf().then((m) => m.pdfImage(...a));
const recognize = (...a) => import("./core/ocr").then((m) => m.recognize(...a));
const strings = {
  en: {
    title: "Tools for everyday work",
    shared: "A file was shared to ToolVines (up to 8 MB).",
    readShared: "Open shared file",
    discard: "Dismiss",
    intro: "Offline. Private. Your files stay on your device.",
    query: "Tell us what to do",
    ask: "Find tool",
    unknown: "Choose a tool from the list.",
    back: "All tools",
    files: "Choose local files",
    camera: "Capture photo",
    captureError:
      "Camera cancelled or unavailable. Choose a gallery image (camera limit 8 MB).",
    run: "Process",
    save: "Save copy",
    share: "Share copy",
    clearCache: "Clear temporary shared files",
    done: "Verified output",
    saved: "Copy export completed.",
    saveFailure:
      "Export cancelled or unsuccessful. If a file was created at your destination, check it before use.",
    sharedDone: "Share chooser opened. Receiving app handles the copy.",
    processingTimeout: "Processing timed out. Try a smaller file.",
    busy: "Working locally…",
    error: "Unable to process. Check the file, options and limits.",
    invalidPages: "Enter valid page numbers, e.g. 1-3,5.",
    tooManyPages: "Use a PDF of at most 60 pages.",
    invalidFile: "Unsupported or too large. Limit: 20 MB per file.",
    cannotCompress:
      "Cannot reach the target with lossless compression. Original retained.",
    invalidInput: "Check the numeric inputs.",
    image: "Photo size & format",
    photoPdf: "Photos to PDF / scan",
    reader: "Read PDF",
    merge: "Join PDFs",
    edit: "Extract / reorder / rotate PDF",
    pdfCompress: "Compress PDF",
    pdfImage: "PDF page to JPG",
    pack: "Application preparation",
    ocr: "Text from photo (OCR)",
    ocrLang: "Text language",
    ocrReview:
      "Review extracted text carefully before using it. Text is not verified.",
    ocrTimeout: "Text reading timed out. Try a clearer, smaller photo.",
    copy: "Copy text",
    age: "Age",
    emi: "Loan EMI",
    gst: "GST inclusive amount",
    land: "Land area conversion",
    format: "Format",
    width: "Width (px, optional)",
    height: "Height (px, optional)",
    kb: "Maximum size (KB, optional)",
    fit: "Fit (contain / cover)",
    contain: "Contain",
    cover: "Crop to fit",
    crop: "Manual crop (optional, x,y,w,h)",
    pages: "Pages in desired order, e.g. 3,1-2; blank = all",
    rotate: "Rotate clockwise",
    prev: "Previous",
    next: "Next",
    zoom: "Zoom",
    page: "Page",
    select: "Select a local PDF to read",
    amount: "Amount / area",
    rate: "Rate (%) / m² per local unit",
    months: "Months",
    birth: "Date of birth",
    note: "Use your own verified requirements. No government affiliation or submission.",
    check: "Requirements checked",
    photo: "Photo",
    signature: "Signature image",
    documents: "Required documents",
    verify: "Verify selected file constraints",
    max: "Max size KB",
    min: "Min size KB",
    local:
      "No files are uploaded. Re-open a file when needed; we retain only tool shortcuts.",
    recent: "Recently used",
    favorites: "Favorites",
    star: "Favorite",
    unstar: "Remove favorite",
    clear: "Clear history",
    optional: "Optional",
    open: "Open",
    settings: "Language",
    privacy: "Privacy",
    copyright: "ToolVines • NeelStack",
    lossless:
      "Lossless optimization may not reduce scanned PDFs enough. No fake exact size.",
    fileCount: "Selected files",
    calc: "Calculate",
    output: "Result",
    rural:
      "Land factors vary locally. Enter your verified square metre factor.",
    estimate: "Estimate only; confirm current rates and terms.",
    noMatch:
      "Output cannot satisfy these exact settings. Try a larger limit or different size.",
    ready: "Fits selected requirements",
    pending: "Check the requirements yourself.",
    mode: "Local tools",
    scan: "Camera or gallery; crop photos separately using Photo size & format.",
    signatureWarning:
      "Editing or optimizing may change forms, bookmarks, annotations or invalidate digital signatures. Keep the original.",
    checkFile: "Verify one role and the actual file",
    role: "File role",
    expectedFormat: "Required format",
    pdf: "PDF",
    dimensions: "Required dimensions (both or neither)",
    limit: "Choose 20 MB or smaller.",
  },
  hi: {
    title: "रोज़मर्रा के काम के टूल",
    shared: "ToolVines में फ़ाइल साझा की गई (अधिकतम 8 MB)।",
    readShared: "साझा फ़ाइल खोलें",
    discard: "हटाएं",
    intro: "ऑफ़लाइन और निजी। फ़ाइलें आपके फ़ोन पर रहती हैं।",
    query: "बताएं क्या करना है",
    ask: "टूल खोजें",
    unknown: "सूची से टूल चुनें।",
    back: "सभी टूल",
    files: "फ़ोन से फ़ाइल चुनें",
    camera: "फ़ोटो खींचें",
    captureError:
      "कैमरा बंद हुआ या उपलब्ध नहीं है। गैलरी से फ़ोटो चुनें (कैमरा सीमा 8 MB)।",
    run: "तैयार करें",
    save: "कॉपी सेव करें",
    share: "कॉपी साझा करें",
    clearCache: "अस्थायी साझा फ़ाइलें हटाएं",
    done: "जाँचा गया आउटपुट",
    saved: "कॉपी एक्सपोर्ट पूरी हुई।",
    saveFailure:
      "एक्सपोर्ट रद्द हुआ या पूरा नहीं हुआ। चुनी जगह पर फ़ाइल बनी हो तो इस्तेमाल से पहले जाँचें।",
    sharedDone: "साझा करने का विकल्प खुला। दूसरी ऐप कॉपी संभालती है।",
    processingTimeout: "काम में अधिक समय लगा। छोटी फ़ाइल चुनें।",
    busy: "फ़ोन पर काम हो रहा है…",
    error: "काम पूरा नहीं हुआ। फ़ाइल, सेटिंग और सीमा जाँचें।",
    invalidPages: "सही पेज संख्या लिखें, जैसे 1-3,5।",
    tooManyPages: "अधिकतम 60 पेज की PDF चुनें।",
    invalidFile: "फ़ाइल सही नहीं है या बड़ी है। सीमा 20 MB प्रति फ़ाइल।",
    cannotCompress:
      "बिना गुणवत्ता घटाए लक्ष्य नहीं मिला। मूल फ़ाइल सुरक्षित है।",
    invalidInput: "सही संख्या भरें।",
    image: "फ़ोटो का आकार और फ़ॉर्मेट",
    photoPdf: "फ़ोटो से PDF / स्कैन",
    reader: "PDF पढ़ें",
    merge: "PDF जोड़ें",
    edit: "PDF पेज निकालें / क्रम बदलें / घुमाएं",
    pdfCompress: "PDF छोटी करें",
    pdfImage: "PDF पेज से JPG",
    pack: "आवेदन की तैयारी",
    ocr: "फ़ोटो से टेक्स्ट (OCR)",
    ocrLang: "टेक्स्ट की भाषा",
    ocrReview:
      "निकाला गया टेक्स्ट इस्तेमाल करने से पहले ध्यान से जाँचें। यह सत्यापित नहीं है।",
    ocrTimeout: "टेक्स्ट पढ़ने में अधिक समय लगा। साफ़ और छोटी फ़ोटो चुनें।",
    copy: "टेक्स्ट कॉपी करें",
    age: "उम्र",
    emi: "ऋण की EMI",
    gst: "GST सहित राशि",
    land: "भूमि क्षेत्र बदलें",
    format: "फ़ॉर्मेट",
    width: "चौड़ाई (पिक्सेल, वैकल्पिक)",
    height: "ऊंचाई (पिक्सेल, वैकल्पिक)",
    kb: "अधिकतम आकार (KB, वैकल्पिक)",
    fit: "फ़िट करने का तरीका",
    contain: "पूरा चित्र",
    cover: "फ़िट के लिए काटें",
    crop: "मैनुअल क्रॉप (वैकल्पिक, x,y,w,h)",
    pages: "पेज क्रम लिखें, जैसे 3,1-2; खाली = सभी",
    rotate: "दाईं ओर घुमाएं",
    prev: "पिछला",
    next: "अगला",
    zoom: "ज़ूम",
    page: "पेज",
    select: "पढ़ने के लिए फ़ोन से PDF चुनें",
    amount: "राशि / क्षेत्र",
    rate: "दर (%) / स्थानीय इकाई के प्रति वर्ग मीटर",
    months: "महीने",
    birth: "जन्म तिथि",
    note: "अपनी सत्यापित ज़रूरतें भरें। सरकारी संबद्धता या आवेदन जमा करने की सुविधा नहीं है।",
    check: "ज़रूरतों की जाँच की",
    photo: "फ़ोटो",
    signature: "हस्ताक्षर की फ़ोटो",
    documents: "ज़रूरी दस्तावेज़",
    verify: "चुनी फ़ाइल की सीमा जाँचें",
    max: "अधिकतम KB",
    min: "न्यूनतम KB",
    local:
      "फ़ाइल अपलोड नहीं होती। ज़रूरत पर फिर खोलें; केवल टूल शॉर्टकट सहेजे जाते हैं।",
    recent: "हाल में इस्तेमाल किए",
    favorites: "पसंदीदा",
    star: "पसंदीदा बनाएं",
    unstar: "पसंदीदा हटाएं",
    clear: "इतिहास मिटाएं",
    optional: "वैकल्पिक",
    open: "खोलें",
    settings: "भाषा",
    privacy: "गोपनीयता",
    copyright: "ToolVines • NeelStack",
    lossless:
      "बिना गुणवत्ता घटाए स्कैन PDF हमेशा छोटी नहीं होती। झूठा आकार नहीं दिखाते।",
    fileCount: "चुनी हुई फ़ाइलें",
    calc: "हिसाब लगाएं",
    output: "परिणाम",
    rural:
      "भूमि की इकाइयाँ जगह के हिसाब से बदलती हैं। सत्यापित वर्ग मीटर गुणक भरें।",
    estimate: "केवल अनुमान; मौजूदा दर और शर्तें जाँचें।",
    noMatch:
      "इन सटीक सेटिंग पर आउटपुट नहीं बन पाया। बड़ी सीमा या अलग आकार चुनें।",
    ready: "चुनी सीमा में",
    pending: "ज़रूरतें स्वयं जाँचें।",
    mode: "स्थानीय टूल",
    scan: "कैमरा या गैलरी; फ़ोटो का क्रॉप अलग टूल में करें।",
    signatureWarning:
      "बदलाव से फ़ॉर्म, बुकमार्क, टिप्पणियां या डिजिटल हस्ताक्षर बदल सकते हैं। मूल फ़ाइल रखें।",
    checkFile: "एक भूमिका और वास्तविक फ़ाइल जाँचें",
    role: "फ़ाइल की भूमिका",
    expectedFormat: "ज़रूरी फ़ॉर्मेट",
    pdf: "PDF",
    dimensions: "ज़रूरी पिक्सेल (दोनों या कोई नहीं)",
    limit: "20 MB या उससे छोटी फ़ाइल चुनें।",
  },
};
const tools = [
  "image",
  "photoPdf",
  "reader",
  "merge",
  "edit",
  "pdfCompress",
  "pdfImage",
  "pack",
  "ocr",
  "age",
  "emi",
  "gst",
  "land",
];
const iconPaths = {
  image: "M4 4h16v16H4z M4 15l5-5 4 4 3-3 4 4 M16 8h.1",
  photoPdf: "M5 3h10l4 4v14H5z M15 3v5h4 M8 17l3-4 2 2 2-2 2 4z",
  reader:
    "M3 5h7a2 2 0 0 1 2 2v14a4 4 0 0 0-4-3H3z M21 5h-7a2 2 0 0 0-2 2v14a4 4 0 0 1 4-3h5z",
  merge: "M3 4h7v12H3z M14 8h7v12h-7z M10 13h4 M12 11v4",
  edit: "M6 3v18 M3 6l3-3 3 3 M3 18l3 3 3-3 M15 4h6 M15 10h6 M15 16h6",
  pdfCompress: "M3 3h18v18H3z M6 6l4 4 M6 10h4V6 M18 18l-4-4 M18 14h-4v4",
  pdfImage: "M5 3h10l4 4v14H5z M15 3v5h4 M8 17l4-5 5 5 M15 11h.1",
  pack: "M5 4h14v17H5z M9 4V2h6v2 M8 13l3 3 5-6",
  ocr: "M4 4h4 M4 4v4 M20 4h-4 M20 4v4 M4 20h4 M4 20v-4 M20 20h-4 M20 20v-4 M8 8h8 M12 8v8",
  age: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M12 7v5l3 2",
  emi: "M7 5h10 M7 9h10 M8 5c9 0 9 8 0 8h-1l10 7",
  gst: "M5 19L19 5 M6 5a3 3 0 1 0 0 6a3 3 0 0 0 0-6z M18 13a3 3 0 1 0 0 6a3 3 0 0 0 0-6z",
  land: "M3 6l12-3 6 5-4 13-14-4z M4 12l14 4 M12 4l-3 15",
};
function ToolIcon({ id }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={iconPaths[id]} />
    </svg>
  );
}
function stored(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(fallback)
      ? Array.isArray(v)
        ? v.filter((x) => tools.includes(x)).slice(0, 20)
        : fallback
      : (v ?? fallback);
  } catch {
    return fallback;
  }
}
function store(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}
function App() {
  const [lang, setLang] = useState(() =>
    stored("tv-lang", "en") === "hi" ? "hi" : "en",
  );
  const t = (k) => strings[lang][k] ?? strings[lang].error;
  const [tool, setTool] = useState(null),
    [query, setQuery] = useState(""),
    [notice, setNotice] = useState(""),
    [recents, setRecents] = useState(() => stored("tv-recents", [])),
    [favs, setFavs] = useState(() => stored("tv-favs", [])),
    [preset, setPreset] = useState({}),
    [shared, setShared] = useState(false),
    [imported, setImported] = useState(null);
  useEffect(() => {
    void clearExportCache();
    void clearCaptureCache();
    if (!native) return;
    let active = true;
    const check = () =>
      pendingImport()
        .then((v) => {
          if (active) setShared(v);
        })
        .catch(() => {});
    check();
    document.addEventListener("visibilitychange", check);
    const timer = setInterval(check, 2000);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    store("tv-lang", lang);
  }, [lang]);
  function open(id, options = {}) {
    setTool(id);
    setPreset(options);
    setNotice("");
    const s = [id, ...recents.filter((x) => x !== id)].slice(0, 6);
    setRecents(s);
    store("tv-recents", s);
  }
  function favorite() {
    const next = favs.includes(tool)
      ? favs.filter((x) => x !== tool)
      : [...favs, tool];
    setFavs(next);
    store("tv-favs", next);
  }
  return (
    <>
      <header>
        <div className="brand">
          <svg
            className="mark"
            viewBox="0 0 512 512"
            aria-hidden="true"
            focusable="false"
          >
            <rect width="512" height="512" rx="116" fill="#147A5C" />
            <path
              d="M102 150 L210 376 C236 314 264 238 318 186"
              stroke="#FFFFFF"
              strokeWidth="58"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M316 188 C316 138 356 102 410 98 C410 150 374 188 316 188 Z"
              fill="#E9A23B"
            />
          </svg>
          ToolVines
        </div>
        <button
          onClick={() => setLang(lang === "en" ? "hi" : "en")}
          aria-label={
            t("settings") + ": " + (lang === "en" ? "हिंदी" : "English")
          }
        >
          {lang === "en" ? "हिंदी" : "English"}
        </button>
      </header>
      <main>
        {shared && (
          <section className="notice">
            <p>{t("shared")}</p>
            <button
              onClick={async () => {
                try {
                  const file = await readImport();
                  setImported(file);
                  open(file.type === "application/pdf" ? "reader" : "image");
                } catch {
                  setNotice("error");
                  setTool(null);
                } finally {
                  setShared(false);
                }
              }}
            >
              {t("readShared")}
            </button>{" "}
            <button
              onClick={async () => {
                await discardImport();
                setShared(false);
              }}
            >
              {t("discard")}
            </button>
          </section>
        )}
        {!tool ? (
          <>
            <section className="hero">
              <span>{t("mode")}</span>
              <h1>{t("title")}</h1>
              <p>{t("intro")}</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const r = route(query);
                  if (r) open(r.tool, r);
                  else setNotice("unknown");
                }}
              >
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("query")}
                  aria-label={t("query")}
                  maxLength={160}
                />
                <button className="primary">{t("ask")}</button>
              </form>
              {notice && <p role="status">{t(notice)}</p>}
            </section>
            {favs.length > 0 && (
              <section>
                <h2>{t("favorites")}</h2>
                <div className="chips">
                  {favs
                    .filter((x) => tools.includes(x))
                    .map((x) => (
                      <button key={x} onClick={() => open(x)}>
                        {t(x)}
                      </button>
                    ))}
                </div>
              </section>
            )}
            {recents.length > 0 && (
              <section>
                <h2>{t("recent")}</h2>
                <div className="chips">
                  {recents
                    .filter((x) => tools.includes(x))
                    .map((x) => (
                      <button key={x} onClick={() => open(x)}>
                        {t(x)}
                      </button>
                    ))}
                </div>
                <button
                  onClick={() => {
                    setRecents([]);
                    store("tv-recents", []);
                  }}
                >
                  {t("clear")}
                </button>
              </section>
            )}
            <h2>{t("back")}</h2>
            <div className="grid">
              {tools.map((id) => (
                <button className="tile" key={id} onClick={() => open(id)}>
                  <ToolIcon id={id} />
                  {t(id)}
                </button>
              ))}
            </div>
            <details>
              <summary>{t("privacy")}</summary>
              <p>{t("local")}</p>
              {native && (
                <button
                  onClick={() => {
                    void clearExportCache();
                    void clearCaptureCache();
                  }}
                >
                  {t("clearCache")}
                </button>
              )}
            </details>
          </>
        ) : (
          <>
            <div className="toolbar">
              <button
                onClick={() => {
                  setTool(null);
                  setImported(null);
                }}
              >
                ← {t("back")}
              </button>
              <button onClick={favorite}>
                {favs.includes(tool) ? "★" : "☆"}{" "}
                {t(favs.includes(tool) ? "unstar" : "star")}
              </button>
            </div>
            <h1>{t(tool)}</h1>
            <Tool
              key={tool + "-" + (imported?.lastModified || 0)}
              tool={tool}
              preset={preset}
              imported={imported}
              t={t}
            />
          </>
        )}
      </main>
      <footer>{t("copyright")}</footer>
    </>
  );
}
function FilePicker({
  t,
  accept,
  multiple = false,
  onFiles,
  onCapture = onFiles,
  camera = false,
}) {
  const [capturing, setCapturing] = useState(false),
    [captureError, setCaptureError] = useState(false);
  return (
    <div className="pick">
      <label className="file-pick">
        {t("files")}
        <input
          aria-label={t("files")}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => onFiles(Array.from(e.target.files ?? []))}
        />
      </label>
      {camera && native && (
        <>
          <button
            type="button"
            disabled={capturing}
            onClick={async () => {
              setCapturing(true);
              setCaptureError(false);
              try {
                onCapture([await capturePhoto()]);
              } catch {
                setCaptureError(true);
              } finally {
                setCapturing(false);
              }
            }}
          >
            {t(capturing ? "busy" : "camera")}
          </button>
          {captureError && <p role="status">{t("captureError")}</p>}
        </>
      )}
      {camera && !native && (
        <label className="file-pick">
          {t("camera")}
          <input
            aria-label={t("camera")}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => onCapture(Array.from(e.target.files ?? []))}
          />
        </label>
      )}
    </div>
  );
}
const allowedImages = "image/jpeg,image/png,image/webp";
function Tool({ tool, preset, t, imported }) {
  const [files, setFiles] = useState(imported ? [imported] : []),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false),
    [output, setOutput] = useState(null),
    [exporting, setExporting] = useState(false),
    [format, setFormat] = useState("jpeg"),
    [width, setWidth] = useState(preset.width || ""),
    [height, setHeight] = useState(preset.height || ""),
    [kb, setKb] = useState(preset.kb || ""),
    [fit, setFit] = useState("contain"),
    [crop, setCrop] = useState(""),
    [range, setRange] = useState(""),
    [rotation, setRotation] = useState("0"),
    [page, setPage] = useState("1"),
    [a, setA] = useState(""),
    [b, setB] = useState(""),
    [c, setC] = useState(""),
    [num, setNum] = useState(null),
    [min, setMin] = useState(""),
    [verified, setVerified] = useState(false),
    [ocrLang, setOcrLang] = useState("eng"),
    [ocrText, setOcrText] = useState(""),
    [role, setRole] = useState("photo"),
    [requiredFormat, setRequiredFormat] = useState("jpeg");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const fileTool = !["age", "emi", "gst", "land"].includes(tool);
  const choose = (f) => {
    setFiles(f);
    setOutput(null);
    setOcrText("");
    setStatus("");
  };
  const change = (setter) => (e) => {
    setter(e.target.value);
    setOutput(null);
    setOcrText("");
    setStatus("");
    setNum(null);
  };
  const number = (label, value, setter) => (
    <label>
      {t(label)}
      <input type="number" min="0" value={value} onChange={change(setter)} />
    </label>
  );
  async function run() {
    setBusy(true);
    setStatus("");
    setOutput(null);
    setNum(null);
    setOcrText("");
    try {
      let blob, name, size;
      const file = files[0];
      if (tool === "image") {
        let cropOpt;
        if (crop) {
          const parts = crop.split(",").map(Number);
          if (parts.length !== 4) throw Error("invalidInput");
          cropOpt = {
            x: parts[0],
            y: parts[1],
            width: parts[2],
            height: parts[3],
          };
        }
        const r = await prepareImage(file, {
          format,
          fit,
          width: width ? +width : undefined,
          height: height ? +height : undefined,
          crop: cropOpt,
          maxBytes: kb ? Math.floor(+kb * 1000) : undefined,
        });
        blob = r.blob;
        size = r.width + " × " + r.height;
        name = "toolvines-photo." + (format === "jpeg" ? "jpg" : format);
      } else if (tool === "merge") blob = await merge(files);
      else if (tool === "edit") blob = await edit(file, range, +rotation);
      else if (tool === "photoPdf") blob = await photoPdf(files);
      else if (tool === "pdfCompress") {
        if (!kb || +kb <= 0) throw Error("invalidInput");
        blob = await compressPdf(file, Math.floor(+kb * 1000));
      } else if (tool === "pdfImage") {
        blob = await pdfImage(file, +page);
        name = "toolvines-page.jpg";
      } else if (tool === "ocr") {
        const text = await recognize(file, ocrLang);
        if (!text.trim()) throw Error("error");
        setOcrText(text);
        blob = new Blob([text], { type: "text/plain" });
        name = "toolvines-text.txt";
      } else if (tool === "pack") {
        if (
          !verified ||
          !file ||
          !kb ||
          +kb <= 0 ||
          +min < 0 ||
          +min > +kb ||
          file.size > 20 * 1024 * 1024 ||
          Boolean(width) !== Boolean(height)
        )
          throw Error("invalidInput");
        let valid = file.size >= +min * 1000 && file.size <= +kb * 1000;
        if (requiredFormat === "pdf") {
          if (role !== "documents" || width || height)
            throw Error("invalidInput");
          const doc = await openReader(file);
          await doc.destroy();
        } else {
          const info = await inspectImage(file);
          valid =
            valid &&
            info.format === requiredFormat &&
            (!width || (info.width === +width && info.height === +height));
        }
        setStatus(valid ? "ready" : "noMatch");
        return;
      } else {
        if (tool === "age") setNum(age(a));
        else {
          if (!a || !b || (tool === "emi" && !c)) throw Error("invalidInput");
          setNum(calculate(tool, a, b, c || 0));
        }
        return;
      }
      if (alive.current)
        setOutput({ blob, name: name || "toolvines-document.pdf", size });
    } catch (e) {
      if (alive.current)
        setStatus(
          Object.hasOwn(strings.en, e.message)
            ? e.message
            : tool === "image"
              ? "noMatch"
              : "error",
        );
    } finally {
      if (alive.current) setBusy(false);
    }
  }
  if (tool === "reader") return <Reader t={t} imported={imported} />;
  return (
    <section className="panel">
      <fieldset disabled={busy || exporting}>
        {fileTool && (
          <>
            <FilePicker
              t={t}
              accept={
                ["image", "photoPdf", "ocr"].includes(tool)
                  ? allowedImages
                  : tool === "pack"
                    ? allowedImages + ",application/pdf"
                    : "application/pdf"
              }
              multiple={["merge", "photoPdf"].includes(tool)}
              camera={["photoPdf", "image", "ocr"].includes(tool)}
              onFiles={choose}
              onCapture={(newFiles) =>
                choose(
                  tool === "photoPdf"
                    ? [...files, ...newFiles].slice(0, 20)
                    : newFiles,
                )
              }
            />
            <p role="status">
              {t("fileCount")}: {files.length}
            </p>
          </>
        )}
        {tool === "image" && (
          <>
            <label>
              {t("format")}
              <select value={format} onChange={change(setFormat)}>
                <option>jpeg</option>
                <option>png</option>
                <option>webp</option>
              </select>
            </label>
            <div className="row">
              {number("width", width, setWidth)}
              {number("height", height, setHeight)}
            </div>
            {number("kb", kb, setKb)}
            <label>
              {t("fit")}
              <select value={fit} onChange={change(setFit)}>
                <option value="contain">{t("contain")}</option>
                <option value="cover">{t("cover")}</option>
              </select>
            </label>
            <label>
              {t("crop")}
              <input
                value={crop}
                onChange={change(setCrop)}
                placeholder="0,0,300,400"
              />
            </label>
          </>
        )}
        {tool === "photoPdf" && <p>{t("scan")}</p>}
        {tool === "ocr" && (
          <>
            <label>
              {t("ocrLang")}
              <select
                value={ocrLang}
                onChange={(e) => {
                  setOcrLang(e.target.value);
                  setOcrText("");
                  setOutput(null);
                }}
              >
                <option value="eng">English</option>
                <option value="hin">हिंदी</option>
              </select>
            </label>
            <p>{t("ocrReview")}</p>
          </>
        )}
        {["edit", "merge", "pdfCompress"].includes(tool) && (
          <p>{t("signatureWarning")}</p>
        )}
        {tool === "edit" && (
          <>
            <label>
              {t("pages")}
              <input value={range} onChange={change(setRange)} />
            </label>
            <label>
              {t("rotate")}
              <select value={rotation} onChange={change(setRotation)}>
                {[0, 90, 180, 270].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {tool === "pdfCompress" && (
          <>
            <p>{t("lossless")}</p>
            {number("max", kb, setKb)}
          </>
        )}
        {tool === "pdfImage" && number("page", page, setPage)}
        {tool === "pack" && (
          <>
            <p>{t("note")}</p>
            <label>
              {t("role")}
              <select value={role} onChange={change(setRole)}>
                {["photo", "signature", "documents"].map((x) => (
                  <option key={x} value={x}>
                    {t(x)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("expectedFormat")}
              <select
                value={requiredFormat}
                onChange={change(setRequiredFormat)}
              >
                {["jpeg", "png", "webp", "pdf"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            {requiredFormat !== "pdf" && (
              <>
                <p>{t("dimensions")}</p>
                <div className="row">
                  {number("width", width, setWidth)}
                  {number("height", height, setHeight)}
                </div>
              </>
            )}
            <div className="row">
              {number("min", min, setMin)}
              {number("max", kb, setKb)}
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={verified}
                onChange={(e) => {
                  setVerified(e.target.checked);
                  setStatus("");
                }}
              />
              {t("check")}
            </label>
            <p>{t("checkFile")}</p>
          </>
        )}
        {!fileTool &&
          (tool === "age" ? (
            <label>
              {t("birth")}
              <input type="date" value={a} onChange={change(setA)} />
            </label>
          ) : (
            <>
              {tool === "land" && <p>{t("rural")}</p>}
              {tool !== "land" && <p>{t("estimate")}</p>}
              {number("amount", a, setA)}
              {number("rate", b, setB)}
              {tool === "emi" && number("months", c, setC)}
            </>
          ))}
        <button
          className="primary wide"
          disabled={fileTool && !files.length}
          onClick={run}
        >
          {busy ? t("busy") : t(fileTool ? "run" : "calc")}
        </button>
      </fieldset>
      {status && (
        <p role="status" className="notice">
          {t(status)}
        </p>
      )}
      {num !== null && (
        <div role="status" className="result">
          {t("output")}:{" "}
          {num.toLocaleString(undefined, { maximumFractionDigits: 2 })}
        </div>
      )}
      {ocrText && (
        <textarea readOnly rows={8} aria-label={t("output")} value={ocrText} />
      )}{" "}
      {output && (
        <div className="result">
          <p>
            {t("done")}: {output.blob.size.toLocaleString()} bytes (
            {(output.blob.size / 1000).toFixed(2)} KB) {output.size}
          </p>
          <Preview blob={output.blob} />
          <button
            className="primary wide"
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              try {
                await exportFile(output.blob, output.name);
                setStatus("saved");
              } catch {
                setStatus("saveFailure");
              } finally {
                setExporting(false);
              }
            }}
          >
            {t("save")}
          </button>
          {native && (
            <button
              className="wide"
              disabled={exporting}
              onClick={async () => {
                setExporting(true);
                try {
                  await shareFile(output.blob, output.name, t("share"));
                  setStatus("sharedDone");
                } catch {
                  setStatus("error");
                } finally {
                  setExporting(false);
                }
              }}
            >
              {t("share")}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
function Preview({ blob }) {
  const [url, setUrl] = useState(""),
    [pages, setPages] = useState(0);
  const canvas = useRef(null);
  useEffect(() => {
    if (!blob.type.startsWith("image/")) return;
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  useEffect(() => {
    if (blob.type !== "application/pdf") return;
    let live = true;
    let doc;
    openReader(blob)
      .then(async (d) => {
        doc = d;
        if (!live) {
          await d.destroy();
          return;
        }
        setPages(d.numPages);
        if (canvas.current) await renderPage(d, 1, canvas.current, 0.6);
      })
      .catch(() => {});
    return () => {
      live = false;
      if (doc) void doc.destroy();
    };
  }, [blob]);
  return url ? (
    <img alt="" className="preview" src={url} />
  ) : blob.type === "application/pdf" ? (
    <div className="canvas">
      <span>{pages} PDF</span>
      <canvas className="preview" ref={canvas} />
    </div>
  ) : null;
}
function Reader({ t, imported }) {
  const [file, setFile] = useState(imported || null),
    [doc, setDoc] = useState(null),
    [page, setPage] = useState(1),
    [zoom, setZoom] = useState(1),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  const canvas = useRef(null);
  useEffect(() => {
    let live = true;
    let opened;
    setDoc(null);
    setPage(1);
    if (!file) return;
    setBusy(true);
    setStatus("");
    openReader(file)
      .then((d) => {
        opened = d;
        if (live) setDoc(d);
        else void d.destroy();
      })
      .catch(
        (e) =>
          live &&
          setStatus(Object.hasOwn(strings.en, e.message) ? e.message : "error"),
      )
      .finally(() => live && setBusy(false));
    return () => {
      live = false;
      if (opened) void opened.destroy();
    };
  }, [file]);
  useEffect(() => {
    if (!doc || !canvas.current) return;
    const destination = canvas.current;
    const detached = document.createElement("canvas");
    let live = true;
    setBusy(true);
    renderPage(doc, page, detached, zoom)
      .then(() => {
        if (live) {
          destination.width = detached.width;
          destination.height = detached.height;
          destination.getContext("2d").drawImage(detached, 0, 0);
        }
      })
      .catch(() => live && setStatus("error"))
      .finally(() => {
        detached.width = 0;
        detached.height = 0;
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [doc, page, zoom]);
  return (
    <section className="panel">
      <FilePicker
        t={t}
        accept="application/pdf"
        onFiles={(f) => setFile(f[0])}
      />
      {status && <p role="alert">{t(status)}</p>}
      {busy && <p role="status">{t("busy")}</p>}
      {doc && (
        <>
          <div className="toolbar">
            <button
              disabled={busy || page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              {t("prev")}
            </button>
            <span>
              {t("page")} {page}/{doc.numPages}
            </span>
            <button
              disabled={busy || page === doc.numPages}
              onClick={() => setPage((p) => p + 1)}
            >
              {t("next")}
            </button>
          </div>
          <label>
            {t("zoom")}
            <input
              type="range"
              min=".5"
              max="2.5"
              step=".25"
              value={zoom}
              disabled={busy}
              onChange={(e) => setZoom(+e.target.value)}
            />
          </label>
          <div className="canvas">
            <canvas ref={canvas} aria-label={t("page") + " " + page} />
          </div>
        </>
      )}
      {!file && <p>{t("select")}</p>}
    </section>
  );
}
createRoot(document.getElementById("root")).render(<App />);
