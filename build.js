// Builds index.html: a one-page resume. Only the developer year and the
// post count are dynamic (post count comes from the blog feed).
// Run: node build.js   (Node 18+; no dependencies)
const fs = require("fs");
const path = require("path");

const BLOG = "https://ten-dev-notes.blogspot.com";
const SITE = "https://ten-choi.github.io/";
const AVATAR = "https://cdn.jsdelivr.net/gh/ten-choi/blog-images@main/dev/profile_ten.webp";
const GITHUB = "https://github.com/ten-choi";
const LINKEDIN = "https://www.linkedin.com/in/yeol-choi";
const DEV_START = new Date(2020, 4, 1); // May 2020
const DEV_BREAK_DAYS = 100;

// ---------------------------------------------------------------------------
// Resume content. Edit here.
// ---------------------------------------------------------------------------
const PROFILE = {
  name: "Ten Choi",
  native: "Choi Yeol",
  title: "Backend Engineer",
  location: "Fukuoka, Japan",
  summary:
    "Backend engineer working across payments and settlement, telemedicine, game platforms, and RPA management tools, " +
    "consistently owning the work from system design through operations and incident response. I have led architecture " +
    "improvements with DDD and Clean Architecture, and I am comfortable building and running AWS infrastructure and CI/CD " +
    "pipelines. Lately I care as much about the product side: understanding what users need and turning it into a design.",
};

const EXPERIENCE = [
  {
    company: "Cocone Engineering",
    place: "Japan",
    role: "Backend Engineer",
    period: "Feb 2024 – Present",
    about: "Game and web services, internal platforms",
    projects: [
      {
        name: "Hangame platform — maintenance, operations, and modernization",
        period: "Mar 2024 – Present",
        stack: "Java, Kotlin, Tomcat, Docker, ECS, Oracle, MySQL, Aurora, Jenkins, GitLab",
        points: [
          "Operate and deploy the backend of a multi-title game platform, handling incidents and onboarding new game titles",
          "Leading the gradual migration of ~70 legacy projects from Java 1.6 / SVN to Java 17, Kotlin, and GitLab, enabling CI/CD and code review",
          "Moved services from on-premise servers and EC2 to ECS; migrated databases from Aurora to in-house MySQL, cutting database costs",
          "Security hardening across HTTPS, input validation, and access control",
          "Wrote onboarding, operations, and deployment guides for new team members",
        ],
      },
      {
        name: "AppHub — in-house app distribution platform",
        period: "Jun 2024 – Feb 2025",
        stack: "Kotlin, Spring Boot, Spring Security, MongoDB, Docker, Nginx, AWS (S3, CloudFront, Amplify), Jenkins",
        points: [
          "Owned the backend from requirements to operations when Microsoft App Center was retired, replacing it with an internal platform",
          "Designed the domain with DDD and built REST APIs; JWT, Google OAuth, and LDAP authentication with a role-based permission model",
          "Large-file delivery with S3 multipart upload, presigned URLs, and CloudFront; automated deployment with Jenkins",
          "Moved from an external service to an in-house system, reducing operating costs",
        ],
      },
      {
        name: "Real-time mini-games for Hangame (word chain, quiz, drawing)",
        period: "Nov 2025 – Mar 2026",
        stack: "Go, MongoDB, WebSocket, Docker, Jenkins",
        points: [
          "Designed and built game APIs in Go: channels, shop, inventory, game rooms, friends, and point payments",
          "Real-time game sync over WebSocket (turn management, drawing broadcast); API specs shared via OpenAPI",
        ],
      },
    ],
  },
  {
    company: "Soldoc",
    place: "Korea",
    role: "Backend Engineer",
    period: "May 2022 – Oct 2023",
    about: "Telemedicine, prescription delivery, and clinic ERP",
    points: [
      "Introduced DDD and Clean Architecture, cutting the effort for new features by about 20% and making unit testing practical",
      "Redesigned payments, refunds, and settlement for a new payment provider (1:1 → 1:N), reducing payment-related support tickets by about 30%",
      "Automated settlement with AWS Lambda (about 3 hours of manual work a month → 0) and added failover that brought missed refunds and settlements from 2–3 a month to 0",
      "Built prescription delivery with Kakao Quick Delivery, including real-time delivery pricing; users grew about 10% after launch",
      "Integrated identity verification, KakaoTalk notifications with SQS-based failover, and pharmacy information services; moved deployments to GitHub Actions",
      "Restored a deleted production payment-log table from an Aurora snapshot within about 2 hours, then tightened production DB access",
    ],
    stack: "TypeScript, Node.js, Python, Django, MySQL, AWS (Lambda, SQS, VPC), GitHub Actions",
  },
  {
    company: "Infofla",
    place: "Korea",
    role: "Backend Engineer",
    period: "Mar 2021 – May 2022",
    about: "RPA-based multi-PC management and taxi dispatch ERP",
    points: [
      "Built the scheduling server that distributes RPA jobs across many PCs; scaled it with Nginx load balancing and Node cluster",
      "Tuned tables ingesting 100K+ rows a day and fixed N+1 queries with DataLoader, making API calls about 70% faster",
      "Redis-based authentication for concurrent RPA agents, database replication for load distribution, and a Jenkins pipeline",
      "Built a Go scheduler that transforms taxi trip data",
    ],
    stack: "TypeScript, Node.js, Go, PostgreSQL, MySQL, Redis, Nginx, AWS, Jenkins",
  },
  {
    company: "H4tech",
    place: "Korea",
    role: "Full-stack Developer",
    period: "May 2020 – Mar 2021",
    about: "Government-funded R&D projects (KT, ETRI)",
    points: [
      "Designed PostgreSQL schemas and APIs for sensor monitoring, tunnel accident prevention, and wearable health projects",
      "Built ingestion servers for sensor and wearable data, and React dashboards including RTSP camera streaming",
      "Set up and ran CentOS servers",
    ],
    stack: "Node.js, Express, React, PostgreSQL, CentOS",
  },
];

