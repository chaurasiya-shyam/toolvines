import type { Metadata } from "next";
import { LocalWork } from "@/components/local-work/LocalWork";
export const metadata: Metadata = {
  title: "काम बताइए: फोटो, आवेदन और जमीन की गणना",
  description:
    "हिंदी में फोटो का आकार KB और पिक्सेल में तय करें, आवेदन के लिए फोटो व हस्ताक्षर तैयार करें और स्थानीय जमीन की इकाई बदलें।",
  alternates: {
    canonical: "/hi",
    languages: {
      "hi-IN": "/hi",
      "en-IN": "/local-work",
      "x-default": "/local-work",
    },
  },
  openGraph: {
    title: "काम बताइए | ToolVines",
    description: "फोटो और जमीन की गणना हिंदी में।",
    locale: "hi_IN",
    url: "/hi",
  },
};
export default function HindiPage() {
  return <LocalWork locale="hi" />;
}
