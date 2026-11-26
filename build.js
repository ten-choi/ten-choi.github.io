// Builds index.html from the live Ten Dev Notes feed.
// Run: node build.js   (Node 18+; no dependencies)
const fs = require("fs");
const path = require("path");

const BLOG = "https://ten-dev-notes.blogspot.com";
const SITE = "https://ten-choi.github.io/";
const AVATAR = "https://cdn.jsdelivr.net/gh/ten-choi/blog-images@main/dev/profile_ten.webp";
const DEV_START = new Date(2020, 4, 1); // May 2020
const DEV_BREAK_DAYS = 100;

// The feed's summary text is already HTML-encoded; decode before re-escaping.
const decode = (s) =>
  s.replace(/&(quot|amp|lt|gt|#39|nbsp);/g, (m, k) => ({ quot: '"', amp: "&", lt: "<", gt: ">", "#39": "'", nbsp: " " }[k]));

async function fetchPosts() {
  let all = [];
  for (let start = 1; ; start += 150) {
    const res = await fetch(`${BLOG}/feeds/posts/summary?alt=json&max-results=150&start-index=${start}`);
    const data = await res.json();
    const entries = (data.feed && data.feed.entry) || [];
    all = all.concat(entries);
    if (entries.length < 150) break;
  }
  return all
    .map((e) => ({
      title: e.title.$t.trim(),
      url: e.link.find((l) => l.rel === "alternate").href,
      date: new Date(e.published.$t),
      labels: (e.category || []).map((c) => c.term),
      summary: e.summary ? decode(e.summary.$t).replace(/\s+/g, " ").replace(/^Introduction\s+/i, "").trim() : "",
    }))
    .sort((a, b) => b.date - a.date);
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (d) => d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "Asia/Seoul" });
const isoDay = (d) => d.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

function devYear(now) {
  const days = (now - DEV_START) / 86400000 - DEV_BREAK_DAYS;
  const n = Math.floor(days / 365.25) + 1;
  const v = n % 100, s = ["th", "st", "nd", "rd"];
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// Series = current posts sharing a title prefix before " - " or ":" (3+ posts).
function findSeries(posts) {
  const groups = new Map();
  for (const p of posts) {
    const m = /^(.{6,60}?)(?:\s+-\s+|:\s+)/.exec(p.title);
    if (!m) continue;
    const key = m[1].replace(/\s+(HLD|LLD)$/i, "").trim();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(p);
  }
  return [...groups.entries()]
    .filter(([, items]) => items.length >= 3)
    .sort((a, b) => b[1].length - a[1].length)
    .map(([name, items]) => ({ name, items: items.slice().sort((a, b) => a.date - b.date) }));
}

function render(posts) {
  const now = new Date();
  const current = posts.filter((p) => !p.labels.includes("Archive"));
  const archiveCount = posts.length - current.length;
  const latest = current.slice(0, 6);
  const series = findSeries(current);
  const years = new Map();
  for (const p of current) {
    const y = isoDay(p.date).slice(0, 4);
    if (!years.has(y)) years.set(y, []);
    years.get(y).push(p);
  }
  const tagOf = (p) => p.labels.find((l) => l !== "Archive") || "";

  const latestHtml = latest
    .map(
      (p) => `
        <a class="card" href="${esc(p.url)}">
          <span class="card-tag">${esc(tagOf(p))}</span>
          <span class="card-title">${esc(p.title)}</span>
          <span class="card-snippet">${esc(p.summary.slice(0, 140))}${p.summary.length > 140 ? "…" : ""}</span>
          <span class="card-date">${fmt(p.date)}</span>
        </a>`
    )
    .join("");

  const seriesHtml = series
    .map(
      (s) => `
        <details class="series">
          <summary><span>${esc(s.name)}</span><span class="count">${s.items.length} posts</span></summary>
          <ol>${s.items.map((p) => `<li><a href="${esc(p.url)}">${esc(p.title.replace(s.name, "").replace(/^\s*(HLD|LLD)?\s*[-:]\s*/i, "$1 ").trim() || p.title)}</a></li>`).join("")}</ol>
        </details>`
    )
    .join("");

  const allHtml = [...years.entries()]
    .map(
      ([y, items]) => `
        <h3>${y}</h3>
        <ul class="post-list">${items.map((p) => `<li><a href="${esc(p.url)}">${esc(p.title)}</a><time datetime="${isoDay(p.date)}">${isoDay(p.date)}</time></li>`).join("")}</ul>`
    )
    .join("");

  const description = "Ten Choi — backend developer on the way to product engineer. Notes on system design, databases, caching, and AI-assisted development.";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ten Choi — Backend Developer & Product Engineer</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}">
<meta property="og:type" content="profile">
<meta property="og:title" content="Ten Choi — Backend Developer & Product Engineer">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}">
<meta property="og:image" content="${AVATAR}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="${AVATAR}">
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Ten Choi",
    jobTitle: "Backend Developer",
    url: SITE,
    image: AVATAR,
    sameAs: [BLOG + "/", "https://github.com/ten-choi", "https://www.linkedin.com/in/yeol-choi"],
  })}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--bg:#ffffff;--surface:#f6f8fa;--card:#ffffff;--text:#1f2328;--muted:#59636e;--border:#d1d9e0;--accent:#1f6feb;--hover:#eef1f4;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--bg:#0d1117;--surface:#151b23;--card:#151b23;--text:#e6edf3;--muted:#9198a1;--border:#2d333b;--accent:#4493f8;--hover:#1f252d;color-scheme:dark}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:inherit}
