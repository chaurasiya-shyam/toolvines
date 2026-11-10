import type { Tool, FaqItem, ToolHowToStep } from '@/lib/catalog/types';

export interface GeneratedToolContent {
  introduction: string;
  features: string[];
  useCases: string[];
  howToUse: ToolHowToStep[];
  faqs: FaqItem[];
}

function getDefaultHowTo(tool: Tool): ToolHowToStep[] {
  const family = tool.family;

  if (family === 'calculator' || tool.categoryId === 'calculators' || tool.categoryId === 'finance-calculators') {
    return [
      {
        name: 'Enter Baseline Inputs',
        text: 'Input your initial values, reference dates, or numerical figures into the primary calculation fields.',
      },
      {
        name: 'Configure Variables & Parameters',
        text: 'Adjust time horizons, compounding rates, unit standards, or custom constraints to explore different calculation scenarios.',
      },
      {
        name: 'Inspect Real-Time Results',
        text: 'Review the dynamically evaluated metrics, milestone breakdown tables, and computed totals updated instantly on screen.',
      },
      {
        name: 'Copy or Reference Data',
        text: 'Copy the formatted output values directly to your clipboard or use the computed figures in your financial or planning workflows.',
      },
    ];
  }

  if (family === 'developer' || tool.categoryId === 'developer-tools') {
    return [
      {
        name: 'Paste or Enter Input',
        text: 'Paste your raw code, structured JSON payload, encoded string, or query text into the interactive editor.',
      },
      {
        name: 'Select Formatting & Syntax Rules',
        text: 'Configure indentation spacing (2-space, 4-space, or tabs), transformation modes, or strict validation options.',
      },
      {
        name: 'Inspect Live Output',
        text: 'Examine the syntax-highlighted, error-checked result with instant visual feedback directly in the browser.',
      },
      {
        name: 'Copy or Export Output',
        text: 'Click copy to place the clean output on your clipboard or download it as a formatted file to your local drive.',
      },
    ];
  }

  if (family === 'image' || family === 'pdf') {
    return [
      {
        name: 'Select or Drop Files',
        text: 'Drag and drop your source files directly into the workspace; files stay securely in your local browser sandbox.',
      },
      {
        name: 'Set Optimization & Target Constraints',
        text: 'Configure output dimensions, target file weight (KB), compression level, or page ranges to fit your requirements.',
      },
      {
        name: 'Preview Output Quality',
        text: 'Inspect side-by-side visual fidelity and calculated file sizes before committing the final export.',
      },
      {
        name: 'Download Processed File',
        text: 'Click download to save the processed file directly from local memory to your device with zero server uploads.',
      },
    ];
  }

  // Generators / Document / Default
  return [
    {
      name: 'Configure Input Parameters',
      text: 'Enter your text content, seed parameters, target dimensions, or generation criteria into the workspace controls.',
    },
    {
      name: 'Adjust Options & Styling',
      text: 'Customize output modes, error tolerance levels, casing rules, or formatting parameters as needed.',
    },
    {
      name: 'Review Evaluated Result',
      text: 'Verify the live preview, character count metrics, or visual rendering updated dynamically in real time.',
    },
    {
      name: 'Export or Copy Output',
      text: 'Copy the generated result to your clipboard with one click or download the finished asset directly.',
    },
  ];
}

