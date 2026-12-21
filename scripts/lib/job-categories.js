// Which role and which country a job belongs to. Shared by the role + country
// pages (src/_data/jobGroups.js) and the country pages (filters in .eleventy.js),
// so every page counts jobs the same way.
// First match wins, so the narrow roles come before the broad ones.
// `name` reads after a number: "4 internships", "12 finance & accounting jobs".
const ROLES = [
  { slug: "internships", name: "internships", label: "Internships", re: /\bintern(ship)?\b/ },
  { slug: "ai-machine-learning", name: "AI & machine learning jobs", label: "AI & Machine Learning", re: /\bai\b|machine learning|\bml\b|\bllm\b|applied ai/ },
  { slug: "security", name: "security jobs", label: "Security", re: /security|hypervisor|cyber/ },
  { slug: "data", name: "data jobs", label: "Data", re: /\bdata\b|analytics|scientist|\bbi\b|business intelligence|forecasting/ },
  { slug: "risk-compliance", name: "risk & compliance jobs", label: "Risk & Compliance", re: /risk|compliance|fincrime|financial crime|fraud|audit|\bafc\b|\baml\b|\bkyc\b|underwriting|credit|complaint|beschwerde|grc/ },
  { slug: "software-engineering", name: "software engineering jobs", label: "Software Engineering", re: /engineer|developer|\bsre\b|devops|platform|backend|front-?end|full[- ]?stack|architect|\bit\b|tester|\bqa\b/ },
  { slug: "finance-accounting", name: "finance & accounting jobs", label: "Finance & Accounting", re: /financ|accounting|accountant|controller|revenue|treasury|tax\b|\bfp&a\b|investment|regulatory reporting|strategy/ },
  { slug: "legal", name: "legal jobs", label: "Legal", re: /legal|counsel|contracts?\b|\blaw\b|paralegal/ },
  { slug: "marketing-sales", name: "marketing & sales jobs", label: "Marketing & Sales", re: /marketing|sales|growth|account (executive|manager)|\bae\b|business development|savings|commercial|campaign|\bseo\b|lifecycle|communications|partner manager|enablement|category manager/ },
  { slug: "hr-recruiting", name: "HR & recruiting jobs", label: "HR & Recruiting", re: /recruit|talent|\bpeople\b|\bhr\b|human resources/ },
  { slug: "product-design", name: "product, project & design jobs", label: "Product, Project & Design", re: /product (manager|owner|lead|design)|designer|\bux\b|\bui\b|project manager|agile coach|artist/ },
  { slug: "healthcare", name: "healthcare jobs", label: "Healthcare", re: /nurse|therapist|practitioner|physician|doctor|medical|clinical|pharmac/ },
  { slug: "operations", name: "operations jobs", label: "Operations", re: /operations|supply chain|order management|learning|program/ },
];

const COUNTRY_ALIASES = {
  GB: "United Kingdom", UK: "United Kingdom", "Great Britain": "United Kingdom", England: "United Kingdom",
  US: "United States", USA: "United States", "United States of America": "United States",
  IE: "Ireland", DE: "Germany", NL: "Netherlands", "The Netherlands": "Netherlands",
  ES: "Spain", FR: "France", AU: "Australia", CA: "Canada", SE: "Sweden",
  CH: "Switzerland", PT: "Portugal", PL: "Poland", CY: "Cyprus", SG: "Singapore", AE: "UAE",
};
const CITY_COUNTRY = {
  "san francisco": "United States", "new york": "United States", "seattle": "United States",
  "london": "United Kingdom", "berlin": "Germany", "munich": "Germany", "dublin": "Ireland",
  "cardiff": "United Kingdom", "edinburgh": "United Kingdom", "manchester": "United Kingdom",
  "amsterdam": "Netherlands", "barcelona": "Spain", "madrid": "Spain", "paris": "France",
};
const KNOWN = new Set([
  ...Object.values(COUNTRY_ALIASES), ...Object.values(CITY_COUNTRY),
  "Japan", "New Zealand", "Finland", "Denmark", "Norway", "Austria", "Belgium", "Italy",
  "Czech Republic", "Estonia", "Lithuania", "Latvia", "Luxembourg", "Malta", "Greece",
  "Romania", "Bulgaria", "Hungary", "Croatia", "Slovakia", "Slovenia", "Iceland", "Qatar",
]);

// Countries that already have their own page.
const COUNTRY_PAGES = {
  Germany: "/jobs-in-germany/", Ireland: "/jobs-in-ireland/", Netherlands: "/jobs-in-netherlands/",
  Spain: "/jobs-in-spain/", Sweden: "/jobs-in-sweden/", "United Kingdom": "/jobs-in-uk/",
};
// "in the United States", "in Germany"
const WITH_THE = new Set(["United States", "United Kingdom", "Netherlands", "UAE"]);

function clean(s) {
  // Drop "(Onsite)" notes and flag emojis: "Germany 🇩🇪" -> "Germany".
  return String(s || "")
    .replace(/\s*\(.*?\)\s*/g, " ")
    .replace(/[\u{1F1E6}-\u{1F1FF}]/gu, "")
    .trim();
}

function countryOf(job) {
  const tries = [clean(job.country), ...clean(job.location).split(",").map((p) => p.trim()).reverse()];
  for (const t of tries) {
    if (!t) continue;
    const name = COUNTRY_ALIASES[t] || t;
    if (KNOWN.has(name)) return name;
    const city = CITY_COUNTRY[t.toLowerCase()];
    if (city) return city;
  }
  return "";
}

function roleOf(job) {
  const position = String(job.position || "").toLowerCase();
  const dept = String(job.department || "").toLowerCase();
  return ROLES.find((r) => r.re.test(position)) || ROLES.find((r) => r.re.test(dept)) || null;
}

const slugify = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const inCountry = (c) => (WITH_THE.has(c) ? "the " + c : c);

module.exports = { ROLES, COUNTRY_PAGES, countryOf, roleOf, slugify, inCountry };
