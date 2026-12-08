#!/usr/bin/env node
/**
 * Renders .build/cv.html (generated from content.json by build-content.mjs)
 * to Ali-Darwish-CV.pdf using headless Chrome, so the PDF and the site share
 * one design language: Inter Tight, Instrument Serif, JetBrains Mono.
 */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { existsSync } from "node:fs";

const root = dirname(fileURLToPath(import.meta.url));
const sheet = join(root, ".build/cv.html");
const out = join(root, "Ali-Darwish-CV.pdf");

if (!existsSync(sheet)) {
  console.error(".build/cv.html missing - run: node build-content.mjs");
  process.exit(1);
}

const chrome = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]
  .find((bin) => {
    try { execFileSync("which", [bin], { stdio: "ignore" }); return true; } catch { return false; }
  });
if (!chrome) { console.error("no Chrome/Chromium found"); process.exit(1); }

execFileSync(chrome, [
  "--headless=new",
  "--disable-gpu",
  "--no-sandbox",
  "--hide-scrollbars",
  "--no-pdf-header-footer",
  "--virtual-time-budget=4000",
  `--print-to-pdf=${out}`,
  `file://${sheet}`,
], { stdio: "inherit" });

console.log(`wrote ${out}`);
