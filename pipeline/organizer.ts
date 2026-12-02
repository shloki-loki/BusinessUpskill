import type { OrganizerKind } from "../lib/competition.ts";

// Organizers we recognise by name. A recognised organizer is enough to trust a listing;
// an unrecognised one needs other evidence (see trust.ts).

const INSTITUTION =
  /\b(IIM|IIT|IIIT|NIT|ISB|XLRI|FMS|MDI|SPJIMR|IIFT|NMIMS|JBIMS|MICA|SIBM|SCMHRD|TAPMI|IMT|XIM|XIMB|BITS|SRCC|LSR|NIFT|NID|IISER|IISc|Narsee Monjee|Symbiosis|Great Lakes|Welingkar|Somaiya|Nirma|Jadavpur|Ashoka|Amity|Manipal|VIT|SRM|KIIT|Loyola|Stephen'?s|Hindu College|Shri Ram|Hansraj|Kirori Mal|Miranda House|Indian Institute|Indian School of Business|Delhi School|Faculty of Management Studies|T\. ?A\. ?Pai|Bocconi|INSEAD|Wharton|Harvard|Stanford|LSE|London School)\b/i;

const GENERIC_EDU = /\b(universit(y|ies)|colleges?|institutes?|insitute|institutions?|campus|school of|business school|vidyapeeth|vidyalaya|academy of|polytechnic|IEEE|ACM|GDG|Google Developer Groups?|student chapter|E-Cell|Entrepreneurship Cell)\b/i;

const GOVERNMENT =
  /\b(Government|Ministry|NITI Aayog|MeitY|AICTE|Smart India|Startup India|ISRO|DRDO|RBI|Reserve Bank|SEBI|NPCI|Indian Army|Indian Navy|Indian Air Force|Municipal|State of|Govt)\b/i;

// Well-known companies that run student / professional competitions in India.
const COMPANY =
  /\b(Flipkart|Myntra|Amazon|Google|Microsoft|Walmart|Tata|TCS|Infosys|Wipro|HCL|Tech Mahindra|Mahindra|Reliance|Jio|Airtel|Aditya Birla|Hindustan Unilever|HUL|ITC|Nestle|Nestl[eé]|P&G|Procter|L'?Or[eé]al|Marico|Dabur|Godrej|Asian Paints|Bajaj|Maruti|Larsen|L&T|Adani|Vedanta|JSW|ONGC|Indian Oil|BPCL|HPCL|NTPC|SBI|State Bank|HDFC|ICICI|Axis Bank|Kotak|Yes Bank|IndusInd|Paytm|PhonePe|Razorpay|CRED|Zomato|Swiggy|Zepto|Meesho|Nykaa|Uber|OYO|MakeMyTrip|BYJU|Unacademy|Deloitte|EY|Ernst|KPMG|PwC|Accenture|McKinsey|BCG|Boston Consulting|Bain|Kearney|Oliver Wyman|Goldman|JPMorgan|J\.P\. Morgan|Morgan Stanley|American Express|Mastercard|Barclays|Deutsche|HSBC|Standard Chartered|Atlassian|Salesforce|Adobe|Oracle|IBM|Intel|NVIDIA|Qualcomm|Samsung|Cisco|AWS|Unilever|Pepsi|Diageo|Cadbury|Mondel[eē]z|GE HealthCare|General Electric|Kajaria|Colgate|Siemens|Bosch|Schneider|Honeywell|Philips|Capgemini|Cognizant|Genpact|EXL|ZS Associates|Reckitt|TVS|Britannia|Emami|Havells|Tanishq|Ultratech|Ambuja|Dr\.? Reddy|Cipla|Sun Pharma|Lupin|Zydus|Pidilite|Piramal|Muthoot|LIC|Bajaj Finserv|Groww|Zerodha|Upstox|Angel One|Policybazaar|Lenskart|Mamaearth|BharatPe|Juspay|Freshworks|Zoho|InMobi|Dream11|Sharechat|Rapido|Urban Company|Delhivery|Blinkit|BigBasket|Dunzo|Licious|Cars24|Spinny|Info Edge|Naukri|Tata 1mg|Fractal|Mu Sigma|Tiger Analytics|LatentView|Kaggle|Devfolio|Devpost|HackerEarth|Unstop|Ethereum|Solana|Reddit|OpenAI|Anthropic|Hugging Face|GitHub|GitLab|Postman|MongoDB|Snowflake|Databricks)\b/i;

export function classifyOrganizer(name: string): { kind: OrganizerKind; recognised: boolean } {
  const n = name.trim();
  // "Government College of Engineering" is a college, not a public body: check education first.
  if (INSTITUTION.test(n)) return { kind: "college", recognised: true };
  if (GENERIC_EDU.test(n) && /\b(college|universit|institut|polytechnic|school)/i.test(n)) return { kind: "college", recognised: true };
  if (GOVERNMENT.test(n)) return { kind: "government", recognised: true };
  if (COMPANY.test(n)) return { kind: "company", recognised: true };
  if (GENERIC_EDU.test(n)) return { kind: "college", recognised: true };
  return { kind: "community", recognised: false };
}

/** Title-case names that sources store in lowercase ("winter of code" → "Winter of Code"). */
export function tidyName(name: string): string {
  const n = name.replace(/\s+/g, " ").trim();
  if (n !== n.toLowerCase()) return n;
  const small = new Set(["of", "and", "the", "for", "in", "on", "at", "to", "by"]);
  return n
    .split(" ")
    .map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}
