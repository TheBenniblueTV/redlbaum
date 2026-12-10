// GET /api/config → { repo: "owner/name" }
// Vercel tells every deployment which GitHub repository it was built from (system environment variables),
// so the site finds its releases without any setting. GITHUB_REPO can override it (optional).
export default function handler(req, res) {
  const owner = process.env.VERCEL_GIT_REPO_OWNER || "";
  const slug = process.env.VERCEL_GIT_REPO_SLUG || "";
  const repo = (process.env.GITHUB_REPO || (owner && slug ? `${owner}/${slug}` : "")).trim();
  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=300");
  res.end(JSON.stringify({ repo: /^[\w.-]+\/[\w.-]+$/.test(repo) ? repo : "" }));
}
