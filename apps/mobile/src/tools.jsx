import React, { useEffect, useRef, useState } from "react";
import { inspectImage } from "../../../lib/image-processing/browser.ts";
import { age, calculate } from "./core/intent";
import {
  Chips,
  FileLine,
  FileList,
  Icon,
  IconButton,
  NumberField,
  PDF_TYPE,
  PHOTO_TYPES,
  Picker,
  Progress,
  Result,
  RunButton,
  WORD_ACCEPT,
  isPdf,
  outName,
  useJob,
} from "./ui";
import { PdfPages, WordPages } from "./viewers";
import { PhotoPreview } from "./photo";

const pdf = () => import("./core/pdf");
const documents = () => import("./core/documents");
const count = (t, n) => n + " " + t(n === 1 ? "pageOne" : "pageMany");

export function Join({ t }) {
  const [files, setFiles] = useState([]);
  const job = useJob();
  const change = (next) => {
    setFiles(next.slice(0, 30));
    job.reset();
  };
  if (!files.length)
    return (
      <Picker
        t={t}
        label={t("choosePdfs")}
        accept={PDF_TYPE}
        multiple
        onFiles={change}
      />
    );
  return (
    <>
      <p className="muted">{t("joinHelp")}</p>
      <FileList t={t} files={files} onChange={change} />
      <Picker
        t={t}
        small
        label={t("addMore")}
        accept={PDF_TYPE}
        multiple
        onFiles={(more) => change([...files, ...more])}
      />
      <RunButton
        job={job}
        disabled={files.length < 2}
        onClick={() =>
          job.run(async () => ({
            blob: await (await pdf()).merge(files),
            name: outName(files[0].name, "pdf", "-joined"),
          }))
        }
      >
        {t("joinRun")}
      </RunButton>
      <Progress t={t} job={job} />
      {job.result && (
        <Result t={t} {...job.result} again={() => change([])}>
          <PdfPages t={t} file={job.result.blob} />
        </Result>
      )}
    </>
  );
}

export function PhotosToPdf({ t, carried }) {
  const [files, setFiles] = useState(carried ? [carried] : []);
  const job = useJob();
  const change = (next) => {
    setFiles(next.slice(0, 60));
    job.reset();
  };
  return (
    <>
      {files.length > 0 && (
        <>
          <p className="muted">{t("photosHelp")}</p>
          <FileList t={t} files={files} onChange={change} thumbs />
        </>
      )}
      <Picker
        t={t}
        small={files.length > 0}
        label={t(files.length ? "addMore" : "choosePhotos")}
        accept={PHOTO_TYPES}
        multiple
        camera
        onFiles={(more) => change([...files, ...more])}
      />
      {files.length > 0 && (
        <RunButton
          job={job}
          onClick={() =>
            job.run(async (progress) => ({
              blob: await (await pdf()).photoPdf(files, progress),
              name: outName(files[0].name, "pdf"),
            }))
          }
        >
          {t("convertPdf")}
        </RunButton>
      )}
      <Progress t={t} job={job} />
      {job.result && (
        <Result t={t} {...job.result} again={() => change([])}>
          <PdfPages t={t} file={job.result.blob} />
        </Result>
      )}
    </>
  );
}

