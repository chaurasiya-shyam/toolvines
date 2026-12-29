import type { Metadata } from "next";
import { LocalWork } from "@/components/local-work/LocalWork";
const shareDescription =
  "Prepare photos, PDFs and application files, and run everyday calculations on your device.";
export const metadata: Metadata = {
  title: "Photo, PDF and application file workspace",
  description:
    "Resize photos to an exact KB or pixel size, prepare application photos and signatures, join or extract PDF pages, and work out land units, age, GST and EMI.",
  alternates: {
    canonical: "/local-work",
    languages: {
      hi: "/hi",
      en: "/local-work",
      "x-default": "/local-work",
    },
  },
  openGraph: {
    title: "Local work | ToolVines",
    description: shareDescription,
    locale: "en_IN",
    url: "/local-work",
    siteName: "ToolVines",
    type: "website",
    images: [
      { url: "/og-image.png", width: 1200, height: 630, alt: "ToolVines local workspace" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Local work | ToolVines",
    description: shareDescription,
    images: ["/og-image.png"],
  },
};
export default function LocalWorkPage() {
  return <LocalWork locale="en" />;
}