const SKILLS = [
  ["Languages", "Kotlin, Java, TypeScript, JavaScript, Go, Python"],
  ["Backend", "Spring Boot, Spring Security, Node.js, Express, Django"],
  ["Data", "MySQL, PostgreSQL, Aurora, MongoDB, Redis"],
  ["Cloud & Ops", "AWS (EC2, ECS, RDS, Lambda, SQS, S3, CloudFront, VPC), Docker, Nginx, Linux"],
  ["CI/CD", "GitHub Actions, Jenkins, GitLab"],
  ["Practices", "DDD, Clean Architecture, API design, incident response, onboarding and documentation"],
];

const EDUCATION = [
  ["B.S. in Game Engineering, Paichai University", "2014 – 2020", "Includes mandatory military service in Korea (enlisted Dec 2015)"],
];
const CERTS = [
  ["Engineer Information Processing (Korea)", "2019"],
  ["JLPT N2", "2020"],
];
const LANGUAGES = [
  ["Korean", "Native"],
  ["Japanese", "Business"],
  ["English", "Daily conversation, some business"],
];
// ---------------------------------------------------------------------------

async function postCount() {
  let total = 0;
  for (let start = 1; ; start += 150) {
    const res = await fetch(`${BLOG}/feeds/posts/summary?alt=json&max-results=150&start-index=${start}`);
    const entries = ((await res.json()).feed || {}).entry || [];
    total += entries.length;
    if (entries.length < 150) break;
  }
  return total;
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function devYear(now) {
  const days = (now - DEV_START) / 86400000 - DEV_BREAK_DAYS;
  const n = Math.floor(days / 365.25) + 1;
  const v = n % 100, s = ["th", "st", "nd", "rd"];
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

const ul = (items) => `<ul>${items.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`;
const stack = (s) => (s ? `<p class="stack">${esc(s)}</p>` : "");

function renderJob(j) {
  const head = `
      <div class="job-head">
        <div><h3>${esc(j.company)} <span class="place">· ${esc(j.place)}</span></h3><p class="role">${esc(j.role)} — ${esc(j.about)}</p></div>
        <span class="period">${esc(j.period)}</span>
      </div>`;
  const body = j.projects
    ? j.projects
        .map(
          (p) => `
      <div class="project">
        <div class="project-head"><h4>${esc(p.name)}</h4><span class="period">${esc(p.period)}</span></div>
        ${ul(p.points)}${stack(p.stack)}
      </div>`
        )
        .join("")
    : `${ul(j.points)}${stack(j.stack)}`;
  return `<article class="job">${head}${body}</article>`;
}

function render(posts) {
  const now = new Date();
  const description = `${PROFILE.name} — ${PROFILE.title} in ${PROFILE.location}. Payments, telemedicine, and game platforms; DDD, AWS, and CI/CD.`;
  const rows = (list) =>
    list
      .map(([a, b, note]) => `<li><span>${esc(a)}${note ? `<small class="note">${esc(note)}</small>` : ""}</span><span class="muted">${esc(b)}</span></li>`)
      .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(PROFILE.name)} — ${esc(PROFILE.title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}">
<meta property="og:type" content="profile">
<meta property="og:title" content="${esc(PROFILE.name)} — ${esc(PROFILE.title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}">
<meta property="og:image" content="${AVATAR}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="${AVATAR}">
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Person",
    name: PROFILE.name,
    alternateName: PROFILE.native,
    jobTitle: PROFILE.title,
    address: { "@type": "PostalAddress", addressLocality: "Fukuoka", addressCountry: "JP" },
    url: SITE,
    image: AVATAR,
    sameAs: [BLOG + "/", GITHUB, LINKEDIN],
  })}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--bg:#ffffff;--surface:#f6f8fa;--text:#1f2328;--muted:#59636e;--border:#d1d9e0;--accent:#1f6feb;--hover:#eef1f4;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--bg:#0d1117;--surface:#151b23;--text:#e6edf3;--muted:#9198a1;--border:#2d333b;--accent:#4493f8;--hover:#1f252d;color-scheme:dark}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.6 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