function getDefaultFamilyFaqs(tool: Tool): FaqItem[] {
  const name = tool.name;
  const family = tool.family;
  const categoryId = tool.categoryId;

  if (family === 'developer' || categoryId === 'developer-tools') {
    return [
      {
        question: `Does ${name} transmit my code, API keys, or tokens to an external server?`,
        answer: `Client-side utilities in ToolVines process your scripts and variables locally within your browser sandbox. For network testing tools, requests are made directly to the specified target endpoints without intermediary data harvesting.`,
      },
      {
        question: `What standards and specifications does ${name} follow?`,
        answer: `It implements standard web and developer specifications applicable to its domain, prioritizing deterministic transformations and output consistency.`,
      },
      {
        question: `What is the maximum payload size ${name} can handle?`,
        answer: `Because execution happens client-side, the payload limit is determined by your system's available browser memory (typically 50MB to 100MB+), without server timeout restrictions.`,
      },
      {
        question: `Can I use ${name} when disconnected from the internet?`,
        answer: `Yes. Once the page is loaded, the tool runs offline without an active network connection.`,
      },
      {
        question: `Does ${name} retain my history or store session data?`,
        answer: `No. All data is transient in memory and is automatically purged when you reload or close the browser tab.`,
      },
      {
        question: `Are keyboard shortcuts supported for faster workflows?`,
        answer: `Yes. Standard keyboard commands (such as Ctrl/Cmd+V to paste, Ctrl/Cmd+Enter to run, and Ctrl/Cmd+C to copy) operate natively within the editor.`,
      },
      {
        question: `Can this tool be used for commercial or enterprise codebases?`,
        answer: `Yes. ToolVines is free for personal, commercial, and enterprise development with no licensing restrictions or attribution requirements.`,
      },
      {
        question: `How does local browser formatting compare to CLI tools?`,
        answer: `Local browser execution provides instant visual preview, interactive folding, and error highlighting without requiring CLI installations like jq or prettier.`,
      },
      {
        question: `Does ${name} support dark mode and modern editor themes?`,
        answer: `Yes. The interface respects your operating system preference and provides high-contrast syntax themes for daylight and low-light environments.`,
      },
      {
        question: `Can I access ${name} from mobile or tablet devices?`,
        answer: `Yes. The interface is fully responsive, allowing you to quickly decode or inspect payloads from modern iOS and Android browsers.`,
      },
    ];
  }

  if (family === 'image') {
    return [
      {
        question: `How does ${name} compress or resize images without uploading them?`,
        answer: `It uses the HTML5 Canvas API and compiled WebAssembly decoders to manipulate pixel arrays directly in your browser's local memory.`,
      },
      {
        question: `Will compressing an image introduce visible blur or color banding?`,
        answer: `The compressor balances chroma subsampling and quantization tables to significantly reduce file weight while preserving high perceptual sharpness.`,
      },
      {
        question: `Are my personal photos or sensitive documents stored on your servers?`,
        answer: `Never. Because files are processed entirely client-side, your images never leave your computer or phone.`,
      },
      {
        question: `What image file formats are supported?`,
        answer: `Standard web formats including JPEG, PNG, WebP, AVIF, and SVG are supported for input and export.`,
      },
      {
        question: `Can I use this tool to meet government portal upload limits (like 20KB, 50KB, or 100KB)?`,
        answer: `Yes. You can specify exact target sizes or use preset profiles calibrated for SSC, UPSC, passport, and university admissions portals.`,
      },
      {
        question: `Is there a limit on image dimensions or megapixels?`,
        answer: `You can process high-resolution images up to standard camera resolutions (24MP to 50MP+), bounded only by your device's available RAM.`,
      },
      {
        question: `Does ${name} add any watermarks or branding to exported images?`,
        answer: `No. All exported images are 100% clean, watermark-free, and unaltered aside from your requested optimization settings.`,
      },
      {
        question: `Can I batch-process multiple images simultaneously?`,
        answer: `Supported batch tools process multiple files sequentially in browser memory, enabling multi-image optimization with one click.`,
      },
      {
        question: `Does compressing an image remove EXIF metadata (camera model, GPS coordinates)?`,
        answer: `Yes. To maximize file size reduction and preserve personal privacy, unnecessary EXIF metadata is stripped during compression.`,
      },
      {
        question: `Does ${name} work on iPhone and Android mobile browsers?`,
        answer: `Yes. Modern mobile browsers running WebKit and Chromium handle local canvas processing natively.`,
      },
    ];
  }

  if (family === 'pdf') {
    return [
      {
        question: `Are confidential contracts and legal documents safe in ${name}?`,
        answer: `Yes. PDFs are manipulated locally using client-side JavaScript in your browser sandbox. Documents are never uploaded to remote servers.`,
      },
      {
        question: `Will original fonts, vector sharpness, and page layouts be preserved?`,
        answer: `Yes. The engine modifies the document's internal object tree directly, retaining original font embeds, vector paths, and formatting.`,
      },
      {
        question: `Is there a file size or page count restriction?`,
        answer: `There are no artificial software caps. Processing capacity is limited only by your computer or phone's available RAM.`,
      },
      {
        question: `Can I reorder, rotate, or delete specific pages?`,
        answer: `Yes. Interactive tools provide visual thumbnail drag-and-drop to reorder, extract, or remove specific pages before exporting.`,
      },
      {
        question: `Can I merge multiple PDFs into a single continuous file?`,
        answer: `Yes. You can add multiple PDF files, arrange their sequence, and merge them into one organized document.`,
      },
      {
        question: `Are generated PDFs watermarked or branded?`,
        answer: `No. All outputs are clean and completely free of ToolVines watermarks, headers, or branding.`,
      },
      {
        question: `Can ${name} process password-protected PDF files?`,
        answer: `You can process encrypted PDFs once you provide the valid user password to unlock the document locally in your browser.`,
      },
      {
        question: `Does this work offline after loading the webpage?`,
        answer: `Yes. All PDF parsing and rendering logic is cached in the browser and executes without an active internet connection.`,
      },
      {
        question: `What is the difference between client-side PDF tools and online converters?`,
        answer: `Traditional online converters require sending your PDF to a remote cloud server. ToolVines runs entirely inside your browser, eliminating upload wait times and data leakage risks.`,
      },
      {
        question: `Is this service completely free to use?`,
        answer: `Yes. All PDF utilities on ToolVines are free with zero subscription gates, credit card requirements, or daily limits.`,
      },
    ];
  }

  if (family === 'calculator' || categoryId === 'calculators' || categoryId === 'finance-calculators') {
    return [
      {
        question: `What mathematical formulas and standards does ${name} use?`,
        answer: `Calculations adhere to recognized mathematical, actuarial, and financial standards (such as standard amortization, compound interest laws, and calendar date-counts).`,
      },
      {
        question: `Does the calculator account for leap years and calendar variations?`,
        answer: `Yes. Date and age calculations use exact calendar math, accurately handling leap years, differing month lengths, and time intervals.`,
      },
      {
        question: `Is my financial or personal information stored or tracked?`,
        answer: `No. Your figures, salaries, interest rates, or dates are processed strictly in your browser session and are cleared when you navigate away.`,
      },
      {
        question: `Can I model different scenarios and compare outcomes?`,
        answer: `Yes. Because computations are instant and real-time, you can adjust sliders and inputs continuously to test various outcomes with zero delay.`,
      },
      {
        question: `How accurate are the computed results?`,
        answer: `Calculations use double-precision floating-point arithmetic (IEEE 754) with standard rounding to ensure dependable accuracy.`,
      },
      {
        question: `Can I export or copy the calculation results?`,
        answer: `Yes. Summary cards and detailed breakdown tables can be copied directly to your clipboard or printed for documentation.`,
      },
      {
        question: `Does this calculator work on mobile devices?`,
        answer: `Yes. Responsive touch inputs and numeric keypads make it seamless to calculate values on phones and tablets.`,
      },
      {
        question: `Can I use this calculator offline?`,
        answer: `Yes. Once the page is loaded, all arithmetic and formula evaluations execute locally without internet connectivity.`,
      },
      {
        question: `Are tax rates or regulatory assumptions automatically updated?`,
        answer: `Default values reflect standard baseline benchmarks, with configurable fields so you can enter your exact local tax bracket or interest rate.`,
      },
      {
        question: `Is ${name} free with unlimited calculations?`,
        answer: `Yes. There are no daily usage limits, sign-up requirements, or hidden fees.`,
      },
    ];
  }

  // Document / Utilities / Default
  return [
    {
      question: `How does ${name} process text without sending data to servers?`,
      answer: `All string manipulation, regex matching, and character transformations execute directly in your browser's JavaScript thread.`,
    },
    {
      question: `Does this tool support international languages and special characters?`,
      answer: `Yes. It offers full UTF-8 and Unicode support for multi-lingual text, accented characters, emoji, and non-Latin scripts.`,
    },
    {
      question: `Is there a character or line limit for text operations?`,
      answer: `It can handle large text documents with tens of thousands of lines, constrained only by your device's available memory.`,
    },
    {
      question: `Does ${name} preserve original line breaks (CRLF vs LF)?`,
      answer: `Yes. Output options allow you to maintain, normalize, or convert line break conventions across Windows, macOS, and Linux formats.`,
    },
    {
      question: `Can I copy the transformed text with one click?`,
      answer: `Yes. Dedicated copy-to-clipboard buttons allow instant copying with visual confirmation.`,
    },
    {
      question: `Will my pasted content remain private?`,
      answer: `Yes. Nothing you paste is logged, transmitted, or cached on any remote server.`,
    },
    {
      question: `Does this tool work offline?`,
      answer: `Yes. Once the page has loaded, all text formatting, counting, and cleaning algorithms operate offline.`,
    },
    {
      question: `Can I use keyboard shortcuts in this workspace?`,
      answer: `Yes. Standard keyboard operations (Ctrl/Cmd+A to select all, Ctrl/Cmd+C to copy, Ctrl/Cmd+V to paste) work natively.`,
    },
    {
      question: `Are there any watermarks or added text in generated outputs?`,
      answer: `No. Your output contains only your processed text, without any promotional tags or annotations.`,
    },
    {
      question: `Is ${name} completely free to use?`,
      answer: `Yes. All text and document utilities on ToolVines are free with zero fees or usage caps.`,
    },
  ];
}

