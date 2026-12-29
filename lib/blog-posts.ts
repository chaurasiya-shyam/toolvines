import { computeReadTime, renderMarkdownToHtml } from '@/lib/blog/markdown';

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  /** Day the post was first published, as YYYY-MM-DD. */
  date: string;
  /** Day of the last real change to the text, when there was one. */
  updated?: string;
  author: string;
  readTime: string;
  category: string;
  /** HTML made from Markdown. */
  content: string;
}

const post = (body: string, about: Omit<BlogPost, 'content' | 'readTime'>): BlogPost => ({
  ...about,
  readTime: computeReadTime(body),
  content: renderMarkdownToHtml(body),
});

/** Newest first. */
export const blogPosts: BlogPost[] = [
  post(`
A PDF is a picture of a finished page. A Word file is a list of paragraphs that flow. Turning one into the other means working out what the paragraphs were, so the result depends a lot on the PDF you start with.

## First, find out which kind of PDF you have

Open the PDF and try to select a sentence with your mouse or finger.

- **You can select the words.** The PDF holds real text. It will convert well.
- **You cannot select anything.** It is a scan: a photo of each page. The text has to be read from the photo first.
- **It asks for a password.** You need that password to convert it.

## PDF to Word

1. Open [PDF to Word](/tools/pdf-to-word) and choose the file. It starts by itself.
2. If the file is a scan, choose the language of the text and let it read the pages.
3. Look at the preview, then download the .docx file.

The file is converted in your browser. It is not uploaded.

## What to check in the Word file

| Usually fine | Look twice |
|---|---|
| Paragraphs and headings | Text in two or more columns |
| Bold, italic and colours | Tables without any lines |
| Lists and simple tables | Footnotes and page numbers |
| Photos | Unusual fonts your computer does not have |

If a scan was read, check every number, name and date against the PDF. A 1 can become a 7, and nobody will notice until it matters.

## Word to PDF

Send a PDF when the other person should read, print or sign the document, but not change it.

1. Open [Word to PDF](/tools/word-to-pdf) and choose a .docx file.
2. Check the pages on screen. This is how the PDF will look.
3. Download the PDF. The text in it can still be selected and searched.

Hindi and other Indian scripts are drawn as pictures, so they look right everywhere but cannot be selected.

## Common problems

**The Word file has an extra page.** Word measures lines a little differently from the program that made the PDF. Make the bottom margin slightly smaller.

**A font looks different.** The original font is not on your computer. Pick one that is, and apply it to the whole document.

**It is an old .doc file.** Open it in Word or Google Docs, save it as .docx, and try again.

**You only want to read the file.** You do not need to convert anything. Use the [Word Viewer](/tools/word-document-viewer) or the [PDF Viewer](/tools/pdf-viewer).
`, {
    slug: 'convert-pdf-to-word-and-back',
    title: 'How to Convert PDF to Word (and Back) Without Losing the Layout',
    excerpt: 'Which PDFs convert cleanly, what usually breaks, how to handle scans and locked files, and how to send the finished document back as a PDF.',
    date: '2026-12-30',
    author: 'ToolVines Team',
    category: 'PDF and Word',
  }),
  post(`
ToolVines 2.0 has 279 free tools for PDFs, photos, money, study, home building and code. There is no sign-up, and 250 of them do all their work on your own device.

## What is new

- **The tool comes first.** Open a page and you can start at once. The explanations are below, for when you want them.
- **PDF and Word.** [PDF to Word](/tools/pdf-to-word) and [Word to PDF](/tools/word-to-pdf) now keep headings, lists, tables and photos in place. There is also a proper [PDF Viewer](/tools/pdf-viewer) and [Word Viewer](/tools/word-document-viewer).
- **A better PDF compressor.** The [PDF compressor](/tools/pdf-compressor) makes the photos inside a PDF smaller and keeps the text sharp. You can also give it a size limit.
- **Search that forgives mistakes.** Press Ctrl+K, or tap the search box, and type what you want to do. Small spelling mistakes are fine.
- **A clear note about your data.** Every tool says whether your input stays on your device or is sent to a service, such as our AI provider.
- **Write for our blog.** Anyone can [send in an article](/write-for-us). We read each one before it goes live.

## What we removed

We took out tools that repeated another tool, or were not good enough to trust. Old links still work and lead to the best match.

## Good places to start

- [Merge PDF files](/tools/pdf-merger) without uploading them
- [Make a photo smaller](/tools/image-compressor) for a form or an email
- [Work out a loan EMI](/tools/emi-calculator) and see the total interest
- [Format JSON](/tools/json-formatter) and find the line with the error

Something missing or not working? Use the feedback button on any page. We read every message.
`, {
    slug: 'toolvines-2-0',
    title: 'ToolVines 2.0: Fewer Tools, Done Properly',
    excerpt: 'We removed the weak tools, rebuilt the ones people use most, and put the tool itself at the top of every page.',
    date: '2026-12-23',
    updated: '2026-12-30',
    author: 'ToolVines Team',
    category: 'News',
  }),
  post(`
Forms and offices often want one PDF, but your papers are in five. Joining them takes about a minute.

## Merge PDFs in three steps

1. Open the [PDF Merger](/tools/pdf-merger) and choose all the files at once. Hold Ctrl (or Cmd on a Mac) to pick several.
2. Drag them into the order you want. The first file in the list becomes the first pages.
3. Download the joined PDF.

The files are joined in your browser. They are not uploaded, and nothing is added to the pages.

## Before you join

**Name the files 01, 02, 03.** They will arrive in the right order, and you will not have to drag anything.

**Take out what is not needed.** Use the [PDF Page Extractor](/tools/pdf-page-extractor) to keep only some pages, or the [PDF Page Remover](/tools/pdf-page-remover) to drop a few.

**Turn sideways pages.** Scans often come out rotated. The [PDF Rotator](/tools/pdf-rotator) fixes them.

**Unlock protected files.** A PDF with a password cannot be joined until you [unlock it](/tools/pdf-unlocker) with that password.

## Your papers are photos, not PDFs

Use [Image to PDF](/tools/image-to-pdf). It puts each photo on its own page and gives you one PDF, so there is no need to merge.

## The joined file is too big

Joining adds the sizes together: five scans of 2 MB make a PDF of about 10 MB. Gmail, for example, limits attachments to 25 MB, and many forms allow 1 MB or less. Run the result through the [PDF Compressor](/tools/pdf-compressor) and choose "Under a size I choose".

Join first and compress last. Compressing every file and then compressing the result again only makes the photos worse.

## What joining can change

A digital signature stops being valid when a PDF is joined with another, because the signature protects the original file. Keep the signed original and send it separately if the signature matters.
`, {
    slug: 'how-to-merge-pdf-files-online-free',
    title: 'How to Merge PDF Files for Free, in the Right Order',
    excerpt: 'Join PDFs without an account or a watermark, keep the pages in order, and fix the size if the result is too big to email.',
    date: '2026-08-10',
    updated: '2026-12-30',
    author: 'ToolVines Team',
    category: 'PDF and Word',
  }),
  post(`
"File size must be between 20 KB and 50 KB." A phone photo is often 3,000 KB or more. The trick is not to squeeze harder. It is to make the photo smaller first.

## Why width and height matter more than quality

A phone photo can be 4,000 pixels wide. A form shows it a few hundred pixels wide. If you keep all those pixels and force the file down to 50 KB, the photo turns blocky. If you first make it 400 pixels wide, 50 KB is plenty and it still looks sharp.

## Do it in one go

1. Open [Compress a photo to 50 KB](/compress-image-to/50kb), or the page for [20 KB](/compress-image-to/20kb) or [100 KB](/compress-image-to/100kb).
2. Choose your photo.
3. Download the result and look at it at full size before you upload it.

## When the form also asks for an exact width and height

Read the form's notice first. As an example, bank exams run by IBPS have asked for a photo of 200 × 230 pixels between 20 and 50 KB, and a signature of 140 × 60 pixels between 10 and 20 KB. Rules change, so always use the numbers in this year's notice.

1. Crop the photo to the right shape with the [Image Cropper](/tools/image-cropper).
2. Set the exact pixels with the [Image Resizer](/tools/image-resizer).
3. Bring it under the limit with the [Image Compressor](/tools/image-compressor).

## Why a form still says no

- **Too small.** Some forms have a lower limit as well. Use a slightly larger photo.
- **Wrong type.** Most forms want JPG. A PNG or an iPhone HEIC photo is refused, even at the right size.
- **1 KB is counted two ways.** Some systems use 1,000 bytes and others 1,024. Aim a little under the limit and both will accept it.
- **Strange file name.** Use plain letters, like \`photo.jpg\`.

## Signatures

Sign with a dark pen on white paper, photograph it in daylight, and crop close to the ink. A close crop looks better at 10 KB than a wide one at 50 KB.
`, {
    slug: 'how-to-compress-image-to-20kb-50kb-100kb',
    title: 'How to Get a Photo Under 20 KB, 50 KB or 100 KB for a Form',
    excerpt: 'Why online forms reject your photo, and how to reach a small size limit while your face and signature stay clear.',
    date: '2026-08-09',
    updated: '2026-12-30',
    author: 'ToolVines Team',
    category: 'Photos',
  }),
  post(`
You need to send a document, and all you have is a phone. A few good photos and one PDF are enough.

## Take photos that look like scans

- Lay the paper on something darker than the paper.
- Stand near a window and switch the flash off. Flash leaves a white spot.
- Hold the phone flat above the page, so all four corners are straight.
- Tap the text on screen so the camera focuses on it.

## Make the PDF

1. Open [Image to PDF](/tools/image-to-pdf) in any browser. You do not need an app.
2. Choose all the photos. JPG, PNG and WebP work.
3. Put the pages in order.
4. Download the PDF.

Everything happens in your browser. Your papers are not uploaded.

**On an iPhone** the PDF goes to the Files app, in Downloads. **On Android** look in Downloads in the Files app.

## Which page size?

Choose A4 if somebody will print it. Choose a page that fits the photo if it will only be read on screen, because then there are no white borders.

## The PDF is too big

Six photos can easily make 20 MB. Run it through the [PDF Compressor](/tools/pdf-compressor). For a page of text, the "Recommended" setting is hard to tell from the original.

## Do you need the text, too?

A PDF made of photos cannot be searched or copied from. If you need the words, use the [PDF text reader](/tools/pdf-ocr-tool), or go straight to an editable file with [PDF to Word](/tools/pdf-to-word).

## Already have some pages as a PDF?

Make a PDF from the photos, then [merge the two](/tools/pdf-merger).
`, {
    slug: 'how-to-convert-jpg-to-pdf-free',
    title: 'How to Turn Photos into One PDF on a Phone or Computer',
    excerpt: 'Photograph a document properly, put every page in one PDF, and keep the file small enough to send.',
    date: '2026-08-08',
    updated: '2026-12-30',
    author: 'ToolVines Team',
    category: 'PDF and Word',
  }),
  post(`
We make PDF tools, so we are not neutral. These six questions work for any site, including ours.

## Six questions to ask

1. **Does the file leave your device?** Many sites send your PDF to their computers and promise to delete it later. Others do the work inside your browser. For a bank statement or an ID card, that difference matters. Here is [how to check it yourself](/blog/privacy-first-browser-based-processing).
2. **What is the limit?** Look for "2 files a day" or "up to 5 MB" before you spend time on it.
3. **Does it add a watermark?** Some sites tell you only after you download.
4. **Does it ask for an account at the end?** A tool that shows the sign-up box after the work is done is not really free.
5. **Does the text stay text?** After compressing, try to select a sentence. If you cannot, the tool turned your pages into pictures.
6. **Does it work on a phone?** Try it once before you need it.

## Which tool for which job

| You want to | Use |
|---|---|
| Join several PDFs | [PDF Merger](/tools/pdf-merger) |
| Keep only some pages | [PDF Page Extractor](/tools/pdf-page-extractor) |
| Make it small enough to send | [PDF Compressor](/tools/pdf-compressor) |
| Change the words | [PDF to Word](/tools/pdf-to-word) |
| Send photos as one file | [Image to PDF](/tools/image-to-pdf) |
| Sign it | [PDF Signer](/tools/pdf-signer) |
| Add a password | [PDF Protector](/tools/pdf-protector) |
| Remove a password you know | [PDF Unlocker](/tools/pdf-unlocker) |

## When a paid program is worth it

Browser tools are good at one job at a time. Pay for a full PDF program if you edit text inside PDFs every day, need certified digital signatures, prepare files for a print shop, or handle hundreds of files at once.

## You may already have one

- **Mac:** Preview can join, reorder, sign and lock PDFs.
- **Windows, Android and iPhone:** "Print" and then "Save as PDF" turns almost anything into a PDF.
`, {
    slug: 'best-free-pdf-tools-online-2026',
    title: 'How to Choose a Free PDF Tool in 2026',
    excerpt: 'Six questions that show whether a "free" PDF site is really free and safe for your papers, and which tool fits which job.',
    date: '2026-08-07',
    updated: '2026-12-30',
    author: 'ToolVines Team',
    category: 'PDF and Word',
  }),
  post(`
Most blurry photos come from one mistake: making a small photo bigger. Start from the largest copy you have and only ever go down.

## Resize a photo

1. Open the [Image Resizer](/tools/image-resizer) and choose a photo.
2. Type the width. Leave the height linked, so faces do not stretch.
3. Download it. Your original stays as it was.

If the shape is wrong as well, [crop it](/tools/image-cropper) first. Forcing a wide photo into a square squashes everyone in it.

## Pixels, centimetres and DPI

A screen only cares about pixels. A printer needs to know how many pixels go into each inch, and that is DPI.

**Pixels = centimetres ÷ 2.54 × DPI**

A 3.5 × 4.5 cm photo at 300 DPI is 413 × 531 pixels. Changing only the DPI number in a file does not add any detail.

## Useful sizes

| For | Size in pixels |
|---|---|
| Passport-style photo, 3.5 × 4.5 cm, printed | 413 × 531 |
| Instagram post, upright | 1080 × 1350 |
| YouTube thumbnail | 1280 × 720 |
| Link preview for a web page | 1200 × 630 |
| Full-width photo on a website | 1920 wide |
| A4 page, printed at 300 DPI | 2480 × 3508 |

For social networks, the [Social Media Resizer](/tools/social-media-resizer) has the sizes ready.

## When you must go bigger

An [upscaler](/tools/image-upscaler) can make edges cleaner, but it guesses what is missing. It is fine for a poster, and wrong for an ID photo or for evidence.

## Resizing and compressing are different

Resizing changes how many pixels there are. Compressing changes how carefully they are stored. To reach a size in KB, resize first and then [compress](/tools/image-compressor).
`, {
    slug: 'how-to-resize-image-online-free',
    title: 'How to Resize a Photo Without Making It Blurry',
    excerpt: 'What pixels, centimetres and DPI really mean, which sizes to use for common jobs, and why making a photo bigger never adds detail.',
    date: '2026-08-06',
    updated: '2026-12-30',
    author: 'ToolVines Team',
    category: 'Photos',
  }),
  post(`
The same picture can be 90 KB or 900 KB, and look identical. The difference is often only the format.

## Three rules

1. **A photo:** JPG if you are sending it to someone, WebP if it is for a website.
2. **A screenshot, logo or anything with text:** PNG.
3. **A logo that must look sharp at every size:** SVG.

## The formats side by side

| Format | Good for | Weak point |
|---|---|---|
| JPG | Photos. Opens everywhere | Smudges sharp edges and text. No see-through background |
| PNG | Screenshots, logos, see-through backgrounds | Photos become very large |
| WebP | Websites. Smaller than JPG at the same quality | A few forms and older programs refuse it |
| AVIF | Websites that want the smallest files | Slow to make. Not accepted by many forms |
| HEIC | iPhone storage | Many websites and Windows programs cannot open it |
| SVG | Logos and icons | Cannot hold a photo |

## Why a screenshot looks bad as JPG

JPG works by simplifying small details that our eyes hardly notice in a photo. Around letters those same details are exactly what we look at, so you see grey dots near the text. PNG keeps every pixel.

## Saving again and again

Every time a JPG is edited and saved, a little quality is lost. Keep the original, and make each new version from it. Turning a JPG into a PNG does not bring the lost detail back. It only makes the file larger.

## For your own website

- Make the picture as wide as it will be shown, and no wider. For sharp screens, use twice that.
- Use WebP, with JPG as the spare for old browsers.
- Give each picture a width and height in the page, so the text does not jump while it loads.

## Change a format

The [Universal Image Converter](/tools/universal-image-converter) handles all of these in your browser, and the [Image Compressor](/tools/image-compressor) brings the result down to the size you need.
`, {
    slug: 'mastering-image-compression-and-scaling',
    title: 'JPG, PNG, WebP or AVIF: Which One Should You Use?',
    excerpt: 'A plain guide to picking the right picture format, with one table and three rules you can remember.',
    date: '2026-07-20',
    updated: '2026-12-30',
    author: 'Neelam Chaurasiya',
    category: 'Photos',
  }),
  post(`
A photo of a page has no letters in it, only dots. OCR, short for optical character recognition, looks at the dots and decides which letters they form.

## Copy the text

- **From a photo or screenshot:** open [Image to Text](/tools/image-to-text), choose the picture and the language, and copy the result.
- **From a scanned PDF:** use the [PDF text reader](/tools/pdf-ocr-tool).
- **Into a Word file:** use [PDF to Word](/tools/pdf-to-word) and choose to read the scan.

The first time you use a language, your browser downloads its reading data. The photo itself is read on your device and is not uploaded.

## What it reads well, and what it does not

| Good | Poor |
|---|---|
| Printed books and letters | Handwriting |
| Clear screenshots | Curved or creased paper |
| Black text on white | Text over a photo |
| One language, chosen correctly | The wrong language setting |

## Get a better result

1. **Pick the right language.** English settings cannot read Hindi, whatever the quality.
2. **Fill the photo with the text.** Move closer and leave the table out.
3. **Keep it straight.** Lines that run downhill are read badly.
4. **Use even light.** A shadow across the page is seen as ink.
5. **Crop first.** Remove borders, stamps and pictures.

## How it works, in short

The program first finds blocks, then lines, then words. A small trained network then reads each line from left to right and picks the most likely letters, using what it has learned about the language. This is why it reads "the" correctly even when one letter is smudged, and also why it can turn an unusual name into a common word.

## Always check these

Numbers, dates, account numbers, names and email addresses. The mix-ups are nearly always the same: 0 and O, 1 and l, 5 and S, 8 and B.
`, {
    slug: 'how-optical-character-recognition-works-in-the-browser',
    title: 'How to Copy Text from a Photo or a Scan',
    excerpt: 'What text recognition (OCR) reads well, what it gets wrong, and how to take a photo that needs fewer corrections.',
    date: '2026-07-15',
    updated: '2026-12-30',
    author: 'Shyam Chaurasiya',
    category: 'Guides',
  }),
  post(`
Your labels are in COCO, and the training script wants YOLO. The conversion is simple arithmetic, but a small slip gives you a model that trains without an error and detects nothing.

## The same box in three formats

Take an image of 1000 × 500 pixels with a box that starts at (200, 100) and is 300 wide and 200 high.

**COCO** is one JSON file for the whole set. A box is \`[x, y, width, height]\` in pixels, from the top left corner:

\`\`\`json
{ "image_id": 1, "category_id": 3, "bbox": [200, 100, 300, 200] }
\`\`\`

**YOLO** has one text file for each image. A line holds the class, then the **centre** of the box and its size, as parts of the image from 0 to 1:

\`\`\`text
2 0.35 0.4 0.3 0.4
\`\`\`

**LabelMe** has one JSON file for each image, with corner points in pixels:

\`\`\`json
{ "label": "car", "shape_type": "rectangle", "points": [[200, 100], [500, 300]] }
\`\`\`

## Four mistakes that give no error

1. **Corner or centre.** Using COCO's corner as YOLO's centre moves every box up and to the left.
2. **Class numbers.** YOLO counts from 0. COCO category numbers often start at 1 and may have gaps, so \`3\` above became \`2\`.
3. **Width and height swapped.** Photos with a rotation note in their EXIF data are the usual cause: the labelling tool sees the photo upright, and the script does not.
4. **Missing files.** For YOLO, an image without objects should have an empty text file, or no file, depending on your trainer. Check which.

## Convert and check

- [COCO to YOLO](/tools/coco-to-yolo) and [YOLO to COCO](/tools/yolo-to-coco)
- [LabelMe to YOLO](/tools/labelme-to-yolo) and [YOLO to LabelMe](/tools/yolo-to-labelme)
- Then run the [YOLO Validator](/tools/yolo-validator) or [COCO Validator](/tools/coco-validator). They find numbers outside 0 to 1, unknown classes and labels that point to a missing image.

## Look at ten images before you train

Open ten random images in the [labelling tool](/tools/annotation-viewer) with their converted labels. If the boxes sit on the objects, the arithmetic is right. This takes two minutes and can save a night of training.

All of these run in your browser, so images you may not share stay with you.
`, {
    slug: 'browser-based-image-annotation-machine-learning',
    title: 'YOLO, COCO and LabelMe: Moving Image Labels Between Formats',
    excerpt: 'How the three common label formats store a box, how to convert between them, and the mistakes that quietly ruin a training run.',
    date: '2026-07-01',
    updated: '2026-12-30',
    author: 'Shyam Chaurasiya',
    category: 'Developers',
  }),
  post(`
A PDF site can work in two ways. It can send your file to its own computer, change it there and send it back. Or it can send you a small program that does the work inside your browser. Both look the same on screen.

For a menu it makes no difference. For a passport, a salary slip or a medical report, it does.

## Test 1: Switch off the internet

1. Open the tool and use it once with a file that is not private. This lets the page load everything it needs.
2. Switch off Wi-Fi and mobile data.
3. Use it again with another file.

If it still works, the job is done on your device. If it fails, the file probably has to travel. A few honest tools fail as well, because they fetch a part only when it is needed, so use the second test to be sure.

## Test 2: Watch what is sent

On a computer, in Chrome, Edge or Firefox:

1. Press F12 and open the **Network** tab.
2. Choose a large file in the tool, for example 10 MB.
3. Watch the list. If a request of about 10 MB goes out, your file was uploaded.

## When uploading is normal

Some jobs cannot be done on a phone or laptop. AI writing tools, for example, need a large computer. That is fine if the site says so clearly before you start.

## What we do

On ToolVines, each tool says near the top what happens to your data. Our PDF and photo tools work on your device. Our AI tools send your text to an AI provider, and say so. Please test us in the same way.

## Before you upload anything private

- Read how long the site keeps files, and whether you can delete them.
- Remove what is not needed. A [cropped photo](/tools/image-cropper) or [a single page](/tools/pdf-page-extractor) says less than the whole document.
- Hide numbers with a [solid box](/tools/annotate-image). Blur can sometimes be undone.
- Photos can carry the place where they were taken. Check with the [EXIF Viewer](/tools/exif-viewer).
`, {
    slug: 'privacy-first-browser-based-processing',
    title: 'How to Tell if a Website Uploads Your File',
    excerpt: 'Two quick tests, no technical knowledge needed, that show whether a PDF or photo tool sends your file away.',
    date: '2026-06-20',
    updated: '2026-12-30',
    author: 'Shyam Chaurasiya',
    category: 'Privacy',
  }),
  post(`
Your age in years is simple. Ask for years, months **and days**, and two good calculators can disagree. Usually neither is broken.

## Months are not equal

Someone born on 31 January turns one month old on… which day? February has no 31st. Some calculators say 28 February, others 1 March, and everything after that is a few days apart.

Our [Age Calculator](/tools/age-calculator) counts full years first, then full months, then the days left over.

## Born on 29 February

In a normal year there is no 29 February. For everyday use people celebrate on 28 February or 1 March. For legal age, the answer depends on the country's law, so do not rely on a calculator for that.

## The time zone mistake

This one really is a bug, and it is common. A program reads "15 August 2000" as midnight in London. For someone in New York it is still the evening of the 14th, so the program shows a birthday one day early.

For developers, this is the line to look for:

\`\`\`js
new Date("2000-08-15").getDate(); // 14 in New York, 15 in Delhi
\`\`\`

A date in this form is read as UTC, and then shown in local time. The reverse mistake hits India: local midnight written with \`toISOString()\` gives the day before. Keep a birthday as year, month and day, and never as a moment in time.

## How to check a calculator

Try these. The dates are chosen to catch mistakes.

| Born | On this date | Correct age |
|---|---|---|
| 1 Jan 2000 | 31 Dec 2025 | 25 years, 11 months, 30 days |
| 15 Aug 2000 | 15 Aug 2025 | Exactly 25 years |
| 15 Aug 2000 | 14 Aug 2025 | 24 years, 11 months, 30 days |

## For forms

Exam and job forms ask for your age on a fixed date, not today. Set that date in the calculator, and copy the birth date from your certificate rather than from memory.
`, {
    slug: 'handling-timezone-shifts-in-age-calculators',
    title: 'Why Two Age Calculators Can Give Different Answers',
    excerpt: 'Leap days, months of different lengths and time zones: the small choices behind a simple question, with examples you can check.',
    date: '2026-06-08',
    updated: '2026-12-30',
    author: 'Shyam Chaurasiya',
    category: 'Guides',
  }),
];

export function getPostBySlug(slug: string): BlogPost | undefined {
  return blogPosts.find((p) => p.slug === slug);
}
