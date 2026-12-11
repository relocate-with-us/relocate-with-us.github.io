// Builds the address of a job page: /visa-sponsored-jobs/<slug>/
// Shared by the site build (.eleventy.js) and scripts/build-closed-jobs.js,
// so closed-job pages land on exactly the address the open job had.
module.exports = function jobSlug(job) {
  const base = `${job.company}-${job.position}-${job.location || ""}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .substring(0, 80);

  // Hash of the apply URL to guarantee uniqueness
  let hash = 0;
  const desc = job.description || "";
  for (let i = 0; i < desc.length; i++) {
    hash = (hash << 5) - hash + desc.charCodeAt(i);
    hash |= 0;
  }
  const hashStr = Math.abs(hash).toString(36).substring(0, 4);

  return `${base}-${hashStr}`;
};
