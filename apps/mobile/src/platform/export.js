import { Capacitor, registerPlugin } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
const MAX = 60 * 1024 * 1024;
const Save = registerPlugin("ToolVinesSave");
let active = false;
function check(blob, filename) {
  if (
    !blob ||
    blob.size < 1 ||
    blob.size > MAX ||
    !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ()_-]{0,90}\.(?:pdf|jpg|png|webp|txt|docx)$/u.test(
      filename,
    )
  )
    throw Error("invalidFile");
}
async function serial(operation) {
  if (active) throw Error("busy");
  active = true;
  try {
    return await operation();
  } finally {
    active = false;
  }
}
async function cleanStage(path) {
  await Filesystem.rmdir({
    path: path.slice(0, path.lastIndexOf("/")),
    directory: Directory.Cache,
    recursive: true,
  }).catch(() => {});
}
async function clearAll() {
  await Filesystem.rmdir({
    path: "toolvines-exports",
    directory: Directory.Cache,
    recursive: true,
  }).catch(() => {});
}
async function stage(blob, filename) {
  check(blob, filename);
  const path = "toolvines-exports/" + crypto.randomUUID() + "/" + filename;
  try {
    const chunks = 1024 * 1024;
    for (let i = 0; i < blob.size; i += chunks) {
      const data = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onerror = reject;
        r.onload = () => resolve(String(r.result).split(",")[1]);
        r.readAsDataURL(blob.slice(i, Math.min(i + chunks, blob.size)));
      });
      if (i === 0)
        await Filesystem.writeFile({
          path,
          data,
          directory: Directory.Cache,
          recursive: true,
        });
      else
        await Filesystem.appendFile({ path, data, directory: Directory.Cache });
    }
    return path;
  } catch (e) {
    await cleanStage(path);
    throw e;
  }
}
export async function clearExportCache() {
  if (Capacitor.isNativePlatform() && !active)
    await serial(clearAll).catch(() => {});
}
export async function exportFile(blob, filename) {
  check(blob, filename);
  return serial(async () => {
    if (Capacitor.isNativePlatform()) {
      const path = await stage(blob, filename);
      try {
        await Save.save({ path, filename, mime: blob.type });
      } finally {
        await cleanStage(path);
      }
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  });
}
export async function shareFile(blob, filename, dialogTitle) {
  check(blob, filename);
  if (!Capacitor.isNativePlatform()) {
    await exportFile(blob, filename);
    return;
  }
  return serial(async () => {
    await clearAll();
    const path = await stage(blob, filename);
    try {
      const { uri } = await Filesystem.getUri({
        path,
        directory: Directory.Cache,
      });
      await Share.share({ files: [uri], dialogTitle });
    } catch (e) {
      await cleanStage(path);
      throw e;
    }
  });
}
export const native = Capacitor.isNativePlatform();