.wrap{max-width:960px;margin:0 auto;padding:0 16px}
header.hero{padding:64px 0 40px;display:flex;gap:32px;align-items:center}
.avatar{width:148px;height:148px;flex:none;border-radius:50%;object-fit:cover;border:3px solid var(--border);box-shadow:0 8px 28px rgba(0,0,0,.12)}
.hero h1{margin:0;font-size:40px;line-height:1.1;font-weight:800;letter-spacing:-.5px}
.hero .role{margin:8px 0 0;font-size:18px;color:var(--muted)}
.hero .bio{margin:16px 0 0;max-width:560px}
.links{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.btn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border:1px solid var(--border);border-radius:999px;background:var(--card);font-size:14px;font-weight:600;text-decoration:none;transition:background .15s,border-color .15s}
.btn:hover{background:var(--hover);border-color:var(--muted)}
.btn.primary{background:var(--text);color:var(--bg);border-color:var(--text)}
.btn.primary:hover{opacity:.88}
.btn svg{width:16px;height:16px;fill:currentColor}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:8px 0 48px}
.stat{padding:16px;border:1px solid var(--border);border-radius:14px;background:var(--surface)}
.stat b{display:block;font-size:26px;font-weight:800;line-height:1.1}
.stat span{font-size:12px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.5px}
section{margin:0 0 56px}
h2{margin:0 0 18px;font-size:22px;font-weight:700}
h2 small{font-size:14px;font-weight:500;color:var(--muted);margin-left:8px}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
.card{display:flex;flex-direction:column;gap:6px;padding:18px;border:1px solid var(--border);border-radius:14px;background:var(--card);text-decoration:none;transition:border-color .15s,transform .15s,box-shadow .15s}
.card:hover{border-color:var(--muted);transform:translateY(-2px);box-shadow:0 8px 20px rgba(0,0,0,.08)}
.card-tag{font-size:11px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.6px}
.card-title{font-weight:700;line-height:1.35}
.card-snippet{font-size:14px;color:var(--muted);flex:1}
.card-date{font-size:12px;color:var(--muted)}
.series{border:1px solid var(--border);border-radius:14px;background:var(--card);margin-bottom:10px;overflow:hidden}
.series summary{display:flex;justify-content:space-between;gap:12px;padding:14px 18px;cursor:pointer;font-weight:600;list-style:none}
.series summary::-webkit-details-marker{display:none}
.series summary:hover{background:var(--hover)}
.series .count{color:var(--muted);font-weight:500;font-size:14px;white-space:nowrap}
.series ol{margin:0;padding:4px 18px 16px 40px}
.series li{margin:4px 0}
.series a,.post-list a{text-decoration:none}
.series a:hover,.post-list a:hover{text-decoration:underline;color:var(--accent)}
h3{margin:28px 0 10px;font-size:16px;color:var(--muted)}
.post-list{list-style:none;margin:0;padding:0;border-top:1px solid var(--border)}
.post-list li{display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-bottom:1px solid var(--border)}
.post-list time{flex:none;color:var(--muted);font-size:13px;font-variant-numeric:tabular-nums}
.note{color:var(--muted);font-size:14px}
footer{padding:32px 0 48px;border-top:1px solid var(--border);color:var(--muted);font-size:14px}
@media (max-width:760px){
  header.hero{flex-direction:column;text-align:center;padding-top:40px}
  .links{justify-content:center}
  .hero .bio{margin-left:auto;margin-right:auto}
  .stats{grid-template-columns:repeat(2,1fr)}
  .cards{grid-template-columns:1fr}
  .post-list li{flex-direction:column;gap:2px}
}
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <img class="avatar" src="${AVATAR}" alt="Ten Choi" width="148" height="148">
    <div>
      <h1>Ten Choi</h1>
      <p class="role">Backend developer → product engineer · Fukuoka, Japan</p>
      <p class="bio">I build server-side systems — APIs, databases, and the infrastructure that keeps them running — and I care just as much about what users actually need. I write about system design, databases, caching, and AI-assisted development on <a href="${BLOG}/">Ten Dev Notes</a>.</p>
      <div class="links">
        <a class="btn primary" href="${BLOG}/">Read the blog</a>
        <a class="btn" href="https://github.com/ten-choi"><svg viewBox="0 0 16 16"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>GitHub</a>
        <a class="btn" href="https://www.linkedin.com/in/yeol-choi"><svg viewBox="0 0 16 16"><path d="M0 1.15C0 .52.53 0 1.18 0h13.64C15.47 0 16 .52 16 1.15v13.7c0 .63-.53 1.15-1.18 1.15H1.18C.53 16 0 15.48 0 14.85V1.15zm4.94 12.24V6.17H2.54v7.22h2.4zM3.74 5.18c.84 0 1.36-.55 1.36-1.25-.02-.71-.52-1.25-1.34-1.25-.82 0-1.36.54-1.36 1.25 0 .7.52 1.25 1.33 1.25h.01zm4.9 8.2V9.35c0-.21.02-.43.08-.58.17-.43.57-.88 1.23-.88.87 0 1.21.66 1.21 1.63v3.87h2.4V9.25c0-2.22-1.18-3.25-2.76-3.25-1.28 0-1.85.7-2.17 1.2v.03h-.02l.02-.03V6.17h-2.4c.03.68 0 7.22 0 7.22h2.4z"/></svg>LinkedIn</a>
        <a class="btn" href="${BLOG}/p/about.html">About</a>
      </div>
    </div>
  </header>

  <div class="stats">
    <div class="stat"><b>${devYear(now)}</b><span>Year as a developer</span></div>
    <div class="stat"><b>${posts.length}</b><span>Posts written</span></div>
    <div class="stat"><b>${isoDay(posts[posts.length - 1].date).slice(0, 4)}</b><span>Writing since</span></div>
    <div class="stat"><b>${new Set(current.flatMap((p) => p.labels.map((l) => l.toLowerCase()))).size}</b><span>Topics covered</span></div>
  </div>

  <section>
    <h2>Latest writing</h2>
    <div class="cards">${latestHtml}
    </div>
  </section>

  <section>
    <h2>Series <small>start from the first post</small></h2>${seriesHtml}
  </section>

  <section>
    <h2>All current posts <small>${current.length} posts</small></h2>
    <p class="note">Plus ${archiveCount} earlier notes in the <a href="${BLOG}/search/label/Archive">archive</a>, originally written in Korean from 2020.</p>${allHtml}
  </section>

  <footer>
    © 2020–${now.getFullYear()} Ten Choi · <a href="${BLOG}/">Ten Dev Notes</a> · Updated ${isoDay(now)}
  </footer>
</div>
</body>
</html>
`;
}

(async () => {
  const posts = await fetchPosts();
  fs.writeFileSync(path.join(__dirname, "index.html"), render(posts));
  console.log(`index.html built: ${posts.length} posts`);
})();
