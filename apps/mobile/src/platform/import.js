import { Capacitor, registerPlugin } from "@capacitor/core";
const Native = registerPlugin("ToolVinesImport");
export async function pendingImport() {
  return Capacitor.isNativePlatform() && (await Native.pending()).pending;
}
export async function discardImport() {
  if (Capacitor.isNativePlatform()) await Native.discard();
}
export async function readImport() {
  const { mime, data } = await Native.read();
  if (data.length > 12_000_000) throw Error("invalidFile");
  const bytes = Uint8Array.from(atob(data), (x) => x.charCodeAt(0));
  return new File([bytes], "shared-file", { type: mime });
}
