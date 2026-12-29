import React, { useRef, useState } from "react";
import {
  fitWithinOutputLimit,
  prepareImage,
} from "../../../lib/image-processing/browser.ts";
import {
  Chips,
  FileLine,
  NumberField,
  PHOTO_TYPES,
  Picker,
  Progress,
  Result,
  RunButton,
  outName,
  useJob,
  useUrl,
} from "./ui";

const SHAPES = { passport: 35 / 45, square: 1, sign: 3 };
const EXTENSION = { jpeg: "jpg", png: "png", webp: "webp" };

/** The biggest box of this shape, in the middle. Values are parts of the photo, 0 to 1. */
function boxFor(ratio, photo) {
  const across = photo.width / photo.height;
  if (!ratio) return { x: 0.05, y: 0.05, w: 0.9, h: 0.9 };
  const w = ratio > across ? 1 : ratio / across;
  const h = ratio > across ? across / ratio : 1;
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

function CropBox({ box, ratio, photo, onChange, label }) {
  const frame = useRef(null);
  const drag = useRef(null);
  const down = (kind) => (e) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { kind, x: e.clientX, y: e.clientY, box };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const size = frame.current.getBoundingClientRect();
    onChange(
      moveBox(
        d.box,
        d.kind,
        (e.clientX - d.x) / size.width,
        (e.clientY - d.y) / size.height,
        ratio && (ratio * photo.height) / photo.width,
      ),
    );
  };
  const up = () => {
    drag.current = null;
  };
  const keys = (e) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    const by = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[e.key];
    if (!by) return;
    e.preventDefault();
    onChange(moveBox(box, "all", ...by));
  };
  const handlers = {
    onPointerMove: move,
    onPointerUp: up,
    onPointerCancel: up,
  };
  return (
    <div className="crop" ref={frame}>
      <div
        className="crop-box"
        role="group"
        aria-label={label}
        tabIndex={0}
        onKeyDown={keys}
        style={{
          left: box.x * 100 + "%",
          top: box.y * 100 + "%",
          width: box.w * 100 + "%",
          height: box.h * 100 + "%",
        }}
        onPointerDown={down("all")}
        {...handlers}
      >
        {["nw", "ne", "sw", "se"].map((corner) => (
          <span
            key={corner}
            className={"corner " + corner}
            onPointerDown={down(corner)}
            {...handlers}
          />
        ))}
      </div>
    </div>
  );
}
/** `ratio` is width / height in parts of the photo, or 0 for any shape. */
export function moveBox(box, kind, dx, dy, ratio = 0) {
  if (kind === "all")
    return {
      ...box,
      x: clamp(box.x + dx, 0, 1 - box.w),
      y: clamp(box.y + dy, 0, 1 - box.h),
    };
  const left = kind.endsWith("w");
  const top = kind.startsWith("n");
  // The opposite corner stays where it is.
  const fixedX = left ? box.x + box.w : box.x;
  const fixedY = top ? box.y + box.h : box.y;
  const roomW = left ? fixedX : 1 - fixedX;
  const roomH = top ? fixedY : 1 - fixedY;
  let w = clamp(box.w + (left ? -dx : dx), 0.05, roomW);
  let h = clamp(box.h + (top ? -dy : dy), 0.05, roomH);
  if (ratio) {
    w = Math.min(Math.max(w, h * ratio), roomW, roomH * ratio);
    h = w / ratio;
  }
  return {
    x: left ? fixedX - w : fixedX,
    y: top ? fixedY - h : fixedY,
    w,
    h,
  };
}