function PageThumb({ doc, number, turn }) {
  const box = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const watcher = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setNear(true),
      { rootMargin: "300px 0px" },
    );
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);
  useEffect(() => {
    if (!near) return;
    let live = true;
    pdf()
      .then((m) => m.pageCanvas(doc, number, 260))
      .then((canvas) => {
        if (live) box.current.replaceChildren(canvas);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [near, doc, number]);
  return (
    <span
      className="page-thumb"
      ref={box}
      style={{ transform: `rotate(${turn}deg)` }}
    />
  );
}
export function Arrange({ t, carried }) {
  const [file, setFile] = useState(carried || null);
  const [doc, setDoc] = useState(null);
  const [pages, setPages] = useState([]);
  const [chosen, setChosen] = useState(-1);
  const job = useJob();
  const fail = useRef(job.fail);
  fail.current = job.fail;
  useEffect(() => {
    if (!file) return;
    let live = true;
    let opened;
    pdf()
      .then((m) => m.openReader(file))
      .then((d) => {
        opened = d;
        if (!live) return void d.destroy();
        setDoc(d);
        setPages(
          Array.from({ length: d.numPages }, (_, i) => ({
            page: i + 1,
            turn: 0,
          })),
        );
      })
      .catch(
        (e) =>
          live &&
          fail.current(e.message === "locked" ? "lockedTool" : e.message),
      );
    return () => {
      live = false;
      void opened?.destroy();
    };
  }, [file]);
  const choose = ([next]) => {
    setFile(next);
    setDoc(null);
    setPages([]);
    setChosen(-1);
    job.reset();
  };
  if (!file)
    return (
      <Picker t={t} label={t("choosePdf")} accept={PDF_TYPE} onFiles={choose} />
    );
  const change = (next, at = chosen) => {
    setPages(next);
    setChosen(at);
    job.reset();
  };
  const move = (by) => {
    const next = [...pages];
    next.splice(chosen + by, 0, ...next.splice(chosen, 1));
    change(next, chosen + by);
  };
  const turned = (p) => ({ ...p, turn: (p.turn + 90) % 360 });
  return (
    <>
      <FileLine t={t} file={file} onChange={() => choose([null])} />
      {!doc && !job.error && (
        <p role="status" className="busy">
          <span className="spinner" />
          {t("opening")}
        </p>
      )}
      {doc && (
        <>
          <p className="muted">{t("pagesHelp")}</p>
          <div className="page-grid">
            {pages.map((p, i) => (
              <button
                key={p.page}
                type="button"
                aria-pressed={chosen === i}
                aria-label={t("page") + " " + p.page}
                onClick={() => setChosen(chosen === i ? -1 : i)}
              >
                <PageThumb doc={doc} number={p.page} turn={p.turn} />
                <span>{p.page}</span>
              </button>
            ))}
          </div>
          <div className="page-tools">
            {chosen >= 0 ? (
              <>
                <IconButton
                  icon="back"
                  label={t("left")}
                  disabled={chosen === 0}
                  onClick={() => move(-1)}
                />
                <IconButton
                  icon="next"
                  label={t("right")}
                  disabled={chosen === pages.length - 1}
                  onClick={() => move(1)}
                />
                <button
                  type="button"
                  onClick={() =>
                    change(pages.map((p, i) => (i === chosen ? turned(p) : p)))
                  }
                >
                  <Icon id="turn" />
                  {t("turnRight")}
                </button>
                <button
                  type="button"
                  disabled={pages.length === 1}
                  onClick={() =>
                    change(
                      pages.filter((_, i) => i !== chosen),
                      -1,
                    )
                  }
                >
                  <Icon id="close" />
                  {t("remove")}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => change(pages.map(turned))}>
                <Icon id="turn" />
                {t("turnAll")}
              </button>
            )}
          </div>
          <RunButton
            job={job}
            onClick={() =>
              job.run(async () => ({
                blob: await (await pdf()).edit(file, pages),
                name: outName(file.name, "pdf", "-new"),
                detail: count(t, pages.length),
              }))
            }
          >
            {t("editRun")}
          </RunButton>
        </>
      )}
      <Progress t={t} job={job} />
      {job.result && (
        <Result t={t} {...job.result}>
          <PdfPages t={t} file={job.result.blob} />
        </Result>
      )}
    </>
  );
}

export function Compress({ t, carried, preset = {} }) {
  const [file, setFile] = useState(carried || null);
  const [mode, setMode] = useState(preset.kb ? "limit" : "recommended");
  const [kb, setKb] = useState(String(preset.kb || "200"));
  const job = useJob();
  const change = (set) => (value) => {
    set(value);
    job.reset();
  };
  const choose = ([next]) => change(setFile)(next);
  if (!file)
    return (
      <Picker t={t} label={t("choosePdf")} accept={PDF_TYPE} onFiles={choose} />
    );
  return (
    <>
      <FileLine t={t} file={file} onChange={() => choose([null])} />
      <Chips
        label={t("size")}
        value={mode}
        options={[
          ["recommended", t("recommended")],
          ["smallest", t("smallest")],
          ["limit", t("underKb")],
        ]}
        onChange={change(setMode)}
      />
      {mode === "limit" && (
        <NumberField
          label={t("maxKb")}
          value={kb}
          maxLength={5}
          onChange={change(setKb)}
        />
      )}
      <RunButton
        job={job}
        onClick={() =>
          job.run(async (progress) => {
            if (mode === "limit" && !+kb) throw Error("invalidInput");
            const out = await (
              await pdf()
            ).compressPdf(file, mode, Math.floor(+kb * 1000), progress);
            return {
              blob: out.blob,
              name: outName(file.name, "pdf", "-small"),
              note: [
                out.flattened && t("flattened"),
                out.over && t("overLimit"),
              ]
                .filter(Boolean)
                .join(" "),
            };
          })
        }
      >
        {t("compressRun")}
      </RunButton>
      <Progress t={t} job={job} />
      {job.result && (
        <Result t={t} {...job.result} before={file.size}>
          <PdfPages t={t} file={job.result.blob} />
        </Result>
      )}
    </>
  );
}

export function PageToPhoto({ t, carried }) {
  const [file, setFile] = useState(carried || null);
  const [page, setPage] = useState("1");
  const job = useJob();
  const choose = ([next]) => {
    setFile(next);
    job.reset();
  };
  if (!file)
    return (
      <Picker t={t} label={t("choosePdf")} accept={PDF_TYPE} onFiles={choose} />
    );
  return (
    <>
      <FileLine t={t} file={file} onChange={() => choose([null])} />
      <NumberField
        label={t("whichPage")}
        value={page}
        maxLength={4}
        onChange={(v) => {
          setPage(v);
          job.reset();
        }}
      />
      <RunButton
        job={job}
        onClick={() =>
          job.run(async () => ({
            blob: await (await pdf()).pdfImage(file, +page),
            name: outName(file.name, "jpg", "-page-" + +page),
          }))
        }
      >
        {t("pageRun")}
      </RunButton>
      <Progress t={t} job={job} />
      {job.result && (
        <Result t={t} {...job.result}>
          <PhotoPreview blob={job.result.blob} />
        </Result>
      )}
    </>
  );
}

export function WordToPdf({ t, carried }) {
  const [file, setFile] = useState(carried || null);
  const job = useJob();
  const start = (next) => {
    setFile(next);
    if (!next) return job.reset();
    void job.run(async (progress) => {
      const title = next.name.replace(/\.docx$/i, "");
      const out = await (await documents()).makePdf(next, title, progress);
      return {
        blob: out.blob,
        name: outName(next.name, "pdf"),
        detail: count(t, out.pages),
      };
    });
  };
  useCarried(carried, start);
  if (!file)
    return (
      <Picker
        t={t}
        label={t("chooseWord")}
        accept={WORD_ACCEPT}
        onFiles={([next]) => start(next)}
      />
    );
  return (
    <>
      <FileLine t={t} file={file} onChange={() => start(null)} />
      <Progress t={t} job={job} />
      {job.result && (
        <Result t={t} {...job.result}>
          <PdfPages t={t} file={job.result.blob} />
        </Result>
      )}
    </>
  );
}
/** A file handed over by another tool starts by itself. */
function useCarried(file, start) {
  const first = useRef(start);
  useEffect(() => {
    if (file) first.current(file);
  }, [file]);
}

export function PdfToWord({ t, carried }) {
  const [file, setFile] = useState(carried || null);
  const [password, setPassword] = useState("");
  const [lang, setLang] = useState("both");
  const job = useJob();
  const start = (next, options = {}) => {
    setFile(next);
    if (!next) {
      setPassword("");
      return job.reset();
    }
    void job.run(async (progress) => {
      const title = next.name.replace(/\.pdf$/i, "");
      const out = await (
        await documents()
      ).makeWord(next, title, options, progress);
      return {
        blob: out.blob,
        name: outName(next.name, "docx"),
        detail: count(t, out.pages),
        scanned: !options.lang && out.scannedPages > 0,
        note: options.lang ? t("checkText") : "",
      };
    });
  };
  useCarried(carried, start);
  if (!file)
    return (
      <Picker
        t={t}
        label={t("choosePdf")}
        accept={PDF_TYPE}
        onFiles={([next]) => start(next)}
      />
    );
  const locked = ["locked", "wrongPassword"].includes(job.error);
  const { scanned, ...result } = job.result ?? {};
  return (
    <>
      <FileLine t={t} file={file} onChange={() => start(null)} />
      <Progress t={t} job={job} />
      {locked && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            start(file, { password });
          }}
        >
          <label className="field">
            <span className="label">{t("password")}</span>
            <input
              type="password"
              autoComplete="off"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button className="primary wide" disabled={!password}>
            {t("unlock")}
          </button>
        </form>
      )}
      {scanned && (
        <div className="notice">
          <p>{t("scanned")}</p>
          <TextLanguage t={t} value={lang} onChange={setLang} />
          <button
            type="button"
            className="primary wide"
            onClick={() => start(file, { password, lang })}
          >
            {t("readScan")}
          </button>
        </div>
      )}
      {job.result && (
        <Result t={t} {...result}>
          <WordPages t={t} file={result.blob} />
        </Result>
      )}
    </>
  );
}
function TextLanguage({ t, value, onChange }) {
  return (
    <Chips
      label={t("textLanguage")}
      value={value}
      options={[
        ["both", t("mixed")],
        ["hin", "हिंदी"],
        ["eng", "English"],
      ]}
      onChange={onChange}
    />
  );
}

