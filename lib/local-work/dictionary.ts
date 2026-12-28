export type Locale = "en" | "hi";
const en = {
  title: "Tell us what you need",
  subtitle:
    "Prepare photos and applications, or convert land units. No AI account needed.",
  local:
    "Your selected files and task text are processed on your device. The website itself needs a connection to load.",
  command: "Describe the task (never enter IDs, names or passwords)",
  placeholder: "photo 50 KB 300×400",
  route: "Find a tool",
  noMatch: "Choose a tool below or use the example format.",
  routed:
    "Suggested tool ready. Review the settings and choose your file yourself.",
  image: "Prepare a photo",
  application: "Application pack",
  land: "Land units",
  select: "Choose an image (JPEG, PNG, WebP)",
  max: "Maximum size in KB (1 KB = 1000 bytes)",
  min: "Minimum size in KB (optional)",
  width: "Width in pixels",
  height: "Height in pixels",
  format: "Output format",
  fit: "Fit without distortion",
  contain: "Keep entire image (may add margins)",
  cover: "Fill frame (may crop edges)",
  prepare: "Prepare file",
  busy: "Preparing…",
  clear: "Clear file and result",
  cancel: "Cancel",
  download: "Save prepared copy",
  invalid:
    "Check the number values. Width and height must both be supplied or both be empty; minimum cannot exceed maximum.",
  failed:
    "Could not create a compatible image. Try a different JPEG, PNG or WebP, larger byte limit or smaller dimensions.",
  belowMin:
    "The result is smaller than the requested minimum. Increase quality/size or change the requirements. No file saved.",
  stale: "The settings changed. Prepare a fresh result before saving.",
  ready: "Verified output",
  original: "Original file stays unchanged.",
  photo: "Photo",
  signature: "Signature image",
  packHelp:
    "Read the latest official application instructions and enter separate requirements. Prepare only the files you need.",
  packNote:
    "Not an official government service. Acceptance is not guaranteed. Live photo requirements cannot be replaced with a file. Do not upload until you have checked the current official instructions.",
  checklist: "Review before applying",
  checkSource: "I checked the official notice and date.",
  checkPhoto: "I reviewed the photo requirements and preview (if needed).",
  checkSign: "I reviewed the signature requirements and preview (if needed).",
  checkPortal:
    "I will open the official portal myself; this website does not submit or sign documents.",
  amount: "Land area",
  from: "From",
  to: "To",
  factor: "Square metres in one local bigha",
  biswaFactor: "Biswa in one local bigha",
  localFactors:
    "Bigha and biswa vary by region. Enter the factor from your local land record or authority. Do not guess legal areas.",
  convert: "Convert",
  result: "Calculated area",
  approx: "Approximate calculation only, not a land record or legal survey.",
  landInvalid:
    "Enter a positive number and the correct local conversion factor when using bigha or biswa.",
  more: "All tools (English)",
  language: "Language",
  preference: "Choose a language",
  help: "Examples",
  example1: "photo 50 KB 300×400",
  example2: "application form",
  example3: "bigha to square metre",
  chooseNew: "Choose another or change settings to try again.",
  dimensions: "Leave both blank to keep original dimensions.",
  limits:
    "Up to 20 MiB, 24 megapixels input and 16 megapixels output. Tiny target sizes may be impossible.",
  preview: "Prepared image preview",
  close: "Clear task text",
  units: {
    m2: "Square metre",
    hectare: "Hectare",
    acre: "Acre",
    bigha: "Bigha",
    biswa: "Biswa",
  },
};
type Dictionary = typeof en;
const hi: Dictionary = {
  title: "काम बताइए",
  subtitle:
    "फोटो तैयार करें, आवेदन की फाइलें बनाएं या जमीन की इकाई बदलें। AI खाते की जरूरत नहीं।",
  local:
    "आपकी चुनी हुई फाइल और काम का विवरण इसी डिवाइस पर प्रोसेस होते हैं। वेबसाइट खोलने के लिए इंटरनेट चाहिए।",
  command: "काम बताइए (पहचान संख्या, नाम या पासवर्ड न लिखें)",
  placeholder: "फोटो ५० केबी ३००×४००",
  route: "टूल खोजें",
  noMatch: "नीचे से टूल चुनें या उदाहरण की तरह लिखें।",
  routed: "टूल मिल गया। सेटिंग जाँचें और फाइल खुद चुनें।",
  image: "फोटो तैयार करें",
  application: "आवेदन की फाइलें",
  land: "जमीन की इकाई",
  select: "फोटो चुनें (JPEG, PNG, WebP)",
  max: "अधिकतम आकार KB में (1 KB = 1000 बाइट)",
  min: "न्यूनतम आकार KB में (वैकल्पिक)",
  width: "चौड़ाई पिक्सेल में",
  height: "ऊंचाई पिक्सेल में",
  format: "फाइल का प्रकार",
  fit: "बिना खींचे फोटो फिट करें",
  contain: "पूरी फोटो रखें (खाली जगह जुड़ सकती है)",
  cover: "फ्रेम भरें (किनारे कट सकते हैं)",
  prepare: "फाइल तैयार करें",
  busy: "तैयार हो रही है…",
  clear: "फाइल और नतीजा हटाएं",
  cancel: "रद्द करें",
  download: "तैयार कॉपी सेव करें",
  invalid:
    "संख्याएं जाँचें। चौड़ाई और ऊंचाई दोनों भरें या दोनों खाली छोड़ें। न्यूनतम आकार अधिकतम से बड़ा नहीं हो सकता।",
  failed:
    "सही फाइल नहीं बन पाई। दूसरी JPEG, PNG या WebP चुनें, KB सीमा बढ़ाएं या पिक्सेल घटाएं।",
  belowMin:
    "फाइल न्यूनतम आकार से छोटी बनी है। आकार या गुणवत्ता बढ़ाएं या जरूरत बदलें। फाइल सेव नहीं हुई।",
  stale: "सेटिंग बदल गई है। सेव करने से पहले नई फाइल तैयार करें।",
  ready: "जाँची हुई फाइल",
  original: "मूल फाइल नहीं बदलेगी।",
  photo: "फोटो",
  signature: "हस्ताक्षर की फोटो",
  packHelp:
    "आवेदन की ताजा आधिकारिक सूचना पढ़ें और अलग-अलग जरूरतें भरें। जितनी फाइलें चाहिए उतनी ही तैयार करें।",
  packNote:
    "यह सरकारी सेवा नहीं है। आवेदन स्वीकार होने की गारंटी नहीं है। लाइव फोटो की जगह फाइल नहीं भेज सकते। ताजा आधिकारिक सूचना जाँचे बिना अपलोड न करें।",
  checklist: "आवेदन से पहले जाँचें",
  checkSource: "मैंने आधिकारिक सूचना और तारीख जाँची है।",
  checkPhoto: "जरूरत होने पर फोटो की शर्तें और बनी फोटो जाँची है।",
  checkSign: "जरूरत होने पर हस्ताक्षर की शर्तें और बनी फोटो जाँची है।",
  checkPortal:
    "मैं आधिकारिक पोर्टल खुद खोलूंगा; यह वेबसाइट आवेदन जमा नहीं करती या हस्ताक्षर नहीं करती।",
  amount: "जमीन का क्षेत्रफल",
  from: "इस इकाई से",
  to: "इस इकाई में",
  factor: "स्थानीय एक बीघा में वर्ग मीटर",
  biswaFactor: "स्थानीय एक बीघा में बिस्वा",
  localFactors:
    "हर इलाके में बीघा और बिस्वा अलग हो सकते हैं। स्थानीय सरकारी रिकॉर्ड या अधिकारी से सही गुणांक लेकर भरें। कानूनी क्षेत्रफल का अनुमान न लगाएं।",
  convert: "इकाई बदलें",
  result: "गणना का नतीजा",
  approx: "केवल अनुमानित गणना, जमीन का रिकॉर्ड या कानूनी सर्वे नहीं।",
  landInvalid:
    "धनात्मक संख्या भरें और बीघा या बिस्वा के लिए सही स्थानीय गुणांक दें।",
  more: "सभी टूल (अंग्रेजी)",
  language: "भाषा",
  preference: "भाषा चुनें",
  help: "उदाहरण",
  example1: "फोटो ५० केबी ३००×४००",
  example2: "आवेदन फॉर्म",
  example3: "बीघा से वर्ग मीटर",
  chooseNew: "दूसरी फाइल चुनें या सेटिंग बदलकर फिर कोशिश करें।",
  dimensions: "मूल पिक्सेल आकार रखने के लिए दोनों खाली छोड़ें।",
  limits:
    "इनपुट अधिकतम 20 MiB और 24 मेगापिक्सेल, आउटपुट अधिकतम 16 मेगापिक्सेल। बहुत छोटी KB सीमा हर फोटो के लिए संभव नहीं।",
  preview: "तैयार फोटो",
  close: "काम का विवरण मिटाएं",
  units: {
    m2: "वर्ग मीटर",
    hectare: "हेक्टेयर",
    acre: "एकड़",
    bigha: "बीघा",
    biswa: "बिस्वा",
  },
};
export const dictionary: Record<Locale, Dictionary> = { en, hi };
export type WorkText = Dictionary;