a{color:inherit}
.wrap{max-width:880px;margin:0 auto;padding:0 16px}
header.hero{padding:56px 0 28px;display:flex;gap:28px;align-items:center;border-bottom:1px solid var(--border)}
.avatar{width:128px;height:128px;flex:none;border-radius:50%;object-fit:cover;border:3px solid var(--border)}
.hero h1{margin:0;font-size:36px;line-height:1.1;font-weight:800;letter-spacing:-.5px}
.hero h1 small{font-size:16px;font-weight:500;color:var(--muted);margin-left:8px;letter-spacing:0}
.hero .title{margin:6px 0 0;font-size:17px;color:var(--muted)}
.links{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.btn{display:inline-flex;align-items:center;gap:7px;height:36px;padding:0 14px;border:1px solid var(--border);border-radius:999px;font-size:13px;font-weight:600;text-decoration:none;transition:background .15s,border-color .15s}
.btn:hover{background:var(--hover);border-color:var(--muted)}
.btn svg{width:15px;height:15px;fill:currentColor}
.facts{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:24px 0 8px}
.fact{padding:12px 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface)}
.fact b{display:block;font-size:20px;font-weight:800;line-height:1.2}
.fact span{font-size:11px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.5px}
section{padding:28px 0;border-bottom:1px solid var(--border)}
section:last-of-type{border-bottom:0}
h2{margin:0 0 14px;font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:1px}
.summary{margin:0;font-size:16px}
.job{padding:4px 0 22px}
.job + .job{border-top:1px dashed var(--border);padding-top:22px}
.job-head,.project-head{display:flex;justify-content:space-between;align-items:baseline;gap:16px}
h3{margin:0;font-size:18px;font-weight:700}
h3 .place{font-weight:500;color:var(--muted);font-size:15px}
.role{margin:2px 0 8px;color:var(--muted)}
.period{flex:none;color:var(--muted);font-size:13px;font-variant-numeric:tabular-nums}
.project{margin:14px 0 0;padding-left:14px;border-left:2px solid var(--border)}
h4{margin:0;font-size:15px;font-weight:600}
ul{margin:6px 0 0;padding-left:18px}
li{margin:3px 0}
.stack{margin:8px 0 0;font-size:13px;color:var(--muted)}
.stack:before{content:"Stack: ";font-weight:600}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:28px}
.list{list-style:none;margin:0;padding:0}
.list li{display:flex;justify-content:space-between;gap:16px;padding:6px 0;border-bottom:1px solid var(--border)}
.list li:last-child{border-bottom:0}
.skills{display:grid;grid-template-columns:130px 1fr;gap:6px 16px;margin:0}
.skills dt{font-weight:600}
.skills dd{margin:0;color:var(--muted)}
.muted{color:var(--muted)}
.list .muted{flex:none;white-space:nowrap}
.list .note{display:block;margin-top:2px;font-size:12px;color:var(--muted)}
.writing{margin:0}
.writing a{color:var(--accent);font-weight:600;text-decoration:none}
.writing a:hover{text-decoration:underline}
footer{padding:28px 0 44px;color:var(--muted);font-size:13px}
@media (max-width:700px){
  header.hero{flex-direction:column;text-align:center;padding-top:36px}
  .links{justify-content:center}
  .facts{grid-template-columns:repeat(2,1fr)}
  .job-head,.project-head{flex-direction:column;gap:0}
  .grid{grid-template-columns:1fr}
  .skills{grid-template-columns:1fr}
  .skills dd{margin-bottom:6px}
}
@media print{
  :root{--bg:#fff;--surface:#fff;--text:#000;--muted:#444;--border:#ccc}
  .links,.btn{display:none}
  header.hero{padding-top:0}
  section{break-inside:avoid-page}
  a{text-decoration:none}
}
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <img class="avatar" src="${AVATAR}" alt="${esc(PROFILE.name)}" width="128" height="128">
    <div>
      <h1>${esc(PROFILE.name)}<small>${esc(PROFILE.native)}</small></h1>
      <p class="title">${esc(PROFILE.title)} · ${esc(PROFILE.location)}</p>
      <div class="links">
        <a class="btn" href="${LINKEDIN}"><svg viewBox="0 0 16 16"><path d="M0 1.15C0 .52.53 0 1.18 0h13.64C15.47 0 16 .52 16 1.15v13.7c0 .63-.53 1.15-1.18 1.15H1.18C.53 16 0 15.48 0 14.85V1.15zm4.94 12.24V6.17H2.54v7.22h2.4zM3.74 5.18c.84 0 1.36-.55 1.36-1.25-.02-.71-.52-1.25-1.34-1.25-.82 0-1.36.54-1.36 1.25 0 .7.52 1.25 1.33 1.25h.01zm4.9 8.2V9.35c0-.21.02-.43.08-.58.17-.43.57-.88 1.23-.88.87 0 1.21.66 1.21 1.63v3.87h2.4V9.25c0-2.22-1.18-3.25-2.76-3.25-1.28 0-1.85.7-2.17 1.2v.03h-.02l.02-.03V6.17h-2.4c.03.68 0 7.22 0 7.22h2.4z"/></svg>LinkedIn</a>
        <a class="btn" href="${GITHUB}"><svg viewBox="0 0 16 16"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>GitHub</a>
        <a class="btn" href="${BLOG}/">Tech blog</a>
      </div>
    </div>
  </header>

  <div class="facts">
    <div class="fact"><b>${devYear(now)} year</b><span>Backend development</span></div>
    <div class="fact"><b>4</b><span>Companies · KR &amp; JP</span></div>
    <div class="fact"><b>Payments · Health · Games</b><span>Domains</span></div>
    <div class="fact"><b>${posts}</b><span>Blog posts since 2020</span></div>
  </div>

  <section>
    <h2>Summary</h2>
    <p class="summary">${esc(PROFILE.summary)}</p>
  </section>

  <section>
    <h2>Experience</h2>
    ${EXPERIENCE.map(renderJob).join("\n")}
  </section>

  <section>
    <h2>Skills</h2>
    <dl class="skills">${SKILLS.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
  </section>

  <section class="grid">
    <div>
      <h2>Education</h2>
      <ul class="list">${rows(EDUCATION)}</ul>
      <h2 style="margin-top:22px">Certifications</h2>
      <ul class="list">${rows(CERTS)}</ul>
    </div>
    <div>
      <h2>Languages</h2>
      <ul class="list">${rows(LANGUAGES)}</ul>
      <h2 style="margin-top:22px">Writing</h2>
      <p class="writing">${posts} posts on <a href="${BLOG}/">Ten Dev Notes</a> since 2020 — system design, databases, caching, and AI-assisted development.</p>
    </div>
  </section>

  <footer>© ${now.getFullYear()} ${esc(PROFILE.name)} · Updated ${now.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" })}</footer>
</div>
</body>
</html>
`;
}

(async () => {
  const posts = await postCount();
  fs.writeFileSync(path.join(__dirname, "index.html"), render(posts));
  console.log(`index.html built (${posts} posts)`);
})();
