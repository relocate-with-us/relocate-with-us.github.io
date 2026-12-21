// One small page per "role + country" (e.g. "Finance jobs in the United States"),
// plus one per role worldwide. Built from open jobs, and from closed jobs so a
// page's address keeps working after its last job closes.
// A page is listed (links + sitemap) only when it has MIN_LISTED open jobs;
// below that it still exists but asks search engines not to index it.
const jobs = require("./jobs.json");
let closedJobs = [];
try {
  closedJobs = require("./closedJobs.json");
} catch (e) {
  closedJobs = [];
}

const MIN_LISTED = 3;

const { COUNTRY_PAGES, countryOf, roleOf, slugify, inCountry } = require("../../scripts/lib/job-categories");

function build() {
  const groups = new Map();
  const touch = (key, make) => {
    if (!groups.has(key)) groups.set(key, { ...make(), open: [], closedCount: 0 });
    return groups.get(key);
  };
  const add = (job, isOpen) => {
    const role = roleOf(job);
    if (!role) return;
    const country = countryOf(job);
    const keys = [
      ["role:" + role.slug, () => ({ role, country: "" })],
    ];
    if (country) keys.push(["role:" + role.slug + "|" + country, () => ({ role, country })]);
    for (const [key, make] of keys) {
      const g = touch(key, make);
      if (isOpen) g.open.push(job);
      else g.closedCount += 1;
    }
  };
  jobs.forEach((j) => add(j, true));
  closedJobs.forEach((j) => add(j, false));

  return [...groups.values()]
    .map((g) => {
      const where = g.country ? inCountry(g.country) : "";
      const base = g.role.slug === "internships" ? "internships" : `${g.role.slug}-jobs`;
      const slug = g.country ? `${base}-in-${slugify(g.country)}` : base;
      return {
        slug,
        url: `/jobs/${slug}/`,
        roleSlug: g.role.slug,
        roleName: g.role.name,
        roleLabel: g.role.label,
        // "Risk & Compliance Jobs", "Internships": for titles
        titleNoun: g.role.slug === "internships" ? "Internships" : g.role.label + " Jobs",
        country: g.country,
        where, // "the United States", or "" for worldwide
        countryPage: COUNTRY_PAGES[g.country] || "",
        count: g.open.length,
        closedCount: g.closedCount,
        listed: g.open.length >= MIN_LISTED,
        companies: [...new Set(g.open.map((j) => j.company))],
        jobs: g.open,
      };
    })
    .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}

module.exports = build();
