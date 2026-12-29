import React, { useEffect, useRef, useState } from "react";
import { capturePhoto } from "./platform/capture";
import { exportFile, native, shareFile } from "./platform/export";
import { strings } from "./strings";

export const PHOTO_TYPES = "image/jpeg,image/png,image/webp";
export const PDF_TYPE = "application/pdf";
export const WORD_TYPE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const WORD_ACCEPT = WORD_TYPE + ",.docx";
export const isWord = (file) =>
  file.type === WORD_TYPE || /\.docx$/i.test(file.name || "");
export const isPdf = (file) =>
  file.type === PDF_TYPE || /\.pdf$/i.test(file.name || "");

export function fileSize(bytes) {
  if (bytes < 1000) return bytes + " B";
  if (bytes < 1_000_000)
    return (bytes / 1000).toFixed(bytes < 10_000 ? 1 : 0) + " KB";
  return (bytes / 1_000_000).toFixed(1) + " MB";
}
/** A clear file name that is safe to hand to Android. */
export function outName(source, extension, extra = "") {
  const base = String(source || "")
    .replace(/\.[a-z0-9]{1,5}$/i, "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N} ()_-]+/gu, "-")
    .replace(/^[^\p{L}\p{N}]+|[\s-]+$/gu, "")
    .slice(0, 60);
  return (base || "toolvines") + extra + "." + extension;
}

const PATHS = {
  image: "M4 4h16v16H4z M4 15l5-5 4 4 3-3 4 4 M16 8h.1",
  photoPdf: "M5 3h10l4 4v14H5z M15 3v5h4 M8 17l3-4 2 2 2-2 2 4z",
  reader:
    "M3 5h7a2 2 0 0 1 2 2v14a4 4 0 0 0-4-3H3z M21 5h-7a2 2 0 0 0-2 2v14a4 4 0 0 1 4-3h5z",
  pdfWord: "M5 3h10l4 4v14H5z M15 3v5h4 M8 12l1.6 5 2.4-4 2.4 4 1.6-5",
  wordPdf: "M4 4h9v7H4z M11 13h9v7h-9z M6 14v3h2 M18 10V7h-2",
  merge: "M3 4h7v12H3z M14 8h7v12h-7z M10 13h4 M12 11v4",
  edit: "M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M16.5 13v7 M13 16.5h7",
  pdfCompress: "M3 3h18v18H3z M6 6l4 4 M6 10h4V6 M18 18l-4-4 M18 14h-4v4",
  pdfImage: "M5 3h10l4 4v14H5z M15 3v5h4 M8 17l4-5 5 5 M15 11h.1",
  pack: "M5 4h14v17H5z M9 4V2h6v2 M8 13l3 3 5-6",
  ocr: "M4 8V4h4 M20 8V4h-4 M4 16v4h4 M20 16v4h-4 M8 8h8 M12 8v8",
  age: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z M12 7v5l3 2",
  emi: "M7 5h10 M7 9h10 M8 5c9 0 9 8 0 8h-1l10 7",
  gst: "M5 19L19 5 M6 5a3 3 0 1 0 0 6a3 3 0 0 0 0-6z M18 13a3 3 0 1 0 0 6a3 3 0 0 0 0-6z",
  land: "M3 6l12-3 6 5-4 13-14-4z M4 12l14 4 M12 4l-3 15",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  up: "M5 15l7-7 7 7",
  down: "M5 9l7 7 7-7",
  close: "M6 6l12 12 M18 6L6 18",
  plus: "M12 5v14 M5 12h14",
  minus: "M5 12h14",
  find: "M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14z M16 16l5 5",
  turn: "M20 11a8 8 0 1 0-2.3 6 M20 5v6h-6",
  camera:
    "M4 7h4l2-2h4l2 2h4v12H4z M12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z",
  file: "M6 3h8l4 4v14H6z M14 3v5h4",
};
export function Icon({ id }) {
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
      <path d={PATHS[id]} />
    </svg>
  );
}
export function IconButton({ icon, label, ...rest }) {
  return (
    <button type="button" className="icon" aria-label={label} {...rest}>
      <Icon id={icon} />
    </button>
  );
}

export function Picker({
  t,
  label,
  accept,
  multiple = false,
  camera = false,
  small = false,
  onFiles,
}) {
  const [capturing, setCapturing] = useState(false);
  const [failed, setFailed] = useState(false);
  const take = (event) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ""; // The same file can be chosen again.
    if (files.length) onFiles(files);
  };
  return (
    <div className={small ? "pick small" : "pick"}>
      <label className="file-pick">
        <Icon id={small ? "plus" : "file"} />
        {label}
        <input
          aria-label={label}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={take}
        />
      </label>
      {camera && native && (
        <button
          type="button"
          className="camera"
          disabled={capturing}
          onClick={async () => {
            setCapturing(true);
            setFailed(false);
            try {
              onFiles([await capturePhoto()]);
            } catch {
              setFailed(true);
            } finally {
              setCapturing(false);
            }
          }}
        >
          <Icon id="camera" />
          {t(capturing ? "working" : "camera")}
        </button>
      )}
      {failed && <p role="status">{t("captureError")}</p>}
    </div>
  );
}

