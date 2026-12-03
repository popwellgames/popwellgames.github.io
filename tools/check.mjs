// Site check: every page of the site at a desktop width and four phone widths.
// Fails on a page wider than the screen, a broken internal link or #anchor, or a picture that
// does not load; writes full-page screenshots to judge spacing and looks by eye.
// Usage: node tools/check.mjs [outDir=.check]   (Chrome must be installed; audio muted)
import { chromium } from 'playwright';
import { readFileSync, readdirSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(process.argv[2] ?? join(root, '.check'));
const WIDTHS = [1366, 430, 390, 360, 320];
const SKIP = new Set(['.git', 'node_modules', 'tools', '.check']);

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return name.endsWith('.html') ? [p] : [];
  });
}

const problems = [];
const pages = htmlFiles(root);
mkdirSync(outDir, { recursive: true });

// Links and anchors, read from the files themselves.
const idsOf = (file) => new Set([...readFileSync(file, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
for (const file of pages) {
  const html = readFileSync(file, 'utf8');
  for (const [, href] of html.matchAll(/\shref="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:)/.test(href)) continue;
    const [path, hash] = href.split('#');
    const target = path ? resolve(dirname(file), path) : file;
    const rel = relative(root, file);
    if (!existsSync(target)) { problems.push(`${rel}: link to a missing file: ${href}`); continue; }
    if (statSync(target).isDirectory()) { problems.push(`${rel}: link to a folder (opens a file list from disk): ${href}`); continue; }
    if (hash && target.endsWith('.html') && !idsOf(target).has(hash)) problems.push(`${rel}: no #${hash} in ${relative(root, target)}`);
  }
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
for (const file of pages) {
  const rel = relative(root, file).split(sep).join('/');
  for (const width of WIDTHS) {
    const page = await browser.newPage({ viewport: { width, height: 860 } });
    await page.addInitScript(() => sessionStorage.setItem('door', '1')); // the roller door stays open
    await page.goto(pathToFileURL(file).href);
    await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; }));
    await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
    const r = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
      broken: [...document.images].filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')),
      wide: [...document.querySelectorAll('body *')]
        .filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1 && !e.closest('.tape, .reel, .door, svg'); })
        .slice(0, 4).map((e) => `${e.tagName.toLowerCase()}.${e.className}`),
    }));
    if (r.scrollW > width) problems.push(`${rel} @${width}: page is ${r.scrollW} px wide (${r.wide.join(', ') || 'see screenshot'})`);
    if (width === WIDTHS[0]) for (const src of r.broken) problems.push(`${rel}: picture does not load: ${src}`);
    const shot = join(outDir, `${rel.replace(/[\/.]/g, '_')}-${width}.png`);
    await page.screenshot({ path: shot, fullPage: true });
    console.log(`${rel.padEnd(28)} ${String(width).padStart(4)} px  height ${r.height}`);
    await page.close();
  }
}
await browser.close();

console.log(`\nScreenshots: ${outDir}`);
if (problems.length) { console.log(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`); process.exit(1); }
console.log('No problems found.');
