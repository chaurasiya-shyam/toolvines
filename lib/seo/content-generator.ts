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
