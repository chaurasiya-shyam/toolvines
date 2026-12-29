import type { Metadata } from "next";
import { HindiDocumentLanguage } from "@/components/local-work/HindiShell";
import { LocalWork } from "@/components/local-work/LocalWork";
const shareDescription =
  "फोटो, PDF, आवेदन और गणना के काम हिंदी में करें। फाइलें आपके डिवाइस पर ही रहती हैं।";
export const metadata: Metadata = {
  title: "काम बताइए: फोटो, PDF, आवेदन और गणना",
  description:
    "हिंदी में फोटो का आकार KB और पिक्सेल में तय करें, आवेदन के लिए फोटो व हस्ताक्षर तैयार करें, PDF जोड़ें या पन्ने निकालें, जमीन की इकाई, उम्र, GST और EMI की गणना करें।",
  alternates: {
    canonical: "/hi",
    languages: {
      hi: "/hi",
      en: "/local-work",
      "x-default": "/local-work",
    },
  },
  openGraph: {
    title: "काम बताइए | ToolVines",
    description: shareDescription,
    locale: "hi_IN",
    url: "/hi",
    siteName: "ToolVines",
    type: "website",
    images: [
      { url: "/og-image.png", width: 1200, height: 630, alt: "ToolVines हिंदी कार्यक्षेत्र" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "काम बताइए | ToolVines",
    description: shareDescription,
    images: ["/og-image.png"],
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