export function CopyText({ t, carried }) {
  const [file, setFile] = useState(carried || null);
  const [lang, setLang] = useState("both");
  const [copied, setCopied] = useState(false);
  const job = useJob();
  const choose = ([next]) => {
    setFile(next);
    job.reset();
  };
  if (!file)
    return (
      <Picker
        t={t}
        label={t("chooseOcr")}
        accept={PHOTO_TYPES + "," + PDF_TYPE}
        camera
        onFiles={choose}
      />
    );
  return (
    <>
      <FileLine t={t} file={file} onChange={() => choose([null])} />
      {!isPdf(file) && <PhotoPreview blob={file} />}
      <TextLanguage
        t={t}
        value={lang}
        onChange={(v) => {
          setLang(v);
          job.reset();
        }}
      />
      <RunButton
        job={job}
        onClick={() =>
          job.run(async (progress) => {
            setCopied(false);
            const text = await (
              await documents()
            ).readText(file, lang, progress);
            if (!text) throw Error("noText");
            return {
              text,
              blob: new Blob([text], { type: "text/plain" }),
              name: outName(file.name, "txt"),
            };
          })
        }
      >
        {t("ocrRun")}
      </RunButton>
      <Progress t={t} job={job} />
      {job.result && (
        <Result
          t={t}
          blob={job.result.blob}
          name={job.result.name}
          note={t("checkText")}
        >
          <textarea
            readOnly
            rows={10}
            aria-label={t("result")}
            value={job.result.text}
          />
          <button
            type="button"
            className="wide"
            onClick={() =>
              navigator.clipboard
                .writeText(job.result.text)
                .then(() => setCopied(true))
                .catch(() => {})
            }
          >
            {t(copied ? "copied" : "copy")}
          </button>
        </Result>
      )}
    </>
  );
}

