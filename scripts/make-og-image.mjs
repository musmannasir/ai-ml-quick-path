// Makes public/assets/og-image.png: the 1200 x 630 picture shown when a page is shared on social media or in chat apps.
// It is made once and committed (the build only copies it). Run again only when the wording or colours change:
//   node scripts/make-og-image.mjs        (needs Playwright and Microsoft Edge; set PW_CHANNEL to use another browser)
//   node scripts/make-og-image.mjs logo   makes public/assets/logo.png (512 x 512, for structured data) and
//                                         public/favicon.ico (16, 32 and 48 pixels) from favicon.svg
import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'assets', 'og-image.png');
const html = `<!doctype html><meta charset="utf-8"><style>
html, body { margin: 0; width: 1200px; height: 630px; }
body { font-family: "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif; color: #fff;
  background: linear-gradient(135deg, #0b4f4a 0%, #0f766e 55%, #14938a 100%); position: relative; overflow: hidden; }
.dots { position: absolute; right: -40px; top: -40px; width: 520px; height: 520px; opacity: .16;
  background-image: radial-gradient(#fff 3px, transparent 4px); background-size: 34px 34px; }
.wrap { position: absolute; left: 80px; top: 70px; right: 80px; bottom: 70px; display: flex; flex-direction: column; justify-content: space-between; }
.badge { width: 92px; height: 92px; border-radius: 20px; background: #fff; color: #0f766e; font-weight: 800; font-size: 44px; display: grid; place-items: center; }
h1 { font-size: 88px; line-height: 1.04; margin: 0 0 22px; font-weight: 800; letter-spacing: -1px; }
p { font-size: 36px; line-height: 1.3; margin: 0; max-width: 940px; color: #e3f4f2; }
.chips { display: flex; gap: 14px; }
.chips span { font-size: 28px; font-weight: 650; border: 2px solid rgba(255,255,255,.7); border-radius: 999px; padding: 8px 22px; }
</style><div class="dots"></div><div class="wrap">
<div class="badge">AI</div>
<div><h1>AI &amp; ML Quick Path</h1><p>A free guide from first steps to industry projects.</p></div>
<div class="chips"><span>Python</span><span>.NET (C#)</span><span>Live simulations</span></div></div>`;

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
if (process.argv[2] === 'logo') {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
  const source = readFileSync(join(root, 'favicon.svg'), 'utf8');
  const draw = async (size) => {
    const tab = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await tab.setContent(`<!doctype html><style>html, body { margin: 0; }</style>${source.replace('<svg ', `<svg width="${size}" height="${size}" `)}`);
    const png = await tab.screenshot({ type: 'png', omitBackground: true });
    await tab.close();
    return png;
  };
  writeFileSync(join(root, 'assets', 'logo.png'), await draw(512));
  // An .ico file is a short directory followed by the pictures; PNG pictures are allowed inside it.
  const sizes = [16, 32, 48], images = [];
  for (const size of sizes) images.push(await draw(size));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  sizes.forEach((size, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at); head.writeUInt8(size, at + 1); head.writeUInt16LE(1, at + 4); head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(images[i].length, at + 8); head.writeUInt32LE(offset, at + 12);
    offset += images[i].length;
  });
  writeFileSync(join(root, 'favicon.ico'), Buffer.concat([head, ...images]));
  await browser.close();
  console.log('written', join(root, 'assets', 'logo.png'), 'and', join(root, 'favicon.ico'));
  process.exit(0);
}
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.screenshot({ path: OUT, type: 'png' });
await browser.close();
console.log('written', OUT);
