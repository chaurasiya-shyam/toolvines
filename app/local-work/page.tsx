import type { Metadata } from "next";
import { LocalWork } from "@/components/local-work/LocalWork";
export const metadata: Metadata = {
  title: "Local work: photo preparation, application files and land conversion",
  description:
    "Prepare images to specified KB and pixel dimensions, prepare application photos and signatures, and convert land units from local factors.",
  alternates: {
    canonical: "/local-work",
    languages: {
      "hi-IN": "/hi",
      "en-IN": "/local-work",
      "x-default": "/local-work",
    },
  },
  openGraph: {
    title: "Local work | ToolVines",
    description: "Prepare images and land calculations on your device.",
    locale: "en_IN",
    url: "/local-work",
  },
};
export default function LocalWorkPage() {
  return <LocalWork locale="en" />;
}
