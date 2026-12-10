// Admin page: prepares a GitHub release (tag, title, notes pre-filled) and lists the published versions.
// No password here: GitHub itself decides who may publish (write access to the repository).
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtSize = (b) => (b >= 1e9 ? (b / 1e9).toFixed(2) + " GB" : (b / 1e6).toFixed(1) + " MB");
  const fmtDate = (s) => (s ? new Date(s).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" }) : "");
  const R = window.RedlineReleases;
  const lists = {};
  let repo = "";

  function show(text, kind) {
    const el = $("msg");
    el.textContent = text;
    el.className = "msg " + kind;
    el.hidden = !text;
  }

  $("kind").innerHTML = Object.entries(R.PRODUCTS).map(([k, p]) => `<option value="${k}">${esc(p.label)}</option>`).join("");
  $("kind").addEventListener("change", suggestVersion);

  function suggestVersion() {
    const m = (lists[$("kind").value] || [])[0]?.version.match(/^(\d+)\.(\d+)\.(\d+)/);
    $("ver").placeholder = m ? `${m[1]}.${m[2]}.${+m[3] + 1}` : "1.0.0";
  }

  $("form").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const kind = $("kind").value;
    const product = R.PRODUCTS[kind];
    const version = $("ver").value.trim().replace(/^v/i, "");
    if (!R.VERSION_RE.test(version)) return show("Versionsnummer bitte im Format 1.2.0 (oder 1.2.0-beta).", "err");
    if ((lists[kind] || []).some((r) => r.version === version))
      return show(`${product.label} ${version} gibt es schon. Nimm eine höhere Nummer.`, "err");
    if (!repo) return show("GitHub-Repository unbekannt – siehe Hinweis unten.", "err");
    const params = new URLSearchParams({
      tag: `${product.tagPrefix}v${version}`,
      title: `${product.label} ${version}`,
      body: $("notes").value.trim(),
    });
    if (version.includes("-")) params.set("prerelease", "1");
    window.open(`https://github.com/${repo}/releases/new?${params}`, "_blank", "noopener");
    show(`GitHub wurde in einem neuen Tab geöffnet. Dort die Datei in „Attach binaries“ ziehen und „Publish release“ klicken.`, "ok");
  });

  async function loadLists() {
    const box = $("lists");
    try {
      repo = await R.repo();
      const results = await Promise.all(Object.keys(R.PRODUCTS).map((k) => R.load(k)));
      Object.keys(R.PRODUCTS).forEach((k, i) => (lists[k] = results[i].releases));
    } catch (e) {
      box.innerHTML = `<div class="card msg err" style="margin-top:32px">${esc(e.message || "Versionen konnten nicht geladen werden.")}</div>`;
      return;
    }
    suggestVersion();
    box.innerHTML =
      `<p class="hint" style="margin-top:32px">Repository: <a href="https://github.com/${esc(repo)}/releases" target="_blank" rel="noopener">github.com/${esc(repo)}/releases</a></p>` +
      Object.entries(R.PRODUCTS)
        .map(([kind, p]) => {
          const list = lists[kind] || [];
          const rows = list.length
            ? list.map((r) => `
              <div class="item">
                <div class="v">v${esc(r.version)}</div>
                <div class="info">
                  ${r.latest ? '<span class="badge" style="margin:0 8px 0 0">Aktuell</span>' : r.prerelease ? '<span class="badge pre" style="margin:0 8px 0 0">Vorab</span>' : ""}${fmtSize(r.size)} · ${fmtDate(r.uploaded_at)}
                </div>
                <a class="btn btn-sm" href="${esc(r.url)}">Download</a>
                <a class="btn btn-sm" href="${esc(r.page)}" target="_blank" rel="noopener">Auf GitHub ↗</a>
              </div>`).join("")
            : '<div class="empty-state">Noch keine Version veröffentlicht.</div>';
          return `<h2 style="margin-top:40px">${esc(p.label)}</h2><div class="card list">${rows}</div>`;
        })
        .join("");
  }

  loadLists();
})();