export function Chips({ label, value, options, onChange, children }) {
  return (
    <div className="field" role="group" aria-label={label}>
      <span className="label">{label}</span>
      <div className="chips">
        {options.map(([id, text]) => (
          <button
            key={String(id)}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
          >
            {text}
          </button>
        ))}
        {children}
      </div>
    </div>
  );
}
export function NumberField({ label, value, onChange, ...rest }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) =>
          onChange(
            e.target.value
              .replace(/[०-९]/g, (c) => c.charCodeAt(0) - 0x966)
              .replace(/[^\d.]/g, ""),
          )
        }
        {...rest}
      />
    </label>
  );
}

export function FileLine({ t, file, onChange }) {
  return (
    <div className="file-line">
      <Icon id="file" />
      <span className="name">{file.name}</span>
      <span className="muted">{fileSize(file.size)}</span>
      <button type="button" onClick={onChange}>
        {t("change")}
      </button>
    </div>
  );
}
/** Files in the order they will be used. */
export function FileList({ t, files, onChange, thumbs = false }) {
  const move = (from, to) => {
    const next = [...files];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  return (
    <ol className="files">
      {files.map((file, i) => (
        <li key={i + file.name + file.lastModified + file.size}>
          {thumbs ? (
            <Thumb blob={file} />
          ) : (
            <span className="num">{i + 1}</span>
          )}
          <span className="name">
            {file.name}
            <span className="muted"> {fileSize(file.size)}</span>
          </span>
          <IconButton
            icon="up"
            label={t("up")}
            disabled={i === 0}
            onClick={() => move(i, i - 1)}
          />
          <IconButton
            icon="down"
            label={t("down")}
            disabled={i === files.length - 1}
            onClick={() => move(i, i + 1)}
          />
          <IconButton
            icon="close"
            label={t("remove")}
            onClick={() => onChange(files.filter((_, n) => n !== i))}
          />
        </li>
      ))}
    </ol>
  );
}
export function useUrl(blob) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!blob) return;
    const made = URL.createObjectURL(blob);
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [blob]);
  return url;
}
function Thumb({ blob }) {
  const url = useUrl(blob);
  return url ? <img className="thumb" alt="" src={url} /> : null;
}

/** Runs one job at a time and drops the answer of a job that is no longer wanted. */
export function useJob() {
  const [job, setJob] = useState({});
  const turn = useRef(0);
  useEffect(
    () => () => {
      turn.current++;
    },
    [],
  );
  return {
    ...job,
    reset() {
      turn.current++;
      setJob({});
    },
    fail: (error) => setJob({ error }),
    async run(work) {
      const mine = ++turn.current;
      const current = () => turn.current === mine;
      setJob({ busy: true });
      try {
        const result = await work((progress) => {
          if (current()) setJob({ busy: true, progress });
        });
        if (current()) setJob({ result });
      } catch (e) {
        if (!Object.hasOwn(strings.en, e?.message)) console.error(e);
        if (current())
          setJob({
            error: Object.hasOwn(strings.en, e?.message) ? e.message : "error",
          });
      }
    },
  };
}
export function Progress({ t, job }) {
  if (job.error)
    return (
      <p role="alert" className="problem">
        {t(job.error)}
      </p>
    );
  if (!job.busy) return null;
  const p = job.progress;
  return (
    <p role="status" className="busy">
      <span className="spinner" />
      {p
        ? t(p.key) + " " + p.page + " " + t("of") + " " + p.total
        : t("working")}
    </p>
  );
}
export function RunButton({ job, children, ...rest }) {
  return (
    <button
      type="button"
      className="primary wide"
      disabled={job.busy || rest.disabled}
      onClick={rest.onClick}
    >
      {children}
    </button>
  );
}

/** The finished file: what it is, and the two things people do with it. */
export function Result({
  t,
  blob,
  name,
  before,
  detail,
  note,
  again,
  children,
}) {
  const [state, setState] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    box.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [blob]);
  const act = async (work, done, failed) => {
    setBusy(true);
    setState("");
    try {
      await work();
      setState(done);
    } catch {
      setState(failed);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="result" ref={box} aria-label={t("ready")}>
      <p className="ready">
        <strong>{t("ready")}</strong>
        <span>
          {fileSize(blob.size)}
          {before ? ` (${t("was")} ${fileSize(before)})` : ""}
          {detail ? " · " + detail : ""}
        </span>
      </p>
      {note && <p>{note}</p>}
      <div className="actions">
        <button
          type="button"
          className="primary"
          disabled={busy}
          onClick={() =>
            act(() => exportFile(blob, name), "saved", "saveFailure")
          }
        >
          {t("save")}
        </button>
        {native && (
          <button
            type="button"
            disabled={busy}
            onClick={() => act(() => shareFile(blob, name, name), "", "error")}
          >
            {t("share")}
          </button>
        )}
        {again && (
          <button type="button" onClick={again}>
            {t("newFile")}
          </button>
        )}
      </div>
      {state && <p role="status">{t(state)}</p>}
      {children}
    </section>
  );
}
