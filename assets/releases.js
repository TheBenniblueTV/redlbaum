// Shared by all pages: reads the versions from the GitHub Releases of the website's own repository.
// The visitor's browser asks GitHub directly (GitHub allows 60 requests per hour per visitor; results are
// cached for 5 minutes in the tab, so normal use never comes close).
//   Performance Center: tags like v1.2.0          Chat Bot: tags like chatbot-v1.0.0
window.RedlineReleases = (function () {
  const PRODUCTS = {
    app: { label: "Performance Center", tagPrefix: "" },
    chatbot: { label: "Chat Bot", tagPrefix: "chatbot-" },
  };
  const ALLOWED_EXT = [".exe", ".msi", ".zip"]; // order = preference if a release has several files
  const VERSION_RE = /^\d{1,4}\.\d{1,4}\.\d{1,4}(?:-[0-9A-Za-z.]{1,20})?$/;
  const CACHE_MS = 5 * 60_000;

  class ReleaseError extends Error {}

  function cached(key, ms, fn) {
    try {
      const hit = JSON.parse(sessionStorage.getItem(key) || "null");
      if (hit && hit.t > Date.now() - ms) return Promise.resolve(hit.v);
    } catch {}
    return fn().then((v) => {
      try {
        sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), v }));
      } catch {}
      return v;
    });
  }

  async function repo() {
    return cached("redline.repo", CACHE_MS, async () => {
      const r = await fetch("/api/config", { cache: "no-cache" });
      if (!r.ok) throw new ReleaseError("Konfiguration nicht erreichbar.");
      const { repo } = await r.json();
      if (!repo) throw new ReleaseError("GitHub-Repository unbekannt. Die Seite muss über Vercel aus einem GitHub-Repository veröffentlicht werden.");
      return repo;
    });
  }

  async function rawReleases(name) {
    return cached("redline.releases." + name, CACHE_MS, async () => {
      const r = await fetch(`https://api.github.com/repos/${name}/releases?per_page=100`, { headers: { Accept: "application/vnd.github+json" } });
      if (r.status === 404) throw new ReleaseError("Das GitHub-Repository ist nicht öffentlich. Bitte auf GitHub unter Settings → General → Danger Zone → Change visibility auf „Public“ stellen.");
      if (r.status === 403 || r.status === 429) throw new ReleaseError("GitHub-Abfragelimit erreicht. Bitte in ein paar Minuten erneut versuchen.");
      if (!r.ok) throw new ReleaseError("GitHub antwortet gerade nicht (" + r.status + ").");
      // keep only what the site needs (small cache entry)
      return (await r.json()).map((x) => ({
        tag_name: x.tag_name,
        draft: x.draft,
        prerelease: x.prerelease,
        body: x.body,
        published_at: x.published_at,
        html_url: x.html_url,
        assets: (x.assets || []).map((a) => ({ name: a.name, size: a.size, state: a.state, digest: a.digest, url: a.browser_download_url })),
      }));
    });
  }

  function compareVersions(a, b) {
    const split = (v) => {
      const i = v.indexOf("-");
      return { nums: (i < 0 ? v : v.slice(0, i)).split(".").map(Number), pre: i < 0 ? "" : v.slice(i + 1) };
    };
    const x = split(a), y = split(b);
    for (let i = 0; i < 3; i++) if (x.nums[i] !== y.nums[i]) return x.nums[i] - y.nums[i];
    if (!x.pre && y.pre) return 1; // 1.2.0 is newer than 1.2.0-beta
    if (x.pre && !y.pre) return -1;
    return x.pre.localeCompare(y.pre, "en", { numeric: true });
  }

  function pickAsset(assets) {
    for (const ext of ALLOWED_EXT) {
      const a = assets.find((x) => x.name.toLowerCase().endsWith(ext) && x.state === "uploaded");
      if (a) return a;
    }
    return null;
  }

  /** Versions of one product, newest first. "latest" = newest final version (pre-releases only if nothing else). */
  async function load(kind) {
    const product = PRODUCTS[kind] || PRODUCTS.app;
    const name = await repo();
    const items = [];
    for (const rel of await rawReleases(name)) {
      if (rel.draft) continue;
      const tag = String(rel.tag_name || "").trim();
      if (!tag.toLowerCase().startsWith(product.tagPrefix)) continue;
      // without a prefix (app) a tag like "chatbot-v1.0.0" fails the version check and is skipped
      const version = tag.slice(product.tagPrefix.length).replace(/^[vV]/, "");
      if (!VERSION_RE.test(version)) continue;
      const asset = pickAsset(rel.assets);
      if (!asset) continue;
      items.push({
        version,
        notes: rel.body || "",
        file_name: asset.name,
        size: asset.size || 0,
        sha256: typeof asset.digest === "string" && asset.digest.startsWith("sha256:") ? asset.digest.slice(7) : "",
        uploaded_at: rel.published_at,
        url: asset.url,
        page: rel.html_url,
        prerelease: Boolean(rel.prerelease) || version.includes("-"),
        latest: false,
      });
    }
    items.sort((a, b) => compareVersions(b.version, a.version));
    const latest = items.find((x) => !x.prerelease) || items[0];
    if (latest) latest.latest = true;
    return { repo: name, releases: items };
  }

  return { PRODUCTS, VERSION_RE, ReleaseError, repo, load };
})();
