import { Capacitor, registerPlugin } from "@capacitor/core";
const Native = registerPlugin("ToolVinesCapture");
export async function capturePhoto() {
  const { path } = await Native.capture();
  try {
    const response = await fetch(Capacitor.convertFileSrc(path));
    if (!response.ok) throw Error("invalidFile");
    return new File([await response.arrayBuffer()], "photo.jpg", {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } finally {
    await clearCaptureCache();
  }
}
export async function clearCaptureCache() {
  if (Capacitor.isNativePlatform()) await Native.clear().catch(() => {});
}