export function Photo({ t, carried, preset = {} }) {
  const [file, setFile] = useState(carried || null);
  const [photo, setPhoto] = useState(null);
  const [shape, setShape] = useState("whole");
  const [box, setBox] = useState(null);
  const [kb, setKb] = useState(preset.kb ? String(preset.kb) : "");
  const [exact, setExact] = useState(!!preset.width);
  const [width, setWidth] = useState(String(preset.width || ""));
  const [height, setHeight] = useState(String(preset.height || ""));
  const [format, setFormat] = useState(preset.format || "jpeg");
  const job = useJob();
  const url = useUrl(file);
  const change = (set) => (value) => {
    set(value);
    job.reset();
  };
  const choose = ([next]) => {
    setFile(next);
    setPhoto(null);
    setShape("whole");
    setBox(null);
    job.reset();
  };
  if (!file)
    return (
      <Picker
        t={t}
        label={t("choosePhoto")}
        accept={PHOTO_TYPES}
        camera
        onFiles={choose}
      />
    );
  const make = () =>
    job.run(async () => {
      if (exact && (!+width || !+height)) throw Error("invalidInput");
      if (kb && !+kb) throw Error("invalidInput");
      let crop;
      if (box) {
        const x = Math.round(box.x * photo.width);
        const y = Math.round(box.y * photo.height);
        crop = {
          x,
          y,
          width: clamp(Math.round(box.w * photo.width), 1, photo.width - x),
          height: clamp(Math.round(box.h * photo.height), 1, photo.height - y),
        };
      }
      const source = crop ?? photo;
      let target = exact
        ? { width: Math.round(+width), height: Math.round(+height) }
        : fitWithinOutputLimit(source.width, source.height, 4000);
      const maxBytes = kb ? Math.floor(+kb * 1000) : undefined;
      // Without an exact size the photo may get smaller until it fits the limit.
      for (;;) {
        try {
          const made = await prepareImage(file, {
            format,
            crop,
            width: target.width,
            height: target.height,
            fit: exact ? "cover" : "contain",
            maxBytes,
            fewerColours: format === "png",
          });
          return {
            blob: made.blob,
            name: outName(file.name, EXTENSION[format], "-small"),
            detail: made.width + " × " + made.height,
          };
        } catch (e) {
          if (/JPEG, PNG, or WebP|decode/.test(e.message))
            throw Error("badPhoto");
          if (/megapixel/.test(e.message)) throw Error("photoTooBig");
          if (!maxBytes) throw e;
          if (exact || Math.min(target.width, target.height) < 60)
            throw Error("cannotFit");
          target = {
            width: Math.max(1, Math.round(target.width * 0.75)),
            height: Math.max(1, Math.round(target.height * 0.75)),
          };
        }
      }
    });
  const limits = ["", "20", "50", "100", "200"];
  return (
    <>
      <FileLine t={t} file={file} onChange={() => choose([null])} />
      <div className="stage-photo">
        {url && (
          <div className="photo-frame">
            <img
              alt=""
              src={url}
              onLoad={(e) =>
                setPhoto({
                  width: e.currentTarget.naturalWidth,
                  height: e.currentTarget.naturalHeight,
                })
              }
              onError={() => job.fail("badPhoto")}
            />
            {box && photo && (
              <CropBox
                box={box}
                photo={photo}
                ratio={SHAPES[shape]}
                label={t("dragHelp")}
                onChange={change(setBox)}
              />
            )}
          </div>
        )}
      </div>
      <Chips
        label={t("shape")}
        value={shape}
        options={[
          ["whole", t("shapeWhole")],
          ["free", t("shapeFree")],
          ["passport", t("shapePassport")],
          ["square", t("shapeSquare")],
          ["sign", t("shapeSign")],
        ]}
        onChange={(next) => {
          setShape(next);
          setBox(
            next === "whole" || !photo ? null : boxFor(SHAPES[next], photo),
          );
          job.reset();
        }}
      />
      {box && <p className="muted">{t("dragHelp")}</p>}
      <Chips
        label={t("maxSize")}
        value={kb}
        options={limits.map((v) => [v, v ? v + " KB" : t("noLimit")])}
        onChange={change(setKb)}
      >
        <span className="own">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            aria-label={t("maxSize") + " (KB)"}
            maxLength={5}
            value={kb}
            onChange={(e) =>
              change(setKb)(e.target.value.replace(/[^0-9]/g, ""))
            }
          />
          KB
        </span>
      </Chips>
      <Chips
        label={t("format")}
        value={format}
        options={[
          ["jpeg", "JPG"],
          ["png", "PNG"],
          ["webp", "WebP"],
        ]}
        onChange={change(setFormat)}
      />
      <label className="check">
        <input
          type="checkbox"
          checked={exact}
          onChange={(e) => change(setExact)(e.target.checked)}
        />
        {t("exact")}
      </label>
      {exact && (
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
      <RunButton job={job} disabled={!photo} onClick={make}>
        {t("photoRun")}
      </RunButton>
      <Progress t={t} job={job} />
      {job.result && (
        <Result t={t} {...job.result} before={file.size}>
          <PhotoPreview blob={job.result.blob} />
        </Result>
      )}
    </>
  );
}
export function PhotoPreview({ blob }) {
  const url = useUrl(blob);
  return url ? <img alt="" className="preview" src={url} /> : null;
}