export function FormCheck({ t, open }) {
  const [file, setFile] = useState(null);
  const [type, setType] = useState("jpeg");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const job = useJob();
  const change = (set) => (value) => {
    set(value);
    job.reset();
  };
  const check = () =>
    job.run(async () => {
      if (!+max || +min > +max || !width !== !height)
        throw Error("invalidInput");
      const wrong = [];
      let info = { format: "" };
      if (isPdf(file)) {
        const doc = await (await pdf()).openReader(file, { pages: 2000 });
        await doc.destroy();
        info.format = "pdf";
      } else info = await inspectImage(file).catch(() => info);
      if (info.format !== type) wrong.push("packType");
      if (file.size < +min * 1000) wrong.push("packSmall");
      if (file.size > +max * 1000) wrong.push("packLarge");
      if (
        type !== "pdf" &&
        width &&
        info.width &&
        (info.width !== +width || info.height !== +height)
      )
        wrong.push("packPixels");
      return { wrong };
    });
  if (!file)
    return (
      <>
        <p className="muted">{t("packHelp")}</p>
        <Picker
          t={t}
          label={t("chooseAny")}
          accept={PHOTO_TYPES + "," + PDF_TYPE}
          onFiles={([next]) => {
            setFile(next);
            setType(isPdf(next) ? "pdf" : "jpeg");
          }}
        />
      </>
    );
  const wrong = job.result?.wrong;
  return (
    <>
      <FileLine t={t} file={file} onChange={() => change(setFile)(null)} />
      <Chips
        label={t("wantType")}
        value={type}
        options={[
          ["jpeg", "JPG"],
          ["png", "PNG"],
          ["pdf", "PDF"],
        ]}
        onChange={change(setType)}
      />
      <div className="row">
        <NumberField
          label={t("minKb")}
          value={min}
          maxLength={6}
          onChange={change(setMin)}
        />
        <NumberField
          label={t("maxKb")}
          value={max}
          maxLength={6}
          onChange={change(setMax)}
        />
      </div>
      {type !== "pdf" && (
        <div className="row">
          <NumberField
            label={t("width")}
            value={width}
            maxLength={4}
            onChange={change(setWidth)}
          />
          <NumberField
            label={t("height")}
            value={height}
            maxLength={4}
            onChange={change(setHeight)}
          />
        </div>
      )}
      <RunButton job={job} disabled={!max} onClick={check}>
        {t("packRun")}
      </RunButton>
      <Progress t={t} job={job} />
      {wrong && (
        <section className={wrong.length ? "problem" : "result"} role="status">
          {wrong.length ? (
            <>
              <ul>
                {wrong.map((key) => (
                  <li key={key}>{t(key)}</li>
                ))}
              </ul>
              {!isPdf(file) && type !== "pdf" && (
                <button
                  type="button"
                  className="primary wide"
                  onClick={() =>
                    open("image", {
                      file,
                      kb: max,
                      width,
                      height,
                      format: type,
                    })
                  }
                >
                  {t("packFix")}
                </button>
              )}
              {isPdf(file) && wrong.includes("packLarge") && (
                <button
                  type="button"
                  className="primary wide"
                  onClick={() => open("pdfCompress", { file, kb: max })}
                >
                  {t("pdfCompress")}
                </button>
              )}
            </>
          ) : (
            t("packOk")
          )}
        </section>
      )}
    </>
  );
}

