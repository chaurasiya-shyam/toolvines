import type { Tool, FaqItem, ToolHowToStep } from '@/lib/catalog/types';
import { getDataHandling } from '@/lib/catalog/data-handling';
import { getToolGuide } from '@/lib/seo/tool-guides';

export interface GeneratedToolContent {
  introduction: string;
  howToUse: ToolHowToStep[];
  faqs: FaqItem[];
}

const PRIVACY_QUESTION = /uploaded|private|privacy|sent to|leave my|data (saved|safe|stored)|information safe/i;

/**
 * Text for a tool page. Everything here is written for that one tool.
 * Do not add shared filler: hundreds of pages repeating the same text hurts readers and rankings.
 */
export function generateToolContent(tool: Tool): GeneratedToolContent {
  const guide = getToolGuide(tool.id);
  const faqs: FaqItem[] = [
    ...(guide?.faq ?? []).map(([question, answer]) => ({ question, answer })),
    ...(tool.faq ?? []),
  ];

  if (!faqs.some((faq) => PRIVACY_QUESTION.test(faq.question))) {
    faqs.push({ question: `Is what I enter in ${tool.name} sent anywhere?`, answer: getDataHandling(tool).detail });
  }

  const introduction = !guide
    ? tool.fullDescription
    : tool.fullDescription.includes(guide.how.slice(0, 40))
      ? guide.how
      : `${tool.fullDescription}\n\n${guide.how}`;

  return { introduction, howToUse: tool.howToSteps ?? [], faqs };
}

// ─── Intent-specific content generation ─────────────────────────────────────
// Used by `/compress-image-to/[target]` and similar size-targeted routes to
// produce genuinely unique, helpful content per page rather than generic copy.

export interface IntentContentContext {
  /** Target file size in kilobytes (e.g. 30 for "compress to 30KB"). */
  targetKb: number;
  /** Image format being targeted. Defaults to 'jpeg' when unspecified. */
  format?: 'jpeg' | 'png' | 'webp';
}

export interface GeneratedIntentContent {
  introduction: string;
  useCases: string[];
  howToUse: ToolHowToStep[];
  faqs: FaqItem[];
}

/**
 * Generates size-aware, intent-specific content for image compression landing pages.
 * Each page gets a unique introduction, use-case list, how-to steps, and FAQ set
 * that directly addresses the user's search intent for the specific KB target.
 */
