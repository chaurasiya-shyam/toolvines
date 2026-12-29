import React, { useEffect, useRef, useState } from "react";
import { Icon, IconButton, Picker, WORD_ACCEPT, isWord } from "./ui";

const pdf = () => import("./core/pdf");

function useWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const watcher = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, [ref]);
  return width;
}
/** Two fingers zoom the pages only, not the whole app. */
function usePinch(ref, setZoom) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start = 0;
    let ratio = 1;
    const apart = (e) =>
      Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      );
    const inner = () => el.firstElementChild;
    const down = (e) => {
      if (e.touches.length !== 2) return;
      start = apart(e);
      ratio = 1;
      const box = inner()?.getBoundingClientRect();
      if (box)
        inner().style.transformOrigin =
          (e.touches[0].clientX + e.touches[1].clientX) / 2 -
          box.left +
          "px " +
          ((e.touches[0].clientY + e.touches[1].clientY) / 2 - box.top) +
          "px";
    };
    const move = (e) => {
      if (!start || e.touches.length !== 2) return;
      e.preventDefault();
      ratio = Math.min(4, Math.max(0.3, apart(e) / start));
      if (inner()) inner().style.transform = "scale(" + ratio + ")";
    };
    const up = (e) => {
      if (!start || e.touches.length > 1) return;
      start = 0;
      if (inner()) inner().style.transform = "";
      if (Math.abs(ratio - 1) > 0.04) setZoom((z) => clampZoom(z * ratio));
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", up);
    el.addEventListener("touchcancel", up);
    return () => {
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", up);
      el.removeEventListener("touchcancel", up);
    };
  }, [ref, setZoom]);
}
const clampZoom = (z) => Math.min(5, Math.max(0.5, z));

function PdfPage({ doc, number, size, scale, turn, query }) {
  const box = useRef(null);
  const canvas = useRef(null);
  const text = useRef(null);
  const [near, setNear] = useState(number === 1);
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    const watcher = new IntersectionObserver(
      ([entry]) => setNear(entry.isIntersecting),
      { rootMargin: "700px 0px" },
    );
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);
  useEffect(() => {
    const target = canvas.current;
    if (!near) {
      // Pages far away give their memory back.
      target.width = target.height = 0;
      return;
    }
    let job;
    let stopped = false;
    pdf()
      .then(async (m) => {
        if (stopped) return;
        job = m.drawPage(doc, number, scale, turn);
        const { picture, layer } = await job.done;
        if (stopped) return;
        target.width = picture.width;
        target.height = picture.height;
        target.getContext("2d").drawImage(picture, 0, 0);
        picture.width = picture.height = 0;
        text.current.style.setProperty("--total-scale-factor", String(scale));
        await layer(text.current);
        if (!stopped) setDrawn((n) => n + 1);
      })
      .catch(() => {});
    return () => {
      stopped = true;
      job?.cancel();
    };
  }, [near, doc, number, scale, turn]);
  useEffect(() => {
    const needle = query.trim().toLowerCase();
    text.current.querySelectorAll("span").forEach((span) => {
      span.classList.toggle(
        "hit",
        needle.length > 1 && span.textContent.toLowerCase().includes(needle),
      );
    });
  }, [query, drawn]);
  const flipped = (size.rotate + turn) % 180 !== 0;
  return (
    <div
      ref={box}
      className="sheet"
      data-page={number}
      style={{
        width: (flipped ? size.height : size.width) * scale,
        height: (flipped ? size.width : size.height) * scale,
      }}
    >
      <canvas ref={canvas} role="img" aria-label={"Page " + number} />
      <div ref={text} className="text-layer" />
    </div>
  );
}

