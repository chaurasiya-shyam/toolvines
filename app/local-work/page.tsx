import type { Metadata } from "next";
import { LocalWork } from "@/components/local-work/LocalWork";
export const metadata: Metadata = {
  title: "Local work: photo, PDF, application files and calculators",
  description:
    "Prepare images to specified KB and pixel dimensions, prepare application photos and signatures, join or extract PDF pages, and calculate land units, age, GST and EMI.",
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