export function generateToolContent(tool: Tool): GeneratedToolContent {
  const name = tool.name;
  const description = tool.description;
  const keywords = tool.keywords && tool.keywords.length > 0 ? tool.keywords : [name.toLowerCase()];

  let intro = '';
  let features: string[] = [];
  let useCases: string[] = [];

  const kw1 = keywords[0] || name;
  const kw2 = keywords[1] || kw1;

  const customSteps = tool.howToSteps && tool.howToSteps.length > 0 ? tool.howToSteps : null;
  const customFaqs = tool.faq && tool.faq.length > 0 ? tool.faq : null;

  if (tool.family === 'pdf') {
    intro = `${name} is an offline-capable, browser-based PDF engine built on client-side WebAssembly and JavaScript primitives. ${description} Because document manipulation executes inside an isolated browser sandbox on your machine, your sensitive legal contracts, invoices, and personal paperwork are never transmitted across the network or stored on remote servers.`;

    features = [
      `**Local PDF Processing**: Handles all PDF modifications entirely in-browser, preventing unauthorized data collection or remote server uploads.`,
      `**Exact Layout Conservation**: Maintains original fonts, layout constraints, and image resolutions of the source document during edit cycles.`,
      `**Speed-Optimized Rendering**: Leverages client-side WebAssembly to render pages instantly for previewing adjustments before exporting.`,
      `**No Restrictions**: Split, merge, or convert files with no daily limits, hidden fees, or watermark additions.`,
    ];

    useCases = [
      `**Document Signoffs**: Rapidly apply visual signatures or numbering to contract PDFs before emailing clients or team members.`,
      `**Size Optimization**: Shrink large scanner PDF documents to meet target limits on email platforms or government registration portals.`,
      `**Secure Extraction**: Pull specific ranges of pages from sensitive business records without exposing file content to third-party APIs.`,
    ];
  } else if (tool.family === 'image') {
    intro = `${name} provides client-side image processing powered by browser Canvas and WebAssembly decoders. ${description} Transformations run entirely in device memory with zero upload lag, ensuring high visual clarity and total data isolation for personal photos, government portal uploads, and digital graphics.`;

    features = [
      `**Local Sandbox Canvas**: Resizes, crops, or converts files in memory using WebAssembly, ensuring maximum data privacy.`,
      `**Vibrant Format Support**: Seamlessly exports to standard formats like WebP, JPEG, and PNG with configurable quality.`,
      `**Real-Time Preview Canvas**: Displays responsive side-by-side previews of file weight and image quality as you adjust sliders.`,
      `**Completely Free Utility**: Full feature access with zero registration gates, paywalls, or watermark embeds.`,
    ];

    useCases = [
      `**Portal Submission Sizing**: Quickly adjust photo weights to stay under strict 20KB, 50KB, or 100KB limits on application systems.`,
      `**Web Performance Audit**: Optimize website assets to reduce load times, enhance responsiveness, and improve Google Core Web Vitals.`,
      `**Social Profile Resizing**: Format banners, headers, and post assets for Instagram, LinkedIn, and YouTube standard presets.`,
    ];
  } else if (tool.family === 'calculator' || tool.categoryId === 'calculators' || tool.categoryId === 'finance-calculators') {
    intro = `${name} is an interactive calculator built with standardized mathematical formulas and zero-latency client evaluation. ${description} Values update in real time as you adjust parameters, allowing you to model different financial, health, or dimensional scenarios privately without submitting data over the web.`;

    features = [
      `**Instant Value Evaluation**: Calculates metrics dynamically as you type, avoiding form submission wait times.`,
      `**Validated Formulas**: Adheres strictly to standard equations (such as US Navy body fat standards, compound interest laws, or unit scales).`,
      `**Clear Results Panel**: Displays results with structured tables, composition progress split bars, or recommendation cards.`,
      `**Mobile-Responsive Design**: Fits perfectly on phone screens, tablets, and desktops for quick calculations on the go.`,
    ];

    useCases = [
      `**Financial Projection**: Estimate compound growth returns, loan interest metrics, or tax segments to plan expenses.`,
      `**Health and Fitness Tracker**: Evaluate BMI, daily calorie requirements, or lean vs fat mass distribution to track goals.`,
      `**Unit Adjustments**: Convert dimensions between feet, meters, yards, or regional land units like bigha and acre.`,
    ];
  } else if (tool.family === 'developer' || tool.categoryId === 'developer-tools') {
    intro = `${name} is an offline-first developer utility for code inspection, encoding, and formatting. ${description} Designed for engineers and system administrators, all syntax operations, parsing routines, and transformations run inside the local JavaScript runtime, keeping production payloads, API keys, and database dumps completely private.`;

    features = [
      `**Secure Sandbox Environment**: Encodes, parses, or formats data locally without risking key/token exposure on remote servers.`,
      `**Syntax Highlighting Editor**: Features integrated text views with visual nesting, fold controls, and error checkers for structured formats.`,
      `**Instant Conversion Actions**: Converts between code syntax systems (like JSON, YAML, Base64, and Hex) with one click.`,
      `**Clipboard Integration**: Quickly copies outputs or registers text imports to speed up daily command workflows.`,
    ];

    useCases = [
      `**Token Debugging**: Decode and inspect JWT header parameters, signature states, or claim sets without exposing secrets.`,
      `**API Payload Formatting**: Prettify messy API logs, JSON payloads, or XML dumps to inspect errors or data structures.`,
      `**Asset Encoding**: Convert raw image files to Base64 strings for direct inline CSS/HTML source inclusion.`,
    ];
  } else {
    intro = `${name} is a privacy-first web utility engineered for direct, browser-level execution. ${description} Operating entirely within your local browser environment, it delivers fast, responsive transformations without requiring third-party software installation or remote server data transmission.`;

    features = [
      `**Client-Side Sandbox**: Processes all values locally within your browser tab, ensuring privacy and security.`,
      `**Fluid, Responsive Design**: Adapts the layouts, inputs, and previews perfectly to mobile, tablet, and desktop viewports.`,
      `**Zero Limitations**: Open, edit, or configure outputs as many times as you need, with no subscription gates or watermark issues.`,
      `**Dynamic Results**: Computes and updates outputs in real-time, displaying structural previews immediately.`,
    ];

    useCases = [
      `**Everyday Utilities**: Format raw lists, count text frequencies, or clean strings to format templates for reports.`,
      `**Fast Format Conversions**: Transform media files, documents, or data arrays into standard file targets immediately.`,
      `**Offline Tasks**: Convert coordinates, evaluate dimensions, or format parameters without requiring active network connectivity.`,
    ];
  }

  // Clean, human-crafted overview avoiding keyword-stuffing formulas
  const introduction = `${intro}\n\nBuilt for zero-latency execution, ${name} eliminates network round-trips by computing results directly within your device session. Whether you are running routine ${kw1.toLowerCase()} workflows or fine-tuning output parameters for ${kw2.toLowerCase()}, all data remains isolated in volatile memory with instant feedback.`;

  const howToUse = customSteps || getDefaultHowTo(tool);

  const defaultFaqs = getDefaultFamilyFaqs(tool);
  const faqs = customFaqs ? [...customFaqs] : [...defaultFaqs];
  if (faqs.length < 10) {
    const existingQuestions = new Set(faqs.map((f) => f.question.toLowerCase()));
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
    faqs,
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
