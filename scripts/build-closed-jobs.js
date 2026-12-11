#!/usr/bin/env node
// Rebuilds src/_data/closedJobs.json: jobs that used to have a page on the
// site and are no longer in src/_data/jobs.json.
//
// Why: when a job is removed its page used to turn into "404 not found",
// which throws away visitors and Google rankings. The site now builds a
// small "position closed" page at the same address instead.
//
// How: walks the git history of src/_data/jobs.json, remembers every job it
// ever contained, and keeps the ones that are gone today, were live for at
// least MIN_DAYS_LIVE days, and were removed in the last KEEP_DAYS days. Needs full git history (fetch-depth: 0 in CI);
// with a shallow clone it leaves the existing file untouched.

const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const jobSlug = require("./lib/job-slug");

const ROOT = path.join(__dirname, "..");
const JOBS = "src/_data/jobs.json";
const OUT = path.join(ROOT, "src/_data/closedJobs.json");
const KEEP_DAYS = 180;
// Jobs that were live for less than this were never really picked up by
// Google or shared, so they don't get a closed page.
const MIN_DAYS_LIVE = 7;
// Job detail pages first shipped in this commit; older jobs never had a page.
const FIRST_COMMIT_WITH_JOB_PAGES = "f6e6efe";

const git = (...args) =>
  execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });

const toList = (json) => (Array.isArray(json) ? json : json.jobs || []);

function countryOf(job) {
  if (job.country) return job.country.trim();
  const parts = String(job.location || "").split(",");
  return parts[parts.length - 1].trim();
}

function main() {
  let commits;
  try {
    if (git("rev-parse", "--is-shallow-repository").trim() === "true") {
      console.warn("[closed-jobs] shallow clone, keeping existing closedJobs.json");
      return;
    }
    commits = git("log", "--reverse", "--format=%H %cI", `${FIRST_COMMIT_WITH_JOB_PAGES}^..HEAD`, "--", JOBS)
      .trim().split("\n").filter(Boolean).map((l) => l.split(" "));
  } catch (e) {
    console.warn("[closed-jobs] git history not available, keeping existing file:", e.message.split("\n")[0]);
    return;
  }

  const seen = new Map(); // slug -> { job fields, lastIndex }
  commits.forEach(([hash], i) => {
    let list;
    try { list = toList(JSON.parse(git("show", `${hash}:${JOBS}`))); } catch { return; }
    for (const job of list) {
      if (!job || !job.company || !job.position) continue;
      const slug = jobSlug(job);
      const prev = seen.get(slug);
      seen.set(slug, {
        firstIndex: prev ? prev.firstIndex : i,
        company: job.company,
        position: job.position,
        location: job.location || "",
        country: countryOf(job),
        logo: job.logo && job.logo.startsWith("/media/") ? job.logo : "",
        lastIndex: i,
      });
    }
  });

  const current = new Set(toList(JSON.parse(fs.readFileSync(path.join(ROOT, JOBS), "utf8"))).map(jobSlug));
  const cutoff = Date.now() - KEEP_DAYS * 86400000;
  const lastDate = commits[commits.length - 1][1];

  const closed = [];
  for (const [slug, j] of seen) {
    if (current.has(slug)) continue;
    // Closed on the first commit that no longer contained it.
    const closedAt = (commits[j.lastIndex + 1] || [null, lastDate])[1].slice(0, 10);
    if (new Date(closedAt).getTime() < cutoff) continue;
    const daysLive = (new Date(commits[j.lastIndex][1]) - new Date(commits[j.firstIndex][1])) / 86400000;
    if (daysLive < MIN_DAYS_LIVE) continue;
    const { lastIndex, firstIndex, ...rest } = j;
    closed.push({ slug, ...rest, closed_at: closedAt });
  }
  closed.sort((a, b) => (a.closed_at < b.closed_at ? 1 : a.closed_at > b.closed_at ? -1 : a.slug.localeCompare(b.slug)));

  fs.writeFileSync(OUT, JSON.stringify(closed, null, 2) + "\n");
  console.log(`[closed-jobs] ${closed.length} closed job pages (removed in the last ${KEEP_DAYS} days)`);
}

main();
