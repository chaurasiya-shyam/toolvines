import { Capacitor, registerPlugin } from "@capacitor/core";
const Native = registerPlugin("ToolVinesCapture");
export async function capturePhoto() {
  const { mime, data } = await Native.capture();
  if (
    mime !== "image/jpeg" ||
    typeof data !== "string" ||
    data.length > 12_000_000
  )
    throw Error("invalidFile");
  return new File(
    [Uint8Array.from(atob(data), (x) => x.charCodeAt(0))],
    "camera.jpg",
    { type: mime },
  );
}
export async function clearCaptureCache() {
  if (Capacitor.isNativePlatform()) await Native.clear().catch(() => {});
}
