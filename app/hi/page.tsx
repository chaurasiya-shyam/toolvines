import type { Metadata } from "next";
import { HindiDocumentLanguage } from "@/components/local-work/HindiShell";
import { LocalWork } from "@/components/local-work/LocalWork";
export const metadata: Metadata = {
  title: "काम बताइए: फोटो, PDF, आवेदन और गणना",
  description:
    "हिंदी में फोटो का आकार KB और पिक्सेल में तय करें, आवेदन के लिए फोटो व हस्ताक्षर तैयार करें, PDF जोड़ें या पन्ने निकालें, जमीन की इकाई, उम्र, GST और EMI की गणना करें।",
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
  return (
    <>
      <HindiDocumentLanguage />
      <LocalWork locale="hi" />
    </>
  );
}
