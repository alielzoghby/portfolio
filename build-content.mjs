#!/usr/bin/env node
/**
 * Builds the two rendered surfaces of Ali Darwish's profile from content.json:
 *   - index.html  (the portfolio page, content injected between <!--#region--> markers)
 *   - .build/cv.html (the print sheet that becomes Ali-Darwish-CV.pdf)
 *
 * content.json is the only place content is edited. Run: node build-content.mjs
 * Check for drift: node build-content.mjs --check
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = dirname(fileURLToPath(import.meta.url));
const content = JSON.parse(readFileSync(join(root, "content.json"), "utf8"));
const { person, experience, projects, skills, education, languages, about } = content;
const check = process.argv.includes("--check");
const ARROW = '<span aria-hidden="true">&#8599;</span>';
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const plain = (s) => String(s).replace(/<[^>]+>/g, "");

/* ---------------- portfolio page regions ---------------- */

const metaBlock = `    <p class="hero__lede" data-reveal style="--i:3">
        ${person.lede}
      </p>`;

const heroMeta = `      <dl class="hero__meta" data-reveal style="--i:5">
        <div><dt>Now</dt><dd>${esc(person.now)}</dd></div>
        <div><dt>Stack</dt><dd>${esc(person.stack)}</dd></div>
      </dl>`;

function cardTop(p, i) {
  const date = p.dates ? `<span class="mono card__date">${esc(p.dates)}</span>` : "";
  return `        <div class="card__top"><span class="mono card__index">${String(i + 1).padStart(2, "0")}</span><span class="card__meta"><span class="card__tag">${esc(p.tag)}</span>${date}</span></div>`;
}

function chips(p, large = false) {
  const cls = large ? "chips chips--lg" : "chips";
  return `        <ul class="${cls}">${p.stack.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`;
}

function foot(f) {
  if (f.url) return `<a class="card__link" href="${f.url}" target="_blank" rel="noopener">${esc(f.label)} ${ARROW}</a>`;
  return `<span class="mono">${esc(f.label)}</span>`;
}

function projectCard(p, i) {
  const cls = p.layout === "wide" ? "card card--wide" : p.layout === "half" ? "card card--half" : p.layout === "full" ? "card card--full" : "card";
  const head = `      <article class="${cls}" data-reveal style="--i:${i}">
${cardTop(p, i)}`;
  if (p.layout === "full" || p.layout === "half") {
    return `${head}
        <div class="card__split">
          <div>
            <h3 class="card__title">${esc(p.title)}</h3>
            <p class="card__body">${p.body}</p>
          </div>
          <div class="card__aside">
${chips(p, true)}
            <div class="card__foot">${foot(p.foot)}</div>
          </div>
        </div>
      </article>`;
  }
  return `${head}
        <h3 class="card__title">${esc(p.title)}</h3>
        <p class="card__body">${p.body}</p>
${chips(p)}
        <div class="card__foot">${foot(p.foot)}</div>
      </article>`;
}

const NUM_WORDS = { 1: "One", 2: "Two", 3: "Three", 4: "Four", 5: "Five", 6: "Six", 7: "Seven", 8: "Eight", 9: "Nine", 10: "Ten" };

const workNote = `      <p class="section__note">${NUM_WORDS[projects.length] || projects.length} builds I can walk you through, from the data model to the focus ring. No percentages, no adjectives I can't defend.</p>`;

const workBlock = `    <div class="work-grid">
${projects.map(projectCard).join("\n\n")}
    </div>`;

const rolesBlock = experience
  .map(
    (r, i) => `      <li class="role" data-reveal style="--i:${i}">
        <div class="role__side">
          <p class="mono role__dates">${esc(r.dates)}</p>
          <p class="role__company">${esc(r.company)}</p>
        </div>
        <div class="role__main">
          <h3 class="role__title">${esc(r.title)}</h3>
          <ul class="role__list">
${r.bullets.map((b) => `            <li>${b}</li>`).join("\n")}
          </ul>
        </div>
      </li>`
  )
  .join("\n\n");

