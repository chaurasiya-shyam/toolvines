import { Capacitor, registerPlugin } from "@capacitor/core";
const Native = registerPlugin("ToolVinesImport");
export async function pendingImport() {
  return Capacitor.isNativePlatform() && (await Native.pending()).pending;
}
/** Runs now, and again whenever another app sends a file. */
export function onImport(check) {
  if (!Capacitor.isNativePlatform()) return () => {};
  check();
  const listening = Native.addListener("file", check);
  return () => void listening.then((l) => l.remove());
}
/** Android copies the shared file into the app's own temporary folder; it is read once and deleted. */
export async function readImport() {
  const { mime, name, path } = await Native.read();
  try {
    const response = await fetch(Capacitor.convertFileSrc(path));
    if (!response.ok) throw Error("invalidFile");
    return new File([await response.arrayBuffer()], name || "file", {
      type: mime,
    });
  } finally {
    await Native.clear().catch(() => {});
  }
}
