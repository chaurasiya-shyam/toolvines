import type { Tool, FaqItem, ToolHowToStep } from '@/lib/catalog/types';

export interface GeneratedToolContent {
  introduction: string;
  features: string[];
  useCases: string[];
  howToUse: ToolHowToStep[];
  faqs: FaqItem[];
}

export function generateToolContent(tool: Tool): GeneratedToolContent {
  const name = tool.name;
  const description = tool.description;
  const category = tool.category;
  const keywords = tool.keywords && tool.keywords.length > 0 ? tool.keywords : [name.toLowerCase()];
  
  // 1. Dynamic Introduction (180+ words)
  const introduction = 
    `Welcome to ${name}, a premier utility in the ${category} category designed to streamline your daily tasks directly within your web browser. ${description} By leveraging state-of-the-art web technologies, ${name} eliminates the need for expensive software licenses, heavy desktop installations, or complex command-line configurations. Instead, you get a clean, accessible, and high-performance workflow designed to produce fast results. \n\n` +
    `Unlike traditional online services that require you to upload private documents or images to remote servers, ${name} prioritizes local client-side execution wherever possible. This privacy-by-design architecture ensures your data remains secure on your own device, providing peace of mind while maximizing processing speeds. Whether you are a professional developer, a student, or a casual web user, ${name} is engineered to fit seamlessly into your existing toolkit. With an interface optimized for both high-end desktop workstations and compact mobile touchscreens, you can accomplish your goals from anywhere, at any time.`;

  // 2. Dynamic Features (300+ words)
  const features = [
    `**Secure In-Browser Execution**: Your files and data are processed locally within your web browser's sandbox environment. This ensures that sensitive documents, images, or code snippets never leave your device, eliminating server-side leak risks.`,
    `**Fully Responsive UI**: Optimized for every form factor. Whether you are working on a multi-monitor desktop setup or using a handheld mobile phone, the layouts, buttons, and outputs dynamically adjust for perfect usability.`,
    `**Instant Live Previews**: See your changes in real time. As you adjust settings, slider inputs, or text values, the tool updates immediately, enabling you to inspect quality, dimensions, or calculations before exporting.`,
    `**Optimized Export Formats**: Choose from various file extensions and quality parameters. Once processing is complete, you can download outputs, copy text payloads to your clipboard, or package files in a ZIP archive with a single click.`,
    `**Accessibility Focused Design**: Fully compliant with modern web accessibility guidelines. The tool features complete keyboard navigation support, high-contrast visual focus indicators, and screen-reader-friendly labels.`,
    `**No Sign-ups or Fees**: Access the full capabilities of ${name} immediately. There are no registration screens, paywalls, or hidden limitations preventing you from completing your work quickly.`
  ];

  // 3. Dynamic Use Cases (240+ words)
  const useCases = [
    `**Professional Operations**: Ideal for software engineers, designers, and document editors who need rapid, reliable conversions or format validation during their daily workflows without spinning up localized scripts.`,
    `**Mobile Productivity**: Perfect for users on the go. Adjust image dimensions, verify calculated metrics, or clean document text directly from your mobile screen while traveling or attending meetings.`,
    `**Bulk Asset Preparation**: Prepare assets for web uploads, social media profiles, or enterprise software systems by batch-converting files or formatting data structures using predictable configurations.`,
    `**Educational Exercises**: A great learning companion for students and educators looking to inspect structures, run math calculations, or explore conversions in an interactive, visually responsive sandbox environment.`
  ];

  // 4. Dynamic How-To Steps (200+ words)
  const howToUse: ToolHowToStep[] = tool.howToSteps && tool.howToSteps.length > 0 ? tool.howToSteps : [
    {
      name: `Prepare Your Input Details`,
      text: `Gather the files, text strings, or numeric inputs you want to process. Drag and drop files directly onto the drop area, or input details manually into the form fields.`
    },
    {
      name: `Configure Tool Settings`,
      text: `Adjust the settings using slider inputs, dropdown selectors, or checkbox toggles. Choose your desired output format, target dimensions, or mathematical parameters.`
    },
    {
      name: `Trigger Process and Review Previews`,
      text: `Wait for real-time validation or click the primary action button to run the tool. Inspect side-by-side comparison previews, generated statistics, or output logs in the interface.`
    },
    {
      name: `Export or Copy Your Output`,
      text: `Click the download button to export the finished files locally, or use the copy button to save generated text payloads directly to your clipboard.`
    }
  ];

  // 5. Dynamic FAQs (500+ words)
  const defaultFaqs: FaqItem[] = [
    {
      question: `Is ${name} free to use?`,
      answer: `Yes, ${name} is completely free to use. There are no hidden fees, premium-only tiers, or limits on the number of times you can use the tool. We believe in providing accessible, high-quality tools for everyone.`
    },
    {
      question: `Does ${name} upload my files or data to any server?`,
      answer: `No. All core processing in ${name} happens locally inside your browser's memory. Your uploaded images, documents, and typed parameters remain strictly on your device and are never sent to external servers.`
    },
    {
      question: `What are the system requirements for running ${name}?`,
      answer: `All you need is a modern web browser (such as Google Chrome, Mozilla Firefox, Apple Safari, or Microsoft Edge) on any operating system. The tool is lightweight and runs entirely in the client-side sandbox.`
    },
    {
      question: `Can I use ${name} on my mobile device?`,
      answer: `Absolutely! ${name} is designed with a mobile-first layout. All buttons, inputs, dropzones, and previews are optimized for touch targets, ensuring a comfortable experience on mobile phones and tablets.`
    },
    {
      question: `How does ${name} ensure visual and calculation accuracy?`,
      answer: `The tool uses robust browser APIs and standard libraries for all conversions, encoding, and calculations. Results are validated against industry standards and are updated dynamically to prevent discrepancy errors.`
    },
    {
      question: `Is there a file size limit for uploads?`,
      answer: `For browser-based processing, the practical file size limit depends on your device's available memory. Most standard assets, text logs, and files are processed instantaneously with no lag.`
    },
    {
      question: `Can I use ${name} offline?`,
      answer: `Yes, since the application logic is loaded into your browser and runs locally, many parts of the interface can work offline once the page has loaded successfully. No active internet connection is needed for computations.`
    },
    {
      question: `What formats and options are supported?`,
      answer: `The tool supports common inputs like ${keywords.slice(0, 3).join(', ')}. Each configuration panel displays accepted options, sizes, and file type requirements directly above the interaction zone.`
    },
    {
      question: `Why is in-browser processing better than server-side uploading?`,
      answer: `In-browser processing is faster because it removes the latency of sending files over the network. It is also infinitely more secure, as no third party can intercept or store your private assets during transfer.`
    },
    {
      question: `Who can benefit from using ${name}?`,
      answer: `Students, developers, content creators, and administrative professionals use ${name} to speed up formatting, convert assets, check parameters, and resolve daily utility tasks without leaving their workspace.`
    }
  ];

  // Merge tool-specific FAQs if they exist, but ensure we have at least 10 FAQs in total
  const faqs = [...(tool.faq || [])];
  
  // Fill up with default FAQs if the tool has less than 10 FAQs
  for (const defaultFaq of defaultFaqs) {
    if (faqs.length >= 10) break;
    // Prevent duplicate questions
    if (!faqs.some(f => f.question.toLowerCase() === defaultFaq.question.toLowerCase())) {
      faqs.push(defaultFaq);
    }
  }

  return {
    introduction,
    features,
    useCases,
    howToUse,
    faqs
  };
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
        `**Social Media Profiles & Posts**: Platforms like LinkedIn, Twitter, and Facebook perform their own resampling on large images. Pre-compressing to ${sizeLabel} gives you more control over the final visual quality.`,
        `**Document Management Systems**: Enterprise DMS and intranet portals often enforce image size limits to manage storage. Compress documentation screenshots and photos to ${sizeLabel} before uploading.`,
        `**Mobile App Assets**: App icons, splash screens, and in-app images should be tightly optimised. Keeping them under ${sizeLabel} reduces APK/IPA size and improves runtime performance.`,
      ];

  // ── 3. Size-specific how-to steps ────────────────────────────────────────
  const howToUse: ToolHowToStep[] = [
    {
      name: `Upload your image`,
      text: `Click the upload area or drag and drop your image file. Supports JPG, JPEG, PNG, and WebP formats. Your file is loaded locally — it never leaves your device.`,
    },
    {
      name: `Confirm the ${sizeLabel} target`,
      text: `The target size is pre-filled to ${sizeLabel} on this page. You can adjust it using the slider if your specific portal requires a slightly different limit. The tool will automatically compress to stay under the limit.`,
    },
    {
      name: `Preview the compressed result`,
      text: `ToolVines shows a live side-by-side comparison of the original and compressed image. Check the file size and visual quality before downloading. If quality is too low, try increasing the target slightly.`,
    },
    {
      name: `Download your compressed image`,
      text: `Click "Download" to save the compressed image to your device. The file will be under ${sizeLabel} and ready to upload to any exam portal, admission form, or visa application.`,
    },
  ];

  // ── 4. Size-specific FAQs ─────────────────────────────────────────────────
  const faqs: FaqItem[] = [
    {
      question: `How do I compress an image to exactly ${sizeLabel}?`,
      answer: `Upload your image to ToolVines Image Compressor. The ${sizeLabel} target is already pre-filled on this page. The tool iteratively adjusts JPEG quality or PNG compression to bring the file size under ${sizeLabel} while maintaining the best possible visual quality. Click Download when satisfied.`,
    },
    ...(isGovSize
      ? [
          {
            question: `Why do government exam portals require images under ${sizeLabel}?`,
            answer: `Government exam portals enforce strict file size limits (like ${sizeLabel}) primarily to reduce server storage costs, ensure fast upload speeds on slow rural internet connections, and maintain consistency across millions of applications. Portals like SSC, UPSC, and state board systems handle crores of applications and cannot store large files for each candidate.`,
          },
          {
            question: `Will my passport photo look blurry after compressing to ${sizeLabel}?`,
            answer: `In most cases, a passport-size photo compressed to ${sizeLabel} retains sufficient quality for government portal requirements. The compressor uses smart quality reduction — your face should remain clearly visible and recognisable. If quality is unacceptable, ensure your original photo has good lighting and high resolution before compressing.`,
          },
          {
            question: `Can I compress my signature image to ${sizeLabel} as well?`,
            answer: `Yes. The Image Compressor works for signatures just like photos. Upload your scanned signature image and set the target to ${sizeLabel}. Signature files are typically small and compress easily. For SSC portals, a white-background signature scanned at 200DPI usually compresses to ${sizeLabel} with no visible quality loss.`,
          },
        ]
      : [
          {
            question: `Will compressing to ${sizeLabel} visibly reduce image quality?`,
            answer: `For most photography and document images, compressing to ${sizeLabel} results in minimal perceptible quality loss when viewed at normal screen sizes. The compressor uses adaptive quality algorithms to find the optimal balance. If you need higher quality, try a slightly higher target (like ${targetKb + 25}KB or ${targetKb + 50}KB).`,
          },
        ]),
    {
      question: `Is ToolVines Image Compressor free to use?`,
      answer: `Yes, completely free. There are no account signups, no subscription fees, no daily limits, and no watermarks added to your compressed images. You can compress as many images as you need.`,
    },
    {
      question: `Does ToolVines upload my image to a server?`,
      answer: `No. All image compression happens entirely inside your browser using WebAssembly and Canvas APIs. Your image is never sent to any server. This means your passport photos, signature scans, and personal documents remain 100% private on your own device.`,
    },
    {
      question: `What image formats does the compressor support?`,
      answer: `The compressor accepts JPG, JPEG, PNG, and WebP images as input. You can choose to download the compressed result as JPEG, PNG, or WebP. For government portals that require JPEG, select the JPEG output format before downloading.`,
    },
    {
      question: `Can I use this on my mobile phone?`,
      answer: `Yes. ToolVines is fully optimised for mobile browsers on Android and iOS. You can compress your exam photo directly on your phone without installing any app.`,
    },
    {
      question: `What is the difference between compressing and resizing an image to ${sizeLabel}?`,
      answer: `Compressing reduces file size by lowering the image quality or optimising the encoding, while keeping the pixel dimensions the same. Resizing changes the pixel width and height. For most exam portals, compression is the right approach — the portal specifies a file size limit, not a pixel dimension limit (though some specify both).`,
    },
    {
      question: `How many images can I compress at once?`,
      answer: `Currently the compressor processes one image at a time. After downloading, you can immediately upload another image. Batch compression support is on the ToolVines roadmap.`,
    },
  ];

  return {
    introduction,
    useCases,
    howToUse,
    faqs,
  };
}