export function generateIntentContent(context: IntentContentContext): GeneratedIntentContent {
  const { targetKb } = context;
  const sizeLabel = `${targetKb}KB`;

  const isGovSize = targetKb <= 50;

  // ── 1. Size-specific introduction ────────────────────────────────────────
  const govContext = isGovSize
    ? `A ${sizeLabel} image is one of the most commonly required file sizes across Indian government portals — including SSC, UPSC, state board exams, college admissions, passport applications, and visa forms. Most portals enforce strict upload limits to reduce server costs, ensure fast page loads, and maintain consistency across submissions. When your file exceeds the ${sizeLabel} limit, the portal typically shows an error and blocks form submission entirely.`
    : `A ${sizeLabel} image file size is often required for email attachments, web page optimisation, social media uploads, and enterprise document management systems. Keeping images under ${sizeLabel} ensures fast page loads, lower bandwidth usage, and broad compatibility with upload portals that enforce file size restrictions.`;

  const introduction =
    `${govContext}\n\n` +
    `ToolVines Image Compressor reduces your image to under ${sizeLabel} directly inside your web browser. There are no files sent to any server — everything happens locally, which means your passport photo, signature, or personal documents remain completely private. The compressor uses industry-standard browser APIs to intelligently lower JPEG quality, optimise PNG palettes, and strip unnecessary metadata, achieving smaller file sizes while preserving the maximum possible visual clarity.\n\n` +
    `Unlike downloadable software that requires installation and technical knowledge, ToolVines works on any device with a browser — including Android phones, iPhones, Windows PCs, and Macs. There is no account to create, no subscription to pay for, and no watermark added to your output. Simply upload your image, set ${sizeLabel} as your target (or use the prefilled setting on this page), and download the result instantly.`;

  // ── 2. Size-specific use cases ────────────────────────────────────────────
  const useCases: string[] = isGovSize
    ? [
        `**Government Exam Registrations**: SSC CGL, CHSL, MTS, RRB NTPC, UPSC Civil Services, and most state board exams require passport photos and signature images under ${sizeLabel}. This tool pre-fills the ${sizeLabel} target for you.`,
        `**College & University Applications**: National entrance exams (JEE, NEET, CUET) and private university portals often specify a maximum photo size of ${sizeLabel} for the application form. Reduce your photo instantly without quality loss.`,
        `**Visa & Passport Applications**: Many embassies and passport offices specify a maximum digital photo size. Compress your photo to ${sizeLabel} to comply with online portal requirements before uploading.`,
        `**Banking & KYC Portals**: Online bank account openings, trading account registrations, and KYC document uploads frequently enforce a ${sizeLabel} photo limit for ID and address proof images.`,
        `**Job Application Portals**: Company and PSU recruitment portals often reject photos larger than ${sizeLabel}. Compress your photo here before applying to avoid form errors.`,
      ]
    : [
        `**Email Attachments**: Keeping images under ${sizeLabel} ensures they attach cleanly to emails without being flagged by server attachment limits or auto-resized by the email client.`,
        `**Web & Blog Images**: Optimising images to under ${sizeLabel} significantly improves page load times, Core Web Vitals scores, and overall SEO ranking on image-heavy pages.`,
        `**Mobile Apps & Uploads**: Uploading images over slow cellular connections is much more reliable when files are kept under ${sizeLabel}.`,
        `**Internal Portals & Intranets**: Company intranets and HR portals frequently set strict upload limits for employee profile pictures and document scans.`,
      ];

  // ── 3. Step-by-step instructions ─────────────────────────────────────────
  const howToUse: ToolHowToStep[] = [
    {
      name: 'Upload Your Image',
      text: 'Click the upload box or drag and drop your image (JPG, PNG, or WebP). Your image is processed locally and never leaves your device.',
    },
    {
      name: `Confirm ${sizeLabel} Target`,
      text: `The target file size is already set to ${sizeLabel}. You can fine-tune the target KB value using the slider if needed.`,
    },
    {
      name: 'Compare Quality',
      text: 'Review the side-by-side preview showing your original image and the compressed version, along with the exact resulting file size.',
    },
    {
      name: 'Download the Result',
      text: `Click "Download" to save your compressed image. It is guaranteed to be under ${sizeLabel} and ready for upload.`,
    },
  ];

  // ── 4. Size-specific FAQs ─────────────────────────────────────────────────
  const faqs: FaqItem[] = isGovSize
    ? [
        {
          question: `How do I compress an image to under ${sizeLabel}?`,
          answer: `Upload your image on this page, and the tool will automatically compress it to under ${sizeLabel} using browser-based compression. You can preview the result and download it instantly.`,
        },
        {
          question: `Will my photo be clear after compressing to ${sizeLabel}?`,
          answer: `Yes. The tool uses intelligent compression that balances quality and file size. For passport photos and documents, text and facial features remain sharp and readable.`,
        },
        {
          question: `Can I compress photos for SSC, UPSC, and government exams here?`,
          answer: `Yes. This tool is designed specifically to meet the ${sizeLabel} photo and signature requirements enforced by SSC, UPSC, state boards, and other official portals.`,
        },
        {
          question: `Is it safe to upload passport photos and signatures?`,
          answer: `Yes, completely safe. Your files are processed entirely inside your browser. No images are sent to any server, stored, or viewed by anyone.`,
        },
        {
          question: `Which image formats are supported?`,
          answer: `You can upload JPG, JPEG, PNG, and WebP images. The output is delivered in standard JPEG format, which is accepted by virtually all upload portals.`,
        },
        {
          question: `Do I need to install any software or app?`,
          answer: `No. ToolVines runs entirely in your web browser on mobile phones (Android and iPhone) as well as desktop computers (Windows and Mac).`,
        },
        {
          question: `Is there a watermark added to the compressed image?`,
          answer: `No. The output is 100% clean with no watermark, branding, or alteration to your original image content.`,
        },
        {
          question: `Can I compress signature images to ${sizeLabel}?`,
          answer: `Yes. The tool works equally well for signature scans and photos, ensuring the signature lines remain crisp and legible against a clean background.`,
        },
        {
          question: `What if my original image is very large (e.g., 5MB–10MB)?`,
          answer: `The tool handles large images from smartphone cameras without issues. It resizes and compresses in multiple passes to reach your target size of ${sizeLabel}.`,
        },
        {
          question: `Is this tool free?`,
          answer: `Yes, ToolVines Image Compressor is 100% free with no daily limits, registration requirements, or hidden fees.`,
        },
      ]
    : [
        {
          question: `Why compress an image to ${sizeLabel}?`,
          answer: `A ${sizeLabel} image loads significantly faster on web pages, uses less bandwidth, and easily passes email attachment limits and portal upload restrictions.`,
        },
        {
          question: `How does the compressor reach the ${sizeLabel} target?`,
          answer: `It iteratively optimizes JPEG quality and dimension scaling using native browser APIs until the resulting file is at or just below your ${sizeLabel} target.`,
        },
        {
          question: `Does compression affect image resolution?`,
          answer: `In most cases, visual clarity is maintained without noticeable degradation. If necessary to meet the ${sizeLabel} target, dimensions may be slightly scaled while keeping the aspect ratio intact.`,
        },
        {
          question: `Are my files uploaded to any server?`,
          answer: `No. All compression happens locally in your browser. Your images never leave your device, ensuring complete privacy.`,
        },
        {
          question: `Can I compress PNG images to ${sizeLabel}?`,
          answer: `Yes. PNG images can be converted and compressed to JPEG or WebP to achieve the ${sizeLabel} target with high visual fidelity.`,
        },
        {
          question: `What if I need a different file size?`,
          answer: `You can adjust the target KB slider to any size you need, or use our other size-targeted pages linked below.`,
        },
        {
          question: `Does this work on mobile phones?`,
          answer: `Yes. ToolVines works in Chrome, Safari, and all modern mobile browsers on both Android and iOS devices.`,
        },
        {
          question: `Is there a limit on how many images I can compress?`,
          answer: `No. You can compress as many images as you need with no daily caps or cooldown periods.`,
        },
        {
          question: `Will the compressed image have a watermark?`,
          answer: `No. All compressed images are completely free of watermarks or branding.`,
        },
        {
          question: `Is this tool free?`,
          answer: `Yes, completely free with no account creation or subscription required.`,
        },
      ];

  return {
    introduction,
    useCases,
    howToUse,
    faqs,
  };
}