const money = (n) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
function Answer({ rows }) {
  return (
    <dl className="answer" role="status">
      {rows.map(([label, value], i) => (
        <div key={label} className={i ? "" : "main"}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
/** Answers appear while typing; a half-typed number is not an error. */
function attempt(work) {
  try {
    return work();
  } catch {
    return null;
  }
}
export function Age({ t }) {
  const [date, setDate] = useState("");
  const rows = attempt(() => {
    const years = age(date);
    const [y, m, d] = date.split("-").map(Number);
    const now = new Date();
    let months = now.getMonth() + 1 - m - (now.getDate() < d ? 1 : 0);
    months = (months + 12) % 12;
    // Days since the last monthly birthday, which may fall in a shorter month.
    const start = new Date(y + years, m - 1 + months, 1);
    const last = new Date(
      start.getFullYear(),
      start.getMonth() + 1,
      0,
    ).getDate();
    start.setDate(Math.min(d, last));
    const days = Math.max(
      0,
      Math.round(
        (new Date(now.getFullYear(), now.getMonth(), now.getDate()) - start) /
          86_400_000,
      ),
    );
    return [
      [
        t("age"),
        `${years} ${t("years")}, ${months} ${t("months")}, ${days} ${t("days")}`,
      ],
    ];
  });
  return (
    <>
      <label className="field">
        <span className="label">{t("birth")}</span>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      {rows && <Answer rows={rows} />}
    </>
  );
}
export function Emi({ t }) {
  const [loan, setLoan] = useState("500000");
  const [rate, setRate] = useState("10");
  const [term, setTerm] = useState("60");
  const rows = attempt(() => {
    const each = calculate("emi", loan, rate, term);
    if (!+loan) return null;
    return [
      [t("emiEach"), "₹" + money(each)],
      [t("emiInterest"), "₹" + money(each * +term - +loan)],
      [t("emiTotal"), "₹" + money(each * +term)],
    ];
  });
  return (
    <>
      <NumberField label={t("loan")} value={loan} onChange={setLoan} />
      <div className="row">
        <NumberField label={t("interest")} value={rate} onChange={setRate} />
        <NumberField label={t("term")} value={term} onChange={setTerm} />
      </div>
      {rows && <Answer rows={rows} />}
    </>
  );
}
export function Gst({ t }) {
  const [price, setPrice] = useState("1000");
  const [rate, setRate] = useState("18");
  const [mode, setMode] = useState("add");
  const rows = attempt(() => {
    if (!+price) return null;
    const add = mode === "add";
    const before = add ? +price : +price / (1 + +rate / 100);
    const total = calculate("gst", before, rate);
    return [
      add
        ? [t("gstTotal"), "₹" + money(total)]
        : [t("gstBefore"), "₹" + money(before)],
      [t("gstPart"), "₹" + money(total - before)],
      add
        ? [t("gstBefore"), "₹" + money(before)]
        : [t("gstTotal"), "₹" + money(total)],
    ];
  });
  return (
    <>
      <NumberField label={t("price")} value={price} onChange={setPrice} />
      <Chips
        label={t("gstRate")}
        value={rate}
        options={["5", "12", "18", "28", "40"].map((r) => [r, r + "%"])}
        onChange={setRate}
      />
      <NumberField label={t("gstRate")} value={rate} onChange={setRate} />
      <Chips
        label={t("gst")}
        value={mode}
        options={[
          ["add", t("gstAdd")],
          ["take", t("gstTake")],
        ]}
        onChange={setMode}
      />
      {rows && <Answer rows={rows} />}
    </>
  );
}
const SQUARE_METRES = {
  sqft: 0.09290304,
  sqm: 1,
  acre: 4046.8564224,
  hectare: 10000,
};
export function Land({ t }) {
  const [size, setSize] = useState("1");
  const [unit, setUnit] = useState("acre");
  const [factor, setFactor] = useState("");
  const rows = attempt(() => {
    const metres = calculate(
      "land",
      size,
      unit === "local" ? factor : SQUARE_METRES[unit],
    );
    return Object.entries(SQUARE_METRES)
      .filter(([id]) => id !== unit)
      .map(([id, each]) => [
        t(id),
        (metres / each).toLocaleString("en-IN", {
          maximumFractionDigits: 4,
        }),
      ]);
  });
  return (
    <>
      <NumberField label={t("landSize")} value={size} onChange={setSize} />
      <Chips
        label={t("landUnit")}
        value={unit}
        options={[...Object.keys(SQUARE_METRES), "local"].map((id) => [
          id,
          t(id === "local" ? "landLocal" : id),
        ])}
        onChange={setUnit}
      />
      {unit === "local" && (
        <>
          <p className="muted">{t("landHelp")}</p>
          <NumberField
            label={t("landFactor")}
            value={factor}
            onChange={setFactor}
          />
        </>
      )}
      {rows && <Answer rows={rows} />}
    </>
  );
}
