export function normalize(label) {
  return String(label).normalize('NFKC').replace(/([a-z0-9])([A-Z])/g,'$1 $2').toLowerCase().trim().replace(/[^\p{L}\p{N}\p{M}]+/gu,' ').trim();
}
const aliases = [
  ['full name','name','applicant name','नाम','पूरा नाम','आवेदक का नाम'],
  ['first name','given name','पहला नाम'],['last name','surname','family name','उपनाम'],
  ['father name','father s name','पिता का नाम'],['mother name','mother s name','माता का नाम'],
  ['email','email address','ईमेल'],['phone','phone number','mobile','mobile number','मोबाइल नंबर','फोन नंबर'],
  ['date of birth','dob','जन्म तिथि','जन्म तारीख'],['address','full address','पता','पूरा पता'],
  ['city','town','शहर'],['district','जिला'],['state','राज्य'],['country','देश'],['postal code','zip code','pin code','pincode','डाक कोड','पिन कोड','पिनकोड']
];
function canonical(v) {
  const n=normalize(v); return aliases.find(group=>group.includes(n))?.[0] ?? n;
}
const knownLabels = new Set(aliases.flat());
// Treat unknown layout as unstructured text, never guess identity or eligibility.
const sensitive = /(?:aadhaa?r|aadhar|passport|\bpan\b|voter|ration card|licen[cs]e|password|otp|bank|account|card number|caste|religion|health|आधार|पैन|पासपोर्ट|ओटीपी|पासवर्ड|बैंक|खाता|जाति|धर्म|स्वास्थ्य)/iu;
export function parseProfile(text) {
  const lines = text.slice(0,30_000).split(/\r?\n/).slice(0,200);
  const records=[];
  function add(key, value, line) {
    if (key && value && !sensitive.test(normalize(key))) records.push({key,value,line});
  }
  for (let index=0;index<lines.length;index++) {
    const line=lines[index].trim();
    const marked=line.match(/^\s*([^:=：]{1,120})\s*[:=：]\s*(.{1,2000})$/u);
    if (marked) {add(marked[1].trim(),marked[2].trim(),index+1);continue;}
    // Common OCR layouts: a recognized label followed by a tab / two spaces or the next line.
    const columns=line.match(/^(.{1,120}?)(?:\t+| {2,})(.{1,2000})$/u);
    if (columns && knownLabels.has(normalize(columns[1]))) {add(columns[1].trim(),columns[2].trim(),index+1);continue;}
    if (knownLabels.has(normalize(line))) {
      const next=lines[index+1]?.trim();
      if (next && next.length<=2000 && !/[:=：]/u.test(next) && !knownLabels.has(normalize(next)) && !sensitive.test(normalize(next))) {
        add(line,next,index+1);index++;
      }
    }
  }
  return records;
}
export function propose(field,profile) {
  const label=canonical(field.label),name=canonical(field.name);
  const candidates=profile.filter(p=>canonical(p.key)===label || (name && canonical(p.key)===name));
  if (!candidates.length || new Set(candidates.map(x=>x.value)).size !== 1) return null;
  const entry=candidates[0];
  let value=entry.value;
  if(field.type==='select-one'){
    const matches=field.options.filter(o=>normalize(o.label)===normalize(value) || normalize(o.value)===normalize(value));
    if(matches.length!==1)return null;
    value=matches[0].value;
  }
  if(value.length>field.maxLength || (field.type==='date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)))return null;
  return {value,source:entry.key,line:entry.line,match:normalize(entry.key)===normalize(field.label)?'exact':'alias'};
}
