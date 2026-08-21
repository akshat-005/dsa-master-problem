// Priority-ordered list + domain map for company logos.
// Names must match exactly as they appear in catalog.json (from
// liquidslr/leetcode-company-wise-problems). Case-insensitive lookups
// handled by normalize().

const normalize = (s: string) => s.toLowerCase().trim();

// Ranked highest-to-lowest by "desirability" among aspirants:
// MAANG core → adjacent big tech → high-signal fintech/HFT → other well-known
// tech → major Indian service/product cos → everything else falls to alphabetical.
const PRIORITY: string[] = [
  // MAANG (order chosen deliberately: candidates who list preferences typically
  // rank Google/Meta at the top).
  "Google",
  "Meta",
  "Apple",
  "Amazon",
  "Netflix",
  "Microsoft",
  // Big tech / hot startups
  "Nvidia",
  "Tesla",
  "OpenAI",
  "Anthropic",
  "Databricks",
  "Stripe",
  "Airbnb",
  "Uber",
  "LinkedIn",
  "Adobe",
  "Salesforce",
  "Oracle",
  "Bloomberg",
  "TikTok",
  "ByteDance",
  "Snap",
  "Pinterest",
  "Reddit",
  "DoorDash",
  "Snowflake",
  "Palantir",
  "Atlassian",
  "ServiceNow",
  // Finance / HFT (highly-desired IC roles)
  "Jane Street",
  "Two Sigma",
  "Citadel",
  "Jump Trading",
  "DE Shaw",
  "Goldman Sachs",
  "Morgan Stanley",
  "JPMorgan",
  "Capital One",
  "Visa",
  "Mastercard",
  "PayPal",
  // Other big tech / consumer
  "IBM",
  "Cisco",
  "Intel",
  "AMD",
  "Qualcomm",
  "Samsung",
  "eBay",
  "Yahoo",
  "Expedia",
  "Intuit",
  "SAP",
  "VMware",
  "Roblox",
  "Yandex",
  "Walmart Labs",
  "Nutanix",
  // Indian product + services (well-known to the largest DSA-prep audience)
  "Flipkart",
  "Swiggy",
  "Zomato",
  "PhonePe",
  "Paytm",
  "Razorpay",
  "Cred",
  "Groww",
  "Zerodha",
  "Ola",
  "Zoho",
  "Freshworks",
  "MakeMyTrip",
  "tcs",
  "Infosys",
  "Wipro",
  "HCL",
  "Cognizant",
  "Accenture",
  "Capgemini",
  "Deloitte",
  "EPAM Systems",
];

const RANK = new Map<string, number>(
  PRIORITY.map((name, i) => [normalize(name), i])
);

/** Lower = more prominent. Unknown companies come after everything ranked. */
export function companyRank(name: string): number {
  const r = RANK.get(normalize(name));
  return r === undefined ? PRIORITY.length : r;
}

/** Sort in-place-safe: highest priority first, alphabetical fallback. */
export function sortByPopularity<T extends string>(names: T[]): T[] {
  return [...names].sort((a, b) => {
    const ra = companyRank(a);
    const rb = companyRank(b);
    if (ra !== rb) return ra - rb;
    return a.localeCompare(b);
  });
}

// Domain map for logo lookup. Only entries here get a logo; others fall to a
// letter avatar. Add liberally — DDG's favicon service handles the rest.
const DOMAIN: Record<string, string> = {
  google: "google.com",
  meta: "meta.com",
  apple: "apple.com",
  amazon: "amazon.com",
  netflix: "netflix.com",
  microsoft: "microsoft.com",
  nvidia: "nvidia.com",
  tesla: "tesla.com",
  openai: "openai.com",
  anthropic: "anthropic.com",
  databricks: "databricks.com",
  stripe: "stripe.com",
  airbnb: "airbnb.com",
  uber: "uber.com",
  linkedin: "linkedin.com",
  adobe: "adobe.com",
  salesforce: "salesforce.com",
  oracle: "oracle.com",
  bloomberg: "bloomberg.com",
  tiktok: "tiktok.com",
  bytedance: "bytedance.com",
  snap: "snap.com",
  pinterest: "pinterest.com",
  reddit: "reddit.com",
  doordash: "doordash.com",
  snowflake: "snowflake.com",
  palantir: "palantir.com",
  atlassian: "atlassian.com",
  servicenow: "servicenow.com",
  "jane street": "janestreet.com",
  "two sigma": "twosigma.com",
  citadel: "citadel.com",
  "jump trading": "jumptrading.com",
  "de shaw": "deshaw.com",
  "goldman sachs": "goldmansachs.com",
  "morgan stanley": "morganstanley.com",
  jpmorgan: "jpmorgan.com",
  "capital one": "capitalone.com",
  visa: "visa.com",
  mastercard: "mastercard.com",
  paypal: "paypal.com",
  ibm: "ibm.com",
  cisco: "cisco.com",
  intel: "intel.com",
  amd: "amd.com",
  qualcomm: "qualcomm.com",
  samsung: "samsung.com",
  ebay: "ebay.com",
  yahoo: "yahoo.com",
  expedia: "expedia.com",
  intuit: "intuit.com",
  sap: "sap.com",
  vmware: "vmware.com",
  roblox: "roblox.com",
  yandex: "yandex.com",
  "walmart labs": "walmart.com",
  walmart: "walmart.com",
  nutanix: "nutanix.com",
  flipkart: "flipkart.com",
  swiggy: "swiggy.com",
  zomato: "zomato.com",
  phonepe: "phonepe.com",
  paytm: "paytm.com",
  razorpay: "razorpay.com",
  cred: "cred.club",
  groww: "groww.in",
  zerodha: "zerodha.com",
  ola: "olacabs.com",
  zoho: "zoho.com",
  freshworks: "freshworks.com",
  makemytrip: "makemytrip.com",
  tcs: "tcs.com",
  infosys: "infosys.com",
  wipro: "wipro.com",
  hcl: "hcl.com",
  cognizant: "cognizant.com",
  accenture: "accenture.com",
  capgemini: "capgemini.com",
  deloitte: "deloitte.com",
  "epam systems": "epam.com",
  // A few more commonly-appearing ones for completeness
  agoda: "agoda.com",
  coupang: "coupang.com",
  tesla2: "tesla.com",
  wix: "wix.com",
  spotify: "spotify.com",
  square: "squareup.com",
  block: "block.xyz",
  twilio: "twilio.com",
  zoom: "zoom.us",
  dropbox: "dropbox.com",
  slack: "slack.com",
  github: "github.com",
  gitlab: "gitlab.com",
  shopify: "shopify.com",
  affirm: "affirm.com",
  robinhood: "robinhood.com",
  coinbase: "coinbase.com",
  binance: "binance.com",
  arista: "arista.com",
  "arista networks": "arista.com",
  "palo alto networks": "paloaltonetworks.com",
  "goldman-sachs": "goldmansachs.com",
};

/** DuckDuckGo's favicon endpoint serves clean 16-32px logos for any domain.
 *  Returns null if we don't have a domain mapping (caller shows a letter chip). */
export function companyLogoUrl(name: string): string | null {
  const domain = DOMAIN[normalize(name)];
  if (!domain) return null;
  return `https://icons.duckduckgo.com/ip3/${domain}.ico`;
}

/** Stable color from company name — used for the letter-fallback chip. */
export function companyColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  const hue = ((h % 360) + 360) % 360;
  return `hsl(${hue}deg 55% 55%)`;
}
