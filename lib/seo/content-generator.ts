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
  
  let intro = '';
  let features: string[] = [];
  let useCases: string[] = [];
  let howToUse: ToolHowToStep[] = [];
  
  const kw1 = keywords[0] || name;
  const kw2 = keywords[1] || kw1;
  const kw3 = keywords[2] || kw2;

  const steps = tool.howToSteps && tool.howToSteps.length > 0 ? tool.howToSteps : null;
  const customFaqs = tool.faq && tool.faq.length > 0 ? tool.faq : null;

  if (tool.family === 'pdf') {
    intro = `Welcome to ${name}, a professional browser-based PDF utility. ${description} Built using high-performance JavaScript engines, this tool allows you to perform essential modifications to your PDF files without installing desktop software. Whether you need to adjust pages, compress sizes, or annotate records, everything is computed directly on your system.
    
    Security is our primary concern. While traditional tools require uploading confidential PDFs to external servers (which poses a data leakage risk), ${name} parses and updates files locally. Your sensitive agreements, personal documents, and financial files never leave your device.`;
    
    features = [
      `**Local PDF Processing**: Handles all PDF modifications entirely in-browser, preventing unauthorized data collection or remote server uploads.`,
      `**Exact Layout Conservation**: Maintains original fonts, layout constraints, and image resolutions of the source document during edit cycles.`,
      `**Speed-Optimized Rendering**: Leverages client-side WebAssembly to render pages instantly for previewing adjustments before exporting.`,
      `**No Restrictions**: Split, merge, or convert files with no daily limits, hidden fees, or watermark additions.`
    ];
    
    useCases = [
      `**Document Signoffs**: Rapidly apply visual signatures or numbering to contract PDFs before emailing clients or team members.`,
      `**Size Optimization**: Shrink large scanner PDF documents to meet target limits on email platforms or government registration portals.`,
      `**Secure Extraction**: Pull specific ranges of pages from sensitive business records without exposing file content to third-party APIs.`
    ];
  } else if (tool.family === 'image') {
    intro = `Welcome to ${name}, your local browser companion for image optimization. ${description} Tailored for digital designers, developers, and everyday users, this tool enables rapid adjustments to your graphic assets. We support major formats including JPEG, PNG, WebP, SVG, and AVIF for all image workflows.
    
    Processing is performed completely client-side in the sandbox of your browser. This removes upload wait times and ensures your photos, scanned signature files, or screenshot assets remain strictly private on your device.`;
    
    features = [
      `**Local Sandbox Canvas**: Resizes, crops, or converts files in memory using WebAssembly, ensuring maximum data privacy.`,
      `**Vibrant Format Support**: Seamlessly exports to standard formats like WebP, JPEG, and PNG with configurable quality.`,
      `**Real-Time Preview Canvas**: Displays responsive side-by-side previews of file weight and image quality as you adjust sliders.`,
      `**Completely Free Utility**: Full feature access with zero registration gates, paywalls, or watermark embeds.`
    ];
    
    useCases = [
      `**Portal Submission Sizing**: Quickly adjust photo weights to stay under strict 20KB, 50KB, or 100KB limits on application systems.`,
      `**Web Performance Audit**: Optimize website assets to reduce load times, enhance responsiveness, and improve Google Core Web Vitals.`,
      `**Social Profile Resizing**: Format banners, headers, and post assets for Instagram, LinkedIn, and YouTube standard presets.`
    ];
  } else if (tool.family === 'calculator') {
    intro = `Welcome to ${name}, a precise calculations companion. ${description} This utility is pre-configured with industry-standard mathematical formulas to calculate complex values instantly. From finance metrics to body health indices and measurement units, you get reliable results.
    
    Calculations execute locally, meaning your custom entries and personal parameters remain entirely private. It works dynamically as you input data, avoiding annoying page-reload cycles.`;
    
    features = [
      `**Instant Value Evaluation**: Calculates metrics dynamically as you type, avoiding form submission wait times.`,
      `**Validated Formulas**: Adheres strictly to standard equations (such as US Navy body fat standards, compound interest laws, or unit scales).`,
      `**Clear Results Panel**: Displays results with structured tables, composition progress split bars, or recommendation cards.`,
      `**Mobile-Responsive Design**: Fits perfectly on phone screens, tablets, and desktops for quick calculations on the go.`
    ];
    
    useCases = [
      `**Financial Projection**: Estimate compound growth returns, loan interest metrics, or tax segments to plan expenses.`,
      `**Health and Fitness Tracker**: Evaluate BMI, daily calorie requirements, or lean vs fat mass distribution to track goals.`,
      `**Unit Adjustments**: Convert dimensions between feet, meters, yards, or regional land units like bigha and acre.`
    ];
  } else if (tool.family === 'developer') {
    intro = `Welcome to ${name}, a lightweight offline development helper. ${description} Designed specifically for software engineers, database admins, and tech professionals, this tool automates repetitive formatting, encoding, and conversion tasks.
    
    All inputs are processed locally in your browser session. Your code snippets, JWT payloads, Base64 strings, or database queries are never transmitted to outside servers, protecting secure access tokens or customer data.`;
    
    features = [
      `**Secure Sandbox Environment**: Encodes, parses, or formats data locally without risking key/token exposure on remote servers.`,
      `**Syntax Highlighting Editor**: Features integrated text views with visual nesting, fold controls, and error checkers for structured formats.`,
      `**Instant Conversion Actions**: Converts between code syntax systems (like JSON, YAML, Base64, and Hex) with one click.`,
      `**Clipboard Integration**: Quickly copies outputs or registers text imports to speed up daily command workflows.`
    ];
    
    useCases = [
      `**Token Debugging**: Decode and inspect JWT header parameters, signature states, or claim sets without exposing secrets.`,
      `**API Payload Formatting**: Prettify messy API logs, JSON payloads, or XML dumps to inspect errors or data structures.`,
      `**Asset Encoding**: Convert raw image files to Base64 strings for direct inline CSS/HTML source inclusion.`
    ];
  } else {
    intro = `Welcome to ${name}, a powerful browser-based utility. ${description} Developed using modern web APIs, this tool provides instant utility functions directly in your browser. It helps you format inputs, calculate conversions, or edit files without installing heavier software.
    
    By running all calculations locally, ${name} guarantees that your data is kept secure on your own machine. We do not store or transmit your documents, texts, or parameters.`;
    
    features = [
      `**Client-Side Sandbox**: Processes all values locally within your browser tab, ensuring privacy and security.`,
      `**Fluid, Responsive Design**: Adapts the layouts, inputs, and previews perfectly to mobile, tablet, and desktop viewports.`,
      `**Zero Limitations**: Open, edit, or configure outputs as many times as you need, with no subscription gates or watermark issues.`,
      `**Dynamic Results**: Computes and updates outputs in real-time, displaying structural previews immediately.`
    ];
    
    useCases = [
      `**Everyday Utilities**: Format raw lists, count text frequencies, or clean strings to format templates for reports.`,
      `**Fast Format Conversions**: Transform media files, documents, or data arrays into standard file targets immediately.`,
      `**Offline Tasks**: Convert coordinates, evaluate dimensions, or format parameters without requiring active network connectivity.`
    ];
  }

  const introduction = intro + `\n\nSpecifically, this tool addresses user needs for **${kw1}**, **${kw2}**, and **${kw3}** with high efficiency. ${description} It operates as a lightweight, clean, and zero-latency sandbox designed for daily productivity.`;

  howToUse = steps ? steps : [
    {
      name: `Input Your Data or File`,
      text: `Provide the files, text payloads, or numeric settings inside the configuration box. You can drag files directly or type into the active fields.`
    },
    {
      name: `Configure Options`,
      text: `Select parameters such as format output type, conversion quality, dimensions, or target values to customize the output.`
    },
    {
      name: `Process and Review`,
      text: `The tool runs automatically or in one click. Review side-by-side previews, output weights, or logs before downloading.`
    },
    {
      name: `Save and Export`,
      text: `Click download to save the processed file locally, or copy the formatted text to save it directly to your clipboard.`
    }
  ];

  const defaultFaqs: FaqItem[] = [
    {
      question: `Is ${name} free to use?`,
      answer: `Yes, ${name} is completely free. There are no monthly fees, account signups, or usage caps. You can run as many tasks as you need.`
    },
    {
      question: `Does ${name} store my data on servers?`,
      answer: `No. We prioritize your privacy. All processing for ${kw1} and associated tasks runs 100% locally on your computer inside the browser.`
    },
    {
      question: `What are the system requirements?`,
      answer: `Any modern browser (Chrome, Firefox, Safari, Edge) running on Windows, macOS, Linux, iOS, or Android can load and run ${name}.`
    },
    {
      question: `Can I use ${name} offline?`,
      answer: `Yes, once the website page loads, the calculations run locally. You can continue using ${name} for ${kw2} even when disconnected from the internet.`
    },
    {
      question: `How does the local processing work without uploads?`,
      answer: `The tool uses modern client-side Web APIs and compiled JavaScript engines running entirely in your browser sandbox. All data modifications stay in your device's memory.`
    },
    {
      question: `Are my sensitive files and inputs secure?`,
      answer: `Absolutely. Since there are no server-side transmissions, no outside party can access, view, or store the contents of your documents or inputs.`
    },
    {
      question: `Is there a file size limit for calculations or uploads?`,
      answer: `We don't impose arbitrary size limits on local operations, but the maximum file size you can handle depends on your system's available RAM and processor.`
    },
    {
      question: `Will there be any watermarks added to my generated outputs?`,
      answer: `No. Unlike other utilities, we do not embed watermarks, branding overlays, or visual ads on any files generated using ${name}.`
    },
    {
      question: `Is my custom configuration saved or tracked?`,
      answer: `No, your options and variable parameters are transient. They are cleared when you reload the page or close the browser tab.`
    },
    {
      question: `Can I run these tools on my mobile devices?`,
      answer: `Yes, this interface is mobile-optimized. You can access ${name} and process your tasks seamlessly on any iOS or Android phone.`
    }
  ];

  let faqs = customFaqs ? [...customFaqs] : [...defaultFaqs];
  if (faqs.length < 10) {
    const existingQuestions = new Set(faqs.map(f => f.question.toLowerCase()));
    for (const defFaq of defaultFaqs) {
      if (faqs.length >= 10) break;
      if (!existingQuestions.has(defFaq.question.toLowerCase())) {
        faqs.push(defFaq);
      }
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