export function PdfPages({ t, file }) {
  const scroller = useRef(null);
  const room = useWidth(scroller);
  const [view, setView] = useState({});
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const [current, setCurrent] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0);
  const [finding, setFinding] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState(null);
  usePinch(scroller, setZoom);
  useEffect(() => {
    let live = true;
    let opened;
    setView({});
    setCurrent(1);
    setHits(null);
    pdf()
      .then(async (m) => {
        const doc = await m.openReader(file, { password, pages: 2000 });
        opened = doc;
        if (!live) return doc.destroy();
        const first = await m.pageSize(doc, 1);
        const sizes = Array(doc.numPages).fill(first);
        setView({ doc, sizes });
        const real = [...sizes];
        for (let n = 2; n <= doc.numPages && live; n++)
          real[n - 1] = await m.pageSize(doc, n);
        if (live) setView({ doc, sizes: real });
      })
      .catch((e) => {
        if (live) setView({ error: e.message });
      });
    return () => {
      live = false;
      void opened?.destroy();
    };
  }, [file, password]);
  const { doc, sizes = [], error } = view;
  const first = sizes[0];
  const wide = first
    ? (first.rotate + turn) % 180
      ? first.height
      : first.width
    : 1;
  const scale = first && room ? (Math.min(room, 900) / wide) * zoom : 0;
  const goTo = (n) => {
    const target = scroller.current?.querySelector(`[data-page="${n}"]`);
    if (target) scroller.current.scrollTop = target.offsetTop - 8;
  };
  const onScroll = () => {
    const el = scroller.current;
    const line = el.scrollTop + el.clientHeight * 0.35;
    let page = 1;
    for (const node of el.querySelectorAll("[data-page]")) {
      if (node.offsetTop > line) break;
      page = +node.dataset.page;
    }
    setCurrent(page);
  };
  const search = async (e) => {
    e.preventDefault();
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) return;
    document.activeElement?.blur();
    if (hits?.length) {
      goTo(hits.find((n) => n > current) ?? hits[0]);
      return;
    }
    const found = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const content = await (await doc.getPage(n)).getTextContent();
      const all = content.items
        .map((i) => (i.str ?? "") + (i.hasEOL ? " " : ""))
        .join("");
      if (all.toLowerCase().includes(needle)) found.push(n);
    }
    setHits(found);
    if (found.length) goTo(found.find((n) => n >= current) ?? found[0]);
  };
  return (
    <div className="viewer">
      {error === "locked" || error === "wrongPassword" ? (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            setPassword(typed);
          }}
        >
          <p role="alert">{t(error)}</p>
          <label className="field">
            <span className="label">{t("password")}</span>
            <input
              type="password"
              autoComplete="off"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
            />
          </label>
          <button className="primary wide" disabled={!typed}>
            {t("unlock")}
          </button>
        </form>
      ) : (
        error && (
          <p role="alert" className="problem">
            {t(error)}
          </p>
        )
      )}
      {!error && (
        <>
          <div className="viewer-bar" role="toolbar">
            <span className="count" role="status">
              {doc ? `${current} / ${doc.numPages}` : t("opening")}
            </span>
            <IconButton
              icon="minus"
              label={t("zoomOut")}
              disabled={!doc || zoom <= 0.5}
              onClick={() => setZoom((z) => clampZoom(z / 1.3))}
            />
            <IconButton
              icon="plus"
              label={t("zoomIn")}
              disabled={!doc || zoom >= 5}
              onClick={() => setZoom((z) => clampZoom(z * 1.3))}
            />
            <IconButton
              icon="turn"
              label={t("turn")}
              disabled={!doc}
              onClick={() => setTurn((v) => (v + 90) % 360)}
            />
            <IconButton
              icon="find"
              label={t("find")}
              disabled={!doc}
              aria-expanded={finding}
              onClick={() => {
                setFinding((v) => !v);
                setQuery("");
                setHits(null);
              }}
            />
          </div>
          {finding && (
            <form className="finder" onSubmit={search}>
              <input
                autoFocus
                type="search"
                enterKeyHint="search"
                value={query}
                placeholder={t("findWord")}
                aria-label={t("findWord")}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHits(null);
                }}
              />
              <button className="primary">{t("find")}</button>
              {hits && (
                <p role="status">
                  {hits.length
                    ? t("foundOn") + " " + hits.slice(0, 12).join(", ")
                    : t("notFound")}
                </p>
              )}
            </form>
          )}
        </>
      )}
      <div
        className="pages"
        ref={scroller}
        onScroll={onScroll}
        hidden={!!error}
        tabIndex={0}
      >
        <div>
          {scale > 0 &&
            sizes.map((size, i) => (
              <PdfPage
                key={i}
                doc={doc}
                number={i + 1}
                size={size}
                scale={scale}
                turn={turn}
                query={query}
              />
            ))}
        </div>
      </div>
    </div>
  );
}

export function WordPages({ t, file }) {
  const scroller = useRef(null);
  const paper = useRef(null);
  const room = useWidth(scroller);
  const [view, setView] = useState({});
  const [zoom, setZoom] = useState(1);
  usePinch(scroller, setZoom);
  useEffect(() => {
    const target = paper.current;
    let live = true;
    setView({});
    // Pages are measured at their real size, away from the zoom.
    const stage = document.createElement("div");
    stage.className = "stage";
    stage.setAttribute("aria-hidden", "true");
    document.body.append(stage);
    import("./core/documents")
      .then((m) => m.showWord(file, stage))
      .then(({ host, pages }) => {
        if (!live) return;
        const width = Math.max(...pages.map((p) => p.offsetWidth));
        target.replaceChildren(host);
        setView({ count: pages.length, width });
      })
      .catch((e) => live && setView({ error: e.message }))
      .finally(() => stage.remove());
    return () => {
      live = false;
      target.replaceChildren();
      stage.remove();
    };
  }, [file]);
  const { count, width, error } = view;
  return (
    <div className="viewer">
      {error && (
        <p role="alert" className="problem">
          {t(error)}
        </p>
      )}
      {!error && (
        <div className="viewer-bar" role="toolbar">
          <span className="count" role="status">
            {count
              ? count + " " + t(count === 1 ? "pageOne" : "pageMany")
              : t("opening")}
          </span>
          <IconButton
            icon="minus"
            label={t("zoomOut")}
            disabled={!count || zoom <= 0.5}
            onClick={() => setZoom((z) => clampZoom(z / 1.3))}
          />
          <IconButton
            icon="plus"
            label={t("zoomIn")}
            disabled={!count || zoom >= 5}
            onClick={() => setZoom((z) => clampZoom(z * 1.3))}
          />
        </div>
      )}
      <div className="pages" ref={scroller} hidden={!!error} tabIndex={0}>
        <div>
          <div
            ref={paper}
            style={{
              zoom: width && room ? (Math.min(room, 900) / width) * zoom : 1,
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function Reader({ t, carried, open }) {
  const [file, setFile] = useState(carried || null);
  if (!file)
    return (
      <Picker
        t={t}
        label={t("chooseReader")}
        accept={"application/pdf," + WORD_ACCEPT}
        onFiles={([f]) => setFile(f)}
      />
    );
  const word = isWord(file);
  const next = word ? ["wordPdf"] : ["pdfCompress", "pdfWord", "edit"];
  return (
    <div className="reading">
      {word ? <WordPages t={t} file={file} /> : <PdfPages t={t} file={file} />}
      <nav className="next-steps">
        {next.map((id) => (
          <button key={id} type="button" onClick={() => open(id, { file })}>
            <Icon id={id} />
            {t(id)}
          </button>
        ))}
      </nav>
    </div>
  );
}