const eduBlock = `    <div class="edu" data-reveal>
      <div>
        <p class="mono edu__label">Education</p>
${education
  .map((e) => {
    const lead = e.kind || e.title;
    const rest = (e.kind ? e.title + ", " : "") + e.institution + (e.dates ? ", " + e.dates : "");
    return `        <p><strong>${esc(lead)}</strong>, ${esc(rest)}.</p>`;
  })
  .join("\n")}
      </div>
      <div>
        <p class="mono edu__label">Languages</p>
        <p>${languages.map((l) => `${esc(l.name)} (${esc(l.level.toLowerCase())})`).join(", ")}.</p>
      </div>
    </div>`;

const experienceBlock = `    <ol class="timeline">
${rolesBlock}
    </ol>

${eduBlock}`;

const toolkitBlock = `    <div class="toolkit">
${skills
  .map(
    (g, i) => `      <div class="toolkit__group" data-reveal style="--i:${i}">
        <p class="mono toolkit__label">${esc(g.label)}</p>
        <ul class="chips chips--lg">${g.items.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
      </div>`
  )
  .join("\n")}
    </div>`;

const aboutBlock = `        <div class="about__body">
${about.map((p) => `          <p>${p}</p>`).join("\n")}
        </div>`;

const contactBlock = `      <div class="contact__row">
        <a class="contact__mail" href="mailto:${person.email}">${person.email}</a>
        <button class="btn btn--ghost copy" id="copyEmail" type="button" data-email="${person.email}">Copy</button>
        <a class="btn" href="Ali-Darwish-CV.pdf" download>Download CV</a>
      </div>
      <ul class="contact__links">
        <li><a href="${person.links.linkedin}" target="_blank" rel="noopener">LinkedIn ${ARROW}</a></li>
        <li><a href="${person.links.github}" target="_blank" rel="noopener">GitHub ${ARROW}</a></li>
      </ul>`;

function replaceRegion(html, name, block) {
  const re = new RegExp(`(<!--#${name}-->)[\\s\\S]*?(<!--/#${name}-->)`);
  if (!re.test(html)) throw new Error(`marker not found: ${name}`);
  return html.replace(re, `$1\n${block}\n$2`);
}

let html = readFileSync(join(root, "index.html"), "utf8");
const before = html;
html = replaceRegion(html, "hero-lede", metaBlock);
html = replaceRegion(html, "hero-meta", heroMeta);
html = replaceRegion(html, "work-note", workNote);
html = replaceRegion(html, "work", workBlock);
html = replaceRegion(html, "experience", experienceBlock);
html = replaceRegion(html, "toolkit", toolkitBlock);
html = replaceRegion(html, "about", aboutBlock);
html = replaceRegion(html, "contact", contactBlock);

const title = `${person.name} / ${person.headline}`;
const desc = `${person.name} is a senior frontend engineer in ${person.location.split(",")[0]} building enterprise interfaces with Angular, React and TypeScript.`;
html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
html = html.replace(/(<meta name="description" content=")[^"]*(")/, `$1${esc(desc)}$2`);
html = html.replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${esc(title)}$2`);
html = html.replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${esc(desc)}$2`);

if (check) {
  if (html !== before) {
    console.error("index.html is out of date with content.json. Run: node build-content.mjs");
    process.exit(1);
  }
  console.log("index.html matches content.json");
} else {
  writeFileSync(join(root, "index.html"), html);
  console.log("wrote index.html");
}

/* ---------------- CV print sheet ---------------- */

const fontFile = (file) => readFileSync(join(root, "assets/fonts", file)).toString("base64");
const face = (family, weight, style, file) =>
  `@font-face{font-family:"${family}";font-style:${style};font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${fontFile(file)}) format("woff2")}`;

const fonts = [
  face("Inter Tight", 400, "normal", "inter-tight-normal-400.woff2"),
  face("Inter Tight", 500, "normal", "inter-tight-normal-500.woff2"),
  face("Inter Tight", 600, "normal", "inter-tight-normal-600.woff2"),
  face("Instrument Serif", 400, "italic", "instrument-serif-italic-400.woff2"),
  face("JetBrains Mono", 400, "normal", "jetbrains-mono-normal-400.woff2"),
  face("JetBrains Mono", 500, "normal", "jetbrains-mono-normal-500.woff2"),
].join("\n");

const roleCv = (r) => `      <article class="job">
        <div class="job__head">
          <h3>${esc(r.title)}</h3>
          <p class="mono">${esc(r.cv_dates)}</p>
        </div>
        <p class="job__org">${esc(r.company)}</p>
        <ul>
${r.bullets.map((b) => `          <li>${esc(plain(b))}</li>`).join("\n")}
        </ul>
      </article>`;

const projectCv = (p) => `      <article class="proj">
        <div class="job__head">
          <h3>${esc(p.title)}${p.foot.url ? ` <a class="proj__link" href="${p.foot.url}">${ARROW}</a>` : ""}</h3>
          ${p.dates ? `<p class="mono">${esc(p.dates)}</p>` : ""}
        </div>
        <p class="proj__stack mono">${p.stack.map(esc).join(" · ")}</p>
        <p class="proj__body">${esc(plain(p.cv_line || p.body))}</p>
      </article>`;

const skillCv = (g) => `      <div class="skill">
        <p class="mono skill__label">${esc(g.label)}</p>
        <p>${g.items.map(esc).join(", ")}</p>
      </div>`;

const cv = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(person.name)} - ${esc(person.headline)} - CV</title>
<style>
${fonts}
:root{
  --paper:#f8f5ed; --ink:#14130f; --muted:#5f5c53; --rule:rgba(20,19,15,.16); --rule-2:rgba(20,19,15,.08);
  --accent:#2f4bff; --sans:"Inter Tight","Helvetica Neue",Arial,sans-serif;
  --serif:"Instrument Serif",Georgia,serif; --mono:"JetBrains Mono",ui-monospace,monospace;
}
@page{ size:A4; margin:0 }
*{ box-sizing:border-box }
html,body{ margin:0; padding:0 }
body{
  background:var(--paper); color:var(--ink); font-family:var(--sans);
  font-size:9.5pt; line-height:1.44; -webkit-font-smoothing:antialiased;
}
.sheet{ width:210mm; min-height:297mm; padding:14mm 15mm 12mm; position:relative }
.mono{ font-family:var(--mono); font-size:7.2pt; letter-spacing:.13em; text-transform:uppercase; color:var(--muted); margin:0 }
header{ border-bottom:1.5px solid var(--ink); padding-bottom:6mm; margin-bottom:5.5mm; position:relative }
header::after{ content:""; position:absolute; left:0; bottom:-1.5px; width:34mm; height:3px; background:var(--accent) }
h1{ font-size:30pt; font-weight:600; letter-spacing:-.035em; line-height:1; margin:0 }
h1 em{ font-family:var(--serif); font-style:italic; font-weight:400; letter-spacing:-.01em }
.role-line{ display:flex; align-items:baseline; gap:10px; margin-top:3.2mm }
.role-line p{ margin:0 }
.role-line .mono{ letter-spacing:.09em }
.role-line .hl{ font-size:10.5pt; font-weight:500; letter-spacing:-.01em }
.role-line .dot{ width:4px; height:4px; border-radius:50%; background:var(--accent); display:inline-block }
.contact{ margin-top:3.6mm; display:flex; flex-wrap:wrap; gap:4mm 6mm }
.contact span{ font-family:var(--mono); font-size:7.6pt; letter-spacing:.06em; text-transform:none; color:var(--muted) }
.contact span b{ color:var(--ink); font-weight:400 }
.contact a{ color:inherit; text-decoration:none }
.summary{ font-size:10pt; line-height:1.5; max-width:100%; margin:0 0 6mm; letter-spacing:-.005em }
h2{ display:flex; align-items:baseline; gap:8px; margin:0 0 3.2mm; font-size:12.5pt; font-weight:600; letter-spacing:-.02em }
h2 .num{ font-family:var(--mono); font-size:7.2pt; letter-spacing:.13em; color:var(--accent); font-weight:400 }
h2::after{ content:""; flex:1; height:1px; background:var(--rule); transform:translateY(-3px) }
section{ margin-bottom:4.2mm }
.job,.proj{ break-inside:avoid; page-break-inside:avoid }
.job{ padding-top:3.6mm; border-top:1px solid var(--rule-2) }
.job:first-of-type{ padding-top:0; border-top:0 }
.job + .job{ margin-top:3.4mm }
.job__head{ display:flex; justify-content:space-between; align-items:baseline; gap:12px }
.job h3{ margin:0; font-size:10.8pt; font-weight:600; letter-spacing:-.015em }
.job__org{ margin:1mm 0 0; font-size:9pt; color:var(--muted) }
.job ul{ margin:1.8mm 0 0; padding:0; list-style:none; display:grid; gap:1.2mm }
.job li{ position:relative; padding-left:5mm; color:#3b3831; line-height:1.4 }
.job li::before{ content:""; position:absolute; left:0; top:.62em; width:2.6mm; height:1px; background:var(--accent) }
.proj{ padding-top:2.6mm; border-top:1px solid var(--rule-2) }
.proj:first-of-type{ padding-top:0; border-top:0 }
.proj + .proj{ margin-top:2mm }
.proj__stack{ margin:0.8mm 0 1.1mm; letter-spacing:.07em }
.proj__body{ margin:0; color:#3b3831; line-height:1.38 }
.proj__link{ color:var(--accent); text-decoration:none; font-size:9pt }
.grid{ display:grid; grid-template-columns:1fr 1fr; gap:5mm 10mm }
.skill{ margin-bottom:1.8mm }
.skill__label{ margin-bottom:1mm; color:var(--ink); letter-spacing:.14em }
.skill p{ margin:0; color:#3b3831; line-height:1.4 }
.edu-item{ margin-bottom:2.6mm }
.edu-item h3{ margin:0; font-size:10pt; font-weight:600; letter-spacing:-.01em }
.edu-item p{ margin:.8mm 0 0; color:var(--muted); line-height:1.4 }
footer{ margin-top:auto; padding-top:6mm; border-top:1px solid var(--rule-2); display:flex; justify-content:space-between }
footer span{ font-family:var(--mono); font-size:6.8pt; letter-spacing:.12em; text-transform:uppercase; color:var(--muted) }
</style>
</head>
<body>
<div class="sheet">
  <header>
    <h1>${esc(person.name.split(" ")[0])} <em>${esc(person.name.split(" ").slice(1).join(" "))}</em></h1>
    <div class="role-line">
      <span class="dot"></span>
      <p class="hl">${esc(person.headline)}</p>
      <p class="mono">${esc(person.location)}</p>
    </div>
    <div class="contact">
      <span><a href="tel:${person.phone_tel}"><b>${person.phone}</b></a></span>
      <span><a href="mailto:${person.email}">${person.email}</a></span>
      <span><a href="${person.links.github}">github.com/alielzoghby</a></span>
      <span><a href="${person.links.linkedin}">linkedin.com/in/ali-sahmed</a></span>
      <span><a href="${person.links.portfolio}">alielzoghby.github.io/portfolio</a></span>
    </div>
  </header>

  <p class="summary">${esc(person.cv_summary)}</p>

  <section>
    <h2><span class="num">01</span> Experience</h2>
${experience.map(roleCv).join("\n")}
  </section>

  <section>
    <h2><span class="num">02</span> Selected projects</h2>
${projects.map(projectCv).join("\n")}
  </section>

  <section>
    <h2><span class="num">03</span> Toolkit</h2>
    <div class="grid">
${skills.map(skillCv).join("\n")}
    </div>
  </section>

  <section>
    <h2><span class="num">04</span> Education &amp; languages</h2>
    <div class="grid">
      <div>
${education
  .map(
    (e) => `        <div class="edu-item">
          <h3>${esc(e.title)}</h3>
          <p>${esc((e.kind && e.kind !== e.title ? e.kind + ", " : "") + e.institution)}${e.dates ? ", " + esc(e.dates) : ""}</p>
        </div>`
  )
  .join("\n")}
      </div>
      <div>
        <div class="edu-item">
          <h3>Languages</h3>
          <p>${languages.map((l) => `${esc(l.name)} (${esc(l.level.toLowerCase())})`).join(" · ")}</p>
        </div>
      </div>
    </div>
  </section>

  <footer>
    <span>${esc(person.name)} / ${esc(person.headline)}</span>
    <span>Updated Dec 2026</span>
  </footer>
</div>
</body>
</html>
`;

if (check) {
  console.log("cv sheet not checked (build output only)");
} else {
  mkdirSync(join(root, ".build"), { recursive: true });
  writeFileSync(join(root, ".build/cv.html"), cv);
  console.log("wrote .build/cv.html");
}
