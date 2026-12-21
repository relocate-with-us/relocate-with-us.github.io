// Role + country pages with fewer than 3 open jobs still exist (so old links
// keep working) but ask search engines not to index them, and stay out of
// the sitemap and the link lists.
module.exports = {
  eleventyComputed: {
    noindex: (data) => Boolean(data.group && !data.group.listed),
  },
};
