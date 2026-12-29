import type { ToolGuideMap } from './types';

export const filesCodeTimeGuides: ToolGuideMap = {
  "image-resizer": { how: "Type a width or height in pixels and the other side follows, so the picture keeps its shape. If a form asks for a file size instead, set a limit in KB and the quality is lowered only as far as needed.", faq: [
    ["Will my photo become blurry?", "Making it smaller keeps it sharp. Making it larger stretches the pixels you have, so it will look softer. Start from the largest copy you own."],
    ["How many pixels is a passport photo?", "At 300 DPI, a 35 × 45 mm photo is 413 × 531 pixels and a 2 × 2 inch photo is 600 × 600. Always check the size stated on your form."]] },
  "social-media-resizer": { how: "Each network crops pictures to its own shape. Pick the network and type of post, move the crop box over the part you want to keep, and download a copy at that exact size.", faq: [
    ["Which size works on most networks?", "A 1080 × 1350 portrait works in the Instagram, Facebook and LinkedIn feeds and takes up the most room on a phone."],
    ["Why does my picture look worse after posting?", "Networks compress uploads. Starting at the exact size they use means they change it less."]] },
  "instagram-resizer": { how: "Choose a shape, place your photo inside it and save. Instagram shows feed posts up to 1080 pixels wide: 1080 × 1080 for a square, 1080 × 1350 for portrait and 1080 × 1920 for Stories and Reels.", faq: [
    ["What happens to posts in my profile grid?", "The grid shows a taller preview than it used to and crops the edges, so keep faces and text near the centre."],
    ["Can I post without cropping?", "Yes. Place the whole photo on a plain or blurred background in the shape you need."]] },
  "facebook-resizer": { how: "Choose the place your picture will appear. A page cover shows at 851 × 315 on a computer, a shared photo works well at 1080 × 1350 or 1200 × 630, and an event cover is 1920 × 1005.", faq: [
    ["Why is my cover photo cut on phones?", "Phones show a taller, narrower part of the cover. Keep words and faces in the middle."],
    ["PNG or JPG for Facebook?", "Use PNG for logos and text, and JPG for photos."]] },
  "youtube-resizer": { how: "Thumbnails are 1280 × 720 and must be under 2 MB. Channel banners are 2560 × 1440, but phones show only a strip in the middle, so keep your name inside the central 1235 × 338 area.", faq: [
    ["Why is my banner cut off?", "Televisions show the whole picture, computers a wide strip and phones the smallest part. Only the centre is safe everywhere."],
    ["What size is the channel picture?", "800 × 800 pixels. It appears as a circle, so leave space at the corners."]] },
  "linkedin-resizer": { how: "Pick a profile background (1584 × 396), a profile photo (400 × 400 or larger) or a feed picture (1200 × 627, or 1080 × 1350 for portrait), then place the crop and download.", faq: [
    ["Which part of the background is hidden?", "Your profile photo covers the lower left. Put text on the right side."],
    ["What makes a good profile photo?", "Your face should fill about 60% of the frame, with a plain background and even light."]] },
  "twitter-resizer": { how: "X uses 1500 × 500 for the header, 400 × 400 for the profile picture and 1600 × 900 for a post that shows without cropping. Choose one, move the crop and save.", faq: [
    ["Why does my header look cropped?", "The profile picture covers part of the lower left, and the edges change with screen size. Keep the main subject in the middle."],
    ["What is the largest file I can post?", "5 MB for photos from a phone and up to 15 MB on the web."]] },
  "image-compressor": { how: "Lowering JPG quality removes small details the eye hardly notices. Between 75% and 85% most photos look the same but take a third of the space. Compare the two versions before you save.", faq: [
    ["Why is my PNG still large?", "PNG keeps every pixel exactly. For photos, save as JPG or WebP. Keep PNG for logos, screenshots and transparent pictures."],
    ["Can I compress a picture again and again?", "Each save loses a little more detail. Go back to the original instead."]] },
  "image-cropper": { how: "Drag the corners of the box over your picture, or lock a shape such as 1:1, 4:3 or 16:9. Only the part inside the box is saved, at its full original detail.", faq: [
    ["Does cropping lower quality?", "No. The remaining pixels stay the same, but there are fewer of them, so a tight crop may look soft when printed large."],
    ["Can I cut something out in a different shape?", "The crop is always a rectangle. For a plain background, use the background remover afterwards."]] },
  "image-rotator": { how: "Turn a picture by 90 degrees or mirror it left to right or top to bottom, then save the new copy.", faq: [
    ["Why does my photo look right on my phone but sideways elsewhere?", "Phones save a note saying which way is up instead of turning the pixels, and some programs ignore it. Saving a rotated copy fixes it for good."],
    ["What is mirroring good for?", "It fixes selfies in which text reads backwards."]] },
  "annotate-image": { how: "Marks sit above your picture until you save, so you can move or remove them. When you download, they are painted into the picture. Blur swaps an area for large squares, and Hide replaces it with one flat colour.", faq: [
    ["Why is Hide safer than Blur?", "Blur keeps a rough average of the colours, which can hint at short numbers. A solid block keeps nothing."],
    ["Can I mark up a long phone screenshot?", "Yes. Press the zoom button and scroll inside the picture area to reach small text."]] },
  "image-watermark-tool": { how: "Add text or a logo on top of your photo and choose its size, place and transparency. About 30% to 50% transparency can be seen without spoiling the picture.", faq: [
    ["Where should a watermark go?", "A corner looks clean but is easy to crop off. Across the main subject is harder to remove."],
    ["Does a watermark give me copyright?", "In most countries you own the copyright as soon as you take the photo. The mark tells people whose it is."]] },
  "image-background-remover": { how: "Click the background colour and every pixel close to that colour becomes transparent. Raise the tolerance if a shadow remains, and lower it if parts of the subject vanish.", faq: [
    ["Can it cut a person out of a busy photo?", "No. It matches colours and does not recognise people or objects. It works on plain walls, white product photos, logos and green screens."],
    ["Why did white parts of my product disappear?", "They match the background colour. Lower the tolerance, or take the photo on a different colour."]] },
  "image-metadata-viewer": { how: "The page opens your picture and reports its pixel size, type, file size, shape and megapixels. It also works out how large you can print it at 300 DPI: pixels / 300 = inches.", faq: [
    ["How large can I print a 12-megapixel photo?", "A 4000 × 3000 photo prints at about 13 × 10 inches at 300 DPI. Posters seen from further away look fine at 150 DPI."],
    ["Where are the camera and location details?", "Those are EXIF data. Open the EXIF viewer to see them."]] },
  "exif-viewer": { how: "Cameras store notes inside JPG files: the camera, lens, shutter speed, ISO, date and sometimes the exact place. This page reads and lists them.", faq: [
    ["Why does my photo show no data?", "WhatsApp, Instagram and most other apps remove it when you send or post. Use the original file from the camera or phone."],
    ["Is it risky to share a photo with GPS data?", "It can show where you live. Turn off location in the camera settings, or save a new copy without the data before sharing."]] },
  "color-palette-extractor": { how: "The tool groups similar pixels in your picture and shows the average colour of the largest groups as HEX codes. Click a colour to copy it.", faq: [
    ["Why is the colour I want missing?", "Small details cover too few pixels to form a group. Crop the picture closer to that colour and try again."],
    ["How do I use the palette in a design?", "Use one colour for about 60% of the space, a second for 30% and the brightest for 10%. Check that text can still be read on them."]] },
  "qr-code-generator": { how: "Your link or text is written into the pattern itself. Nothing has to be looked up later, so the code never expires and works as long as the link does. Shorter links make simpler codes that scan faster.", faq: [
    ["How small can I print it?", "At least 2 × 2 cm for something held in the hand. For a poster, make it about one tenth of the distance people will scan from."],
    ["Can I change the link after printing?", "No. If the address may change, point the code at a page you control and redirect it from there."],
    ["Which colours are safe?", "A dark code on a light background, with a clear margin around it. Reversed or pale colours often fail."]] },
  "qr-code-scanner": { how: "Point your camera at a code or upload a screenshot. The page finds the three corner squares, reads the pattern and shows the text before you open anything.", faq: [
    ["Is it safe to scan any QR code?", "Reading one is safe, but opening an unknown link may not be. Check the address first, and never enter a UPI PIN to receive money."],
    ["Why will my code not scan?", "Try more light, hold the camera steady at 15 to 30 cm and avoid shine. For a picture, use a sharper or larger copy."]] },
  "barcode-generator": { how: "Choose a type and enter the number. EAN-13 and UPC-A end with a check digit worked out from the others, so scanners can spot mistakes. Code 128 also takes letters. The label is saved as a sharp SVG.", faq: [
    ["Can I use these barcodes on products in shops?", "You can print them, but the number must be yours. Shops and marketplaces need a number issued by GS1."],
    ["Which type should I choose?", "EAN-13 for retail in India and Europe, UPC-A in the US and Canada, and Code 128 for stock, parcels and tickets."]] },
  "screenshot-mockup-suite": { how: "Drop in a screenshot, put it inside a phone, laptop or browser frame, choose a background and save a clean picture for an app store, a slide or a post.", faq: [
    ["How do I keep the result sharp?", "Take the screenshot at full size on the device and export at 2x. Enlarging a small screenshot makes the text soft."],
    ["What should I hide first?", "Names, emails, phone numbers, account numbers and open tabs. Blur or remove them before you share."]] },
  "image-diff-viewer": { how: "Two pictures are placed on top of each other and compared pixel by pixel. Changed areas are highlighted and a match percentage is shown. You can also slide or fade between the two.", faq: [
    ["Why are there differences when both look the same?", "JPG compression changes pixels slightly. Compare PNG files, or raise the tolerance."],
    ["Must both pictures be the same size?", "For a useful result, yes. A shift of even one pixel makes every edge look changed."]] },
  "pdf-merger": { how: "Add your files, drag them into the right order and join them. Pages are copied as they are, so text stays sharp and can still be selected.", faq: [
    ["Why is the merged file so large?", "It is the total of all the files. Run the PDF compressor afterwards if a form has a size limit."],
    ["Can I join a file that has a password?", "Remove the password first with the PDF unlocker, then add the file here."]] },
  "pdf-page-extractor": { how: "Type the pages you need, such as 1-5, 8, 12-15, and download a new PDF with only those pages. The original file is not changed.", faq: [
    ["Why do the page numbers not match the document?", "The tool counts from the first page of the file. A book with a cover and contents may print \"1\" on the fifth page."],
    ["Extract or split: which one do I need?", "Extract gives one file with chosen pages. Split cuts the whole document into several files."]] },
  "image-to-pdf": { how: "Every picture becomes one page. Add JPG, PNG or WebP files, put them in order and choose whether each fills the page or keeps a margin.", faq: [
    ["How do I make a clean scan with my phone?", "Lay the paper flat in even light, hold the phone directly above it and crop the edges before adding the photo here."],
    ["How do I keep the file small enough for a form?", "Make the photos about 1500 pixels wide first. That is still easy to read and much smaller."]] },
  "pdf-to-images": { how: "Each page is drawn at the resolution you choose and saved as a picture. 150 DPI suits screens and 300 DPI suits printing. Many pages can be downloaded together as a ZIP.", faq: [
    ["JPG or PNG?", "JPG is smaller and good for scanned pages. PNG keeps small text and lines cleaner."],
    ["Can I still select the text?", "No. The page becomes a picture. To get the words, use PDF to Word or the OCR tool."]] },
  "pdf-compressor": { how: "Most of a large PDF is pictures. The tool lowers their resolution and saves them again. A scanned file can shrink a lot, while a PDF made only of text is already small and will hardly change.", faq: [
    ["Will the text get blurry?", "Real text stays sharp. In a scan the text is part of a picture, so check small print after compressing."],
    ["How do I get under a limit such as 200 KB?", "Try the strongest setting. If it is still too big, remove pages you do not need or scan again in black and white."]] },
  "pdf-splitter": { how: "Cut a PDF into single pages or into ranges such as 1-3, 4-10. Each part is saved as its own PDF, and several parts come in one ZIP file.", faq: [
    ["Does splitting lower the quality?", "No. Pages are copied exactly."],
    ["Why are the parts together larger than the original?", "Fonts and logos shared by all pages are copied into every part."]] },
  "pdf-rotator": { how: "Choose one page or all of them and turn them by 90, 180 or 270 degrees. The turn is saved in the file, so every reader and printer shows it the same way.", faq: [
    ["I rotated a PDF in my reader and it went back. Why?", "Most readers turn only the view. This tool saves the change in a new file."],
    ["Can I straighten a page that is slightly crooked?", "No, only quarter turns. For a tilted scan, scan again or straighten the photo first."]] },
  "pdf-page-remover": { how: "Pick the pages you do not want and download the PDF without them. The remaining pages keep their text, links and quality.", faq: [
    ["Is the removed page really gone?", "The page is left out of the new file. Your original still has it, so send the new copy."],
    ["Can I hide only one line on a page?", "Not with this tool. A black box drawn over text can often be lifted off, so sensitive lines need proper redaction."]] },
  "pdf-unlocker": { how: "Enter the password once. The tool opens the file with it and saves a copy that needs no password. This is handy for bank statements and payslips that you open often.", faq: [
    ["Can it open a PDF if I forgot the password?", "No. The password is needed to read the file, and this tool does not guess passwords. Ask the sender. Many banks use a mix of your name and date of birth."],
    ["What if the PDF opens but will not print or copy?", "That is a permission lock, not an opening password. The tool can usually save a copy without it. Only do this for files you are allowed to change."]] },
  "pdf-protector": { how: "Your PDF is scrambled with the password you choose. Without it, the contents cannot be read in any PDF reader.", faq: [
    ["What makes a good password?", "At least 12 characters. Three or four unrelated words are strong and easy to remember. Send it by a different route than the file."],
    ["What if I forget it?", "Nobody can recover it, including us. Keep the original file somewhere safe."]] },
  "pdf-watermark-tool": { how: "Write a word such as DRAFT or COPY, or add a logo, and it is stamped on every page. Set the angle, size and transparency so the text below can still be read.", faq: [
    ["Can someone remove the watermark?", "A skilled person can. It discourages copying but does not lock the file."],
    ["What should I write on an ID copy?", "The purpose and date, such as \"For bank KYC only, 12 May 2026\". That makes the copy hard to misuse."]] },
  "pdf-page-numbering": { how: "Choose a corner or the centre, a style and the first number, and the numbers are printed on each page of a new copy.", faq: [
    ["Can I skip the cover page?", "Set the range to start at page 2, and set the first number to 1 if you want counting to begin there."],
    ["Which position is best for a bound report?", "Bottom centre. Numbers near the inner edge can vanish into the binding."]] },
  "pdf-metadata-viewer": { how: "A PDF carries hidden notes: title, author, the program that made it, and the dates it was created and changed. This page lists them with the page count and version.", faq: [
    ["Can the dates prove when a document was made?", "No. They come from the computer's clock and are easy to change. Treat them as a hint."],
    ["Why should I check before sending a file?", "The author field may show a name or company you did not mean to share."]] },
  "pdf-ocr-tool": { how: "If a page already has real text, it is copied exactly. If it is a scan, the page is turned into a picture and the letters are recognised one by one. This takes a few seconds a page.", faq: [
    ["Why are there mistakes in the text?", "Faint print, tilted pages, stamps and handwriting confuse OCR. Scan at 300 DPI in good light, and always check numbers and names."],
    ["Can it read Hindi?", "Yes. Choose the right language before you start, as each one uses its own data."]] },
  "pdf-signer": { how: "Draw your signature with a finger or mouse, type it, or upload a photo of it. Then drag it into place and save the signed PDF.", faq: [
    ["Is this signature legal?", "It is a picture of your signature, which many everyday agreements accept. Government filings and some contracts need a certificate-based signature, such as a DSC or Aadhaar eSign."],
    ["How do I get a clean signature picture?", "Sign with a dark pen on white paper, photograph it in even light and crop closely."]] },
  "word-to-pdf": { how: "The page reads the text, headings and alignment in your DOCX file and lays them out again as a PDF. It works best for letters, essays and simple reports.", faq: [
    ["Will it look exactly like my Word file?", "Simple documents come close. Complex tables, columns, special fonts, headers and footers may shift. For an exact copy, use Save as PDF in Word."],
    ["Can I convert an old .doc file?", "Not directly. Open it in Word or Google Docs and save it as .docx first."]] },
  "pdf-to-word": { how: "The tool reads the text of your PDF, puts lines back into paragraphs and saves an editable DOCX. It guesses headings from the size of the letters.", faq: [
    ["Why did my tables or pictures not come across?", "A PDF stores where each letter sits, not that it belongs to a table. This tool rebuilds text only, so tables and images need to be added again."],
    ["Can it convert a scanned PDF?", "No, because a scan has no text inside. Use the PDF OCR tool first, then paste the text into Word."]] },
  "json-formatter": { how: "The text is read as JSON and written again with one item per line and steady indentation. The values never change, only the spaces around them.", faq: [
    ["Why does it say my JSON is not valid?", "The usual causes are a comma after the last item, single quotes instead of double, missing quotes around a key, or comments. JSON allows none of these."],
    ["Why did a very long number change?", "JavaScript keeps only about 16 digits exactly. Send long IDs as text in quotes."]] },
  "json-validator": { how: "The checker reads your JSON from the start and stops at the first character that breaks the rules, then shows its line and column. The real mistake is often just before that point.", faq: [
    ["What does \"unexpected token\" mean?", "The reader found a character it did not expect, such as a second comma. If it says \"<\", your API probably returned a web page instead of JSON."],
    ["Does valid mean correct?", "No. It means the format is right. To check fields and types, use a JSON Schema."]] },
  "json-minifier": { how: "Spaces and line breaks outside of text values are removed. Data stays the same, and nicely indented files often shrink by 20% to 40%.", faq: [
    ["Is it worth it if my server uses gzip?", "The gain is smaller, since gzip already packs spaces well. It still helps for local storage, URLs and message limits."],
    ["Can I get the readable version back?", "Yes. Paste it into the JSON formatter. Nothing was lost."]] },
  "json-compare": { how: "Both documents are read as data first, so spacing and key order make no difference. Then each path is checked and marked as added, removed or changed.", faq: [
    ["Does the order of a list matter?", "Yes. In JSON, a list has an order. If yours does not, sort both lists first."],
    ["What can I do with the patch?", "It lists the exact steps to turn the first document into the second, which many APIs accept as an update."]] },
  "json-merge": { how: "A deep merge joins objects at every level. A shallow merge looks only at the top level, so a whole branch is replaced. When both files have the same key, the second one wins.", faq: [
    ["What happens to lists?", "You choose: join them, or let the second list replace the first."],
    ["When is this useful?", "To place local settings over default settings, or to combine two API replies about the same item."]] },
  "json-patch-generator": { how: "The tool compares the old and new versions and writes the steps between them as add, remove and replace operations. The format is RFC 6902.", faq: [
    ["What does a path like /users/0/name mean?", "In users, take the first item, then its name. A slash inside a key is written ~1 and a tilde ~0."],
    ["How do I send it to an API?", "As an HTTP PATCH request with the content type application/json-patch+json."]] },
  "json-search": { how: "Every key and value is checked at any depth. Each match is shown with its full path, so you can go straight to it in your code.", faq: [
    ["Can I use patterns?", "Yes. A regular expression such as ^err finds keys or values that start with \"err\"."],
    ["What do I do with the path?", "In JavaScript, data.items[3].id can be used exactly as it is shown."]] },
  "json-flatten": { how: "Each value gets one long key made of all the keys above it. {\"user\": {\"name\": \"Asha\"}} becomes {\"user.name\": \"Asha\"}. List items use their position as a number.", faq: [
    ["Why flatten JSON?", "Spreadsheets, databases and translation files work with rows and columns, not nested data."],
    ["What if a key already has a dot in it?", "It will look like an extra level when you unflatten. Choose another separator in that case."]] },
  "json-unflatten": { how: "Keys such as address.city are split at the dots and rebuilt as nested objects. Numbers in the path become positions in a list.", faq: [
    ["Why did I get an object instead of a list?", "Positions must be whole numbers that start at 0. A gap or a word in the path makes an object."],
    ["Where do flat keys come from?", "Spreadsheet exports, form data, translation files and some settings systems."]] },
  "json-escape": { how: "Quotes, backslashes, tabs and line breaks get a backslash in front, so the whole text can sit inside another string. A line break becomes \\n.", faq: [
    ["When do I need this?", "When you put JSON inside JSON, inside a line of code or in a command."],
    ["Why are there so many backslashes?", "The text was escaped more than once. Unescape it until it looks normal, then escape it a single time."]] },
  "json-unescape": { how: "The opposite of escaping: \\\" becomes a plain quote, \\n becomes a new line, and codes such as \\u0905 become the letter they stand for.", faq: [
    ["Why does the result still have backslashes?", "It was escaped twice, which is common in logs. Run it through again."],
    ["What are \\u codes?", "Letters written as Unicode numbers, used so that text in any language can pass through old systems."]] },
  "json-key-extractor": { how: "The tool walks through your whole document and lists every key with its path and how many different ones there are.", faq: [
    ["What is this good for?", "Learning an API you have not used before, writing documentation, or checking that two systems use the same names."],
    ["Are keys in repeated items listed once?", "Different keys are counted once, so a list of 500 similar records still gives a short answer."]] },
  "json-array-tool": { how: "Paste a list and apply common clean-up steps, such as removing duplicates, sorting, or keeping only some fields of each item.", faq: [
    ["When are two items duplicates?", "When their contents are equal. Two records that differ only in an ID are not duplicates unless you remove that field first."],
    ["My JSON is an object, not a list. What now?", "Copy only the part between the square brackets and paste that."]] },
  "json-schema-generator": { how: "The tool looks at your sample and writes a schema with the type of every field. Fields in your sample are marked as required. The output follows draft 2020-12.", faq: [
    ["Is the schema ready to use?", "It is a first draft. One sample cannot show which fields are optional, so check the required list and add limits such as a minimum or a format."],
    ["What do I do with it?", "Check API requests, get hints in your editor, or create documentation."]] },
  "json-to-typescript": { how: "Each object in your JSON becomes a type, and nested objects get their own names. Lists take the type of their items.", faq: [
    ["Why is a field typed as null or unknown?", "Your sample had null or an empty list there, so the real type cannot be seen. Use a fuller sample or fix it by hand."],
    ["Do these types check data while my app runs?", "No. TypeScript types vanish when code is built. To check real data, use the JSON to Zod tool."]] },
  "json-to-zod": { how: "The sample is turned into a z.object with one rule per field. In your code, schema.parse(data) then throws an error if the data does not fit.", faq: [
    ["How do I get the TypeScript type too?", "Write type User = z.infer<typeof userSchema>. You then keep one source for both."],
    ["What should I tighten by hand?", "Add .email(), .url(), .min() and .optional() where they apply. A sample shows only the basic type."]] },
  "json-to-graphql": { how: "Objects become GraphQL types, text becomes String, whole numbers Int, other numbers Float, and lists are written in square brackets.", faq: [
    ["Which fields should end with an exclamation mark?", "Only the ones that are never empty. A field marked required that returns null makes the whole object fail."],
    ["Why was my large number a problem?", "GraphQL's Int holds only 32 bits. Use Float, String or a custom type for bigger numbers."]] },
  "json-to-prisma": { how: "Each object becomes a model, with String, Int, Float, Boolean and DateTime fields guessed from your sample. Edit it before you run a migration.", faq: [
    ["What must I add myself?", "An @id field, @unique where needed, and the relations between models, because JSON does not describe them."],
    ["How should I store nested data?", "As its own model if you will search it, or as a Json field if you only read it back."]] },
  "json-to-csharp": { how: "Objects become classes, keys become properties in PascalCase, and lists become List<T>. The classes can then be filled with System.Text.Json or Newtonsoft.", faq: [
    ["My JSON uses camelCase. Will it still match?", "Yes, if you turn on PropertyNameCaseInsensitive or add a JsonPropertyName attribute."],
    ["Which number type should I use for money?", "decimal. A double cannot hold values such as 0.1 exactly."]] },
  "json-to-java": { how: "Each object becomes a class with private fields, getters and setters, ready for Jackson or Gson. Lists become List<T>.", faq: [
    ["What if the JSON has fields my class does not?", "Jackson fails by default. Add @JsonIgnoreProperties(ignoreUnknown = true) to the class."],
    ["Can I use records instead?", "Yes, on Java 16 or later. Records are shorter and fit data that does not change."]] },
  "json-to-python": { how: "Objects become Python classes with typed fields, and lists become list[T]. This gives you hints in your editor instead of plain dictionaries.", faq: [
    ["Do type hints check the data?", "Not by themselves. Use Pydantic if you want wrong data to raise an error."],
    ["What if a key is not a valid Python name?", "Keys such as class or first-name must be renamed and mapped back with an alias."]] },
  "json-to-go": { how: "Every object becomes a struct. Field names start with a capital letter so that Go can fill them, and a json tag keeps the original key.", faq: [
    ["Why are my fields empty after Unmarshal?", "The field starts with a small letter or the tag does not match the key. Go ignores both without an error."],
    ["How do I tell a missing value from zero?", "Use a pointer such as *int. It stays nil if the key was not sent."]] },
  "json-to-rust": { how: "Objects become structs that derive Serialize and Deserialize from serde. Lists become Vec<T>, and keys in camelCase are mapped to Rust's snake_case.", faq: [
    ["What should I add to Cargo.toml?", "serde with the derive feature, and serde_json."],
    ["How do I handle a field that may be missing?", "Make it Option<T>. A missing key then becomes None instead of an error."]] },
  "json-to-yaml": { how: "The same data is written with indentation instead of brackets. YAML is easier to read and allows comments, which is why Docker, Kubernetes and GitHub Actions use it.", faq: [
    ["Why are some values in quotes?", "Without quotes, YAML may read no as false or 1.10 as the number 1.1. Quotes keep them as text."],
    ["Tabs or spaces?", "Spaces only. A tab used for indentation is an error in YAML."]] },
  "yaml-to-json": { how: "The YAML is read, anchors are filled in, and the result is written as JSON. It is also a quick way to see how a program really understands your YAML file.", faq: [
    ["Where did my comments go?", "JSON has no comments, so they are dropped. Keep the YAML file as your master copy."],
    ["Why did a version number change?", "1.20 without quotes is a number and becomes 1.2. Write \"1.20\" in the YAML."]] },
  "json-to-xml": { how: "Each key becomes a tag and each value its content. A list turns into the same tag repeated, and everything sits inside one root tag.", faq: [
    ["Why were some tag names changed?", "XML tags cannot start with a number or contain spaces, so such keys must be adjusted."],
    ["What about characters like & and <?", "They are written as codes such as &amp;, so the XML stays valid."]] },
  "xml-to-json": { how: "Tags become keys and repeated tags become a list. Attributes are kept too, under their own names, so they are not lost.", faq: [
    ["Why is one item an object but two items a list?", "XML does not say whether a tag may repeat. Your code should handle both, or wrap a single item in a list."],
    ["Why are numbers shown as text?", "XML has only text. Convert the fields you need to numbers in your code."]] },
  "json-to-csv": { how: "Each object in the list becomes a row, and the keys become the column headings. Nested values get a heading such as address.city.", faq: [
    ["Why does Excel show strange letters?", "It opened the file with the wrong text encoding. In Excel, use Data, From Text/CSV, and choose UTF-8."],
    ["Why did Excel remove the zeros at the start of my numbers?", "It treats them as numbers. Import the column as text to keep phone numbers and PIN codes whole."]] },
  "csv-to-json": { how: "The first row gives the keys, and every later row becomes one object. Commas inside quotes are treated as part of the text.", faq: [
    ["My file uses semicolons. Does it work?", "Files from European versions of Excel often do. Choose the right separator if the result has only one key."],
    ["Why are there empty objects at the end?", "The file has blank lines at the bottom. Delete them and try again."]] },
  "coco-to-yolo": { how: "COCO stores a box as left, top, width and height in pixels. YOLO wants the centre and size as shares of the picture, from 0 to 1. The tool converts each box and writes one label file per image.", faq: [
    ["Why did the class numbers change?", "COCO's numbers can start at 1 and have gaps, while YOLO needs 0, 1, 2 and so on. Keep the class list that comes with the output."],
    ["What happens to shapes that are not boxes?", "Only the bounding box is used for a detection label."]] },
  "yolo-to-coco": { how: "Each YOLO line holds a class and a centre, width and height between 0 and 1. Multiplying by the picture's size gives the pixel box that COCO needs, so the real image sizes must be right.", faq: [
    ["Why are my boxes in the wrong place?", "The width and height you gave do not match the pictures, or the pictures were resized after labelling."],
    ["Which files do I need?", "The label text files, the class names in order, and the size of each image."]] },
  "labelme-to-yolo": { how: "A LabelMe rectangle is two corner points in pixels. The tool finds its centre and size, divides by the picture's width and height, and writes a YOLO line.", faq: [
    ["Does it handle polygons?", "It is made for rectangles. Draw boxes for detection, or use a segmentation format for exact outlines."],
    ["How are class numbers chosen?", "From the list of label names. Use the same order for every file, or training will mix up the classes."]] },
  "yolo-to-labelme": { how: "YOLO values are turned back into pixel corners and saved as LabelMe JSON, so you can open a picture and drag a wrong box into place.", faq: [
    ["Why does LabelMe not show my picture?", "The JSON holds the file name only. Keep the picture in the same folder with the same name."],
    ["When would I do this?", "After a model labels pictures for you. Fix its mistakes in LabelMe, then convert back to YOLO."]] },
  "coco-validator": { how: "The check looks for annotations that point to a missing image or category, repeated IDs, and boxes with no size or outside the picture.", faq: [
    ["Which errors matter most?", "Missing images and wrong category IDs, because training will stop or learn the wrong thing."],
    ["What format must the box use?", "[left, top, width, height] in pixels. Using the right and bottom corners instead is the most common mistake."]] },
  "yolo-validator": { how: "Every line should have a class number and four values from 0 to 1. The tool points to lines with missing values, pixel numbers or a class that does not exist.", faq: [
    ["Why are values above 1 wrong?", "YOLO uses shares of the picture, not pixels. A value such as 320 means the labels were never converted."],
    ["Is an empty label file an error?", "No. It means the picture has nothing to detect, which helps to reduce false alarms."]] },
  "dataset-merger": { how: "Several annotation files are joined into one. IDs that repeat between files are the main danger, so check the image and category counts afterwards.", faq: [
    ["What should I check before merging?", "That all files use the same class names in the same order. \"car\" and \"Car\" would become two classes."],
    ["What should I check after merging?", "Look for the same picture in both training and test sets, as it makes results look better than they are."]] },
  "url-encoder": { how: "Characters with a special meaning in a web address are replaced by % and a code. A space becomes %20 and & becomes %26. Decoding does the reverse.", faq: [
    ["Should I encode the whole address or only a part?", "Only the value you are adding, such as a search word. Encoding the whole address also changes :// and breaks the link."],
    ["Is a plus sign a space?", "In form data after the question mark, yes. In the rest of an address, it is a real plus."]] },
  "base64-encoder-decoder": { how: "Base64 writes any data with 64 safe letters, digits and signs, so it can pass through email or JSON. Three bytes become four characters, which makes the result about a third longer.", faq: [
    ["Is Base64 a way to hide a password?", "No. Anyone can decode it in a second. Use real encryption for secrets."],
    ["What are the = signs at the end?", "Filling, so the length is a multiple of four. The URL version leaves them out and uses - and _ instead of + and /."]] },
  "world-clock": { how: "The page shows the present time in major cities, using the time zone rules in your browser. Daylight saving changes are included.", faq: [
    ["Why does the gap to London or New York change?", "Those cities move their clocks in spring and autumn, but India does not. London is 5½ hours behind India in winter and 4½ in summer."],
    ["What is UTC?", "The world's base time, which never changes. India is always UTC+5:30."]] },
  "meeting-timezone-coordinator": { how: "Pick a time and each city turns green for work hours, yellow for early or late, and red for the night. Move the time until the fewest people are in red.", faq: [
    ["What is a good time for India and the US?", "6:30 to 8:30 pm in India is morning on the US east coast. The west coast is harder: 8:30 pm in India is 7 or 8 am there."],
    ["How do I avoid mistakes in the invitation?", "Write the city as well as the time, such as 7 pm Mumbai / 1:30 pm London, and be careful in March and October when clocks change."]] },
  "business-days-calculator": { how: "The tool counts every day between two dates, then takes out weekends and the public holidays of the country you pick.", faq: [
    ["Is the first day counted?", "For deadlines, counting usually starts on the next working day. Check your contract, because this changes the answer by one."],
    ["Are state or company holidays included?", "Only national holidays are. Take away any local ones yourself."]] },
  "days-countdown-timer": { how: "Choose a date and time and the page counts down the days, hours, minutes and seconds. The date is stored in the link, so anyone who opens it sees the same countdown.", faq: [
    ["Does it keep running if I close the page?", "Yes, in effect. The time left is worked out from the clock each time you open it."],
    ["Will friends in other countries see the same time?", "The countdown uses each person's own clock, so check the time zone for events such as a live launch."]] },
  "military-time-converter": { how: "From 1 pm onward, add 12 to the hour: 3:45 pm is 1545. Morning hours stay the same with a zero in front, so 7:05 am is 0705.", faq: [
    ["Is midnight 0000 or 2400?", "0000 is the start of a day and 2400 the end of it. Timetables mostly use 0000."],
    ["How do I say it aloud?", "1500 is \"fifteen hundred\" and 0705 is \"zero seven zero five\"."]] },
  "week-number-finder": { how: "Under ISO 8601, weeks start on Monday and week 1 is the one that contains the year's first Thursday. A few days around New Year can therefore belong to the other year.", faq: [
    ["Why does my calendar show another number?", "US calendars start weeks on Sunday and count 1 January as week 1. Europe and most business software use ISO weeks."],
    ["Which years have 53 weeks?", "Years that start on a Thursday, and leap years that start on a Wednesday. 2026 is one of them."]] },
  "decimal-time-converter": { how: "Multiply the part after the point by 60 to get minutes: 7.75 hours is 7 hours 45 minutes. To go back, divide the minutes by 60.", faq: [
    ["Is 7.30 the same as 7 hours 30 minutes?", "No. 7.30 is 7 hours 18 minutes. Seven and a half hours is 7.50. This mix-up is a common cause of wrong pay."],
    ["Why do payroll systems use decimals?", "They can be multiplied by an hourly rate directly."]] },
  "satellite-tracker": { how: "Each satellite's path is described by a short set of numbers called a TLE. The SGP4 formula uses it to work out where the satellite is at any moment and draws it on the globe.", faq: [
    ["When can I see the Space Station?", "Just after sunset or before sunrise, when your sky is dark but the station is still in sunlight. It looks like a bright steady light that crosses the sky in about five minutes."],
    ["How exact are the positions?", "Within a few kilometres when the orbit data is fresh. The error grows each day as thin air slows the satellite."]] },
};
