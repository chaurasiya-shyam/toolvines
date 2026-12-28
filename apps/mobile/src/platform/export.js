import { Capacitor, registerPlugin } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
const MAX = 20 * 1024 * 1024;
const Save = registerPlugin("ToolVinesSave");
function check(blob, filename) {
  if (
    !blob ||
    blob.size > MAX ||
    !/^toolvines-[a-z0-9-]+\.(?:pdf|jpg|png|webp|txt)$/i.test(filename)
  )
    throw Error("invalidFile");
}
async function stage(blob, filename) {
  check(blob, filename);
  const path = "toolvines-exports/" + crypto.randomUUID() + "/" + filename;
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
}
export async function clearExportCache() {
  if (Capacitor.isNativePlatform())
    await Filesystem.rmdir({
      path: "toolvines-exports",
      directory: Directory.Cache,
      recursive: true,
    }).catch(() => {});
}
export async function exportFile(blob, filename) {
  check(blob, filename);
  if (Capacitor.isNativePlatform()) {
    const path = await stage(blob, filename);
    try {
      await Save.save({ path, filename, mime: blob.type });
    } finally {
      await Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(
        () => {},
      );
    }
  } else {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
export async function shareFile(blob, filename) {
  check(blob, filename);
  if (!Capacitor.isNativePlatform()) {
    await exportFile(blob, filename);
    return;
  }
  // Keep only the most recent share until the next explicitly requested share or app startup.
  await clearExportCache();
  const path = await stage(blob, filename);
  const { uri } = await Filesystem.getUri({ path, directory: Directory.Cache });
  await Share.share({ files: [uri] });
}
export const native = Capacitor.isNativePlatform();
