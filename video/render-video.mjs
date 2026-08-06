// Turn a static infographic HTML file into an animated MP4 and/or GIF.
//
// Usage:
//   node video/render-video.mjs <file-or-dir> [options]
//
// Options:
//   --format mp4|gif|both   default: both
//   --fps <n>               video frame rate (default 30)
//   --reveal <seconds>      how long the staggered reveal takes (default 7)
//   --hold <seconds>        still frame held at the end (default 3)
//   --gif-fps <n>           gif frame rate (default 15)
//   --gif-width <px>        gif width; height follows the canvas ratio (default 540)
//   --gif-colors <n>        gif palette size, 2-256 (default 128 — smaller file)
//   --gif-dither <mode>     none|bayer|sierra2_4a (default bayer)
//   --outdir <dir>          where to write the videos (default: next to the HTML)
//   --keep-frames           leave the extracted PNG frames on disk for debugging
//
// The animation is driven off the Web Animations API with every animation paused,
// so each frame is rendered at an exact timestamp. Output is deterministic: the same
// HTML always produces the same video, no matter how fast the machine renders.
import { chromium } from 'playwright';
import ffmpegPath from 'ffmpeg-static';
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, dirname, basename, extname, resolve } from 'node:path';
import { tmpdir } from 'node:os';

// ---------------------------------------------------------------- args

const argv = process.argv.slice(2);
const inputs = [];
const opt = {
  format: 'both',
  fps: 30,
  reveal: 7,
  hold: 3,
  gifFps: 15,
  gifWidth: 540,
  gifColors: 128,
  gifDither: 'bayer',
  outdir: null,
  keepFrames: false,
};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  switch (a) {
    case '--format': opt.format = argv[++i]; break;
    case '--fps': opt.fps = Number(argv[++i]); break;
    case '--reveal': opt.reveal = Number(argv[++i]); break;
    case '--hold': opt.hold = Number(argv[++i]); break;
    case '--gif-fps': opt.gifFps = Number(argv[++i]); break;
    case '--gif-width': opt.gifWidth = Number(argv[++i]); break;
    case '--gif-colors': opt.gifColors = Number(argv[++i]); break;
    case '--gif-dither': opt.gifDither = argv[++i]; break;
    case '--outdir': opt.outdir = argv[++i]; break;
    case '--keep-frames': opt.keepFrames = true; break;
    default: inputs.push(a);
  }
}
if (!inputs.length) {
  console.error('Pass an HTML file or a directory. See the header of this file for options.');
  process.exit(1);
}
if (!['mp4', 'gif', 'both'].includes(opt.format)) {
  console.error(`--format must be mp4, gif or both (got "${opt.format}")`);
  process.exit(1);
}

const htmlFiles = [];
for (const a of inputs) {
  const s = statSync(a);
  if (s.isDirectory()) {
    for (const f of readdirSync(a).sort()) if (extname(f) === '.html') htmlFiles.push(join(a, f));
  } else if (extname(a) === '.html') {
    htmlFiles.push(a);
  }
}
if (!htmlFiles.length) { console.error('No .html files found.'); process.exit(1); }

// Reuse the Chromium already on disk in this environment rather than downloading one.
function findChromium() {
  if (process.env.PW_CHROMIUM && existsSync(process.env.PW_CHROMIUM)) return process.env.PW_CHROMIUM;
  const root = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  try {
    for (const d of readdirSync(root)) {
      if (!d.startsWith('chromium-')) continue;
      const p = join(root, d, 'chrome-linux', 'chrome');
      if (existsSync(p)) return p;
    }
  } catch {}
  return undefined; // fall back to Playwright's bundled path
}

// ---------------------------------------------------------- page prep

// These infographics are laid out for a screenshot: centred in a flex body with page
// padding. Inside a viewport sized to the canvas itself the canvas would flex-shrink,
// so pin it to its intended size and strip the surrounding chrome before measuring.
function normalizePage() {
  const canvas = document.querySelector('.canvas') || document.body;
  const style = document.createElement('style');
  style.textContent = `
    html, body { margin: 0 !important; padding: 0 !important; }
    body { display: block !important; }
    .canvas { flex: none !important; margin: 0 !important; }
  `;
  document.head.appendChild(style);
  // Carry the canvas's own background out to the page so the slight scale-up at the
  // start of the animation never reveals a mismatched sliver at the edges.
  const bg = getComputedStyle(canvas).backgroundColor;
  if (bg && bg !== 'rgba(0, 0, 0, 0)') document.body.style.background = bg;
  const r = canvas.getBoundingClientRect();
  return { width: Math.round(r.width), height: Math.round(r.height) };
}

// ---------------------------------------------------------- animation

// Runs inside the page. Finds the infographic's structural blocks, builds a staggered
// reveal over them, then pauses everything so the renderer can scrub frame by frame.
function buildAnimation({ revealMs }) {
  const canvas = document.querySelector('.canvas') || document.body;

  // Repeated small elements worth revealing one at a time inside a section.
  const ITEM_SELECTOR = [
    'li', '.kpi', '.card', '.item', '.story', '.stat', '.tile',
    '.row', '.metric', '.point', '.step', '.pill', '.chip',
  ].join(',');

  // Tier 1: the top-level bands of the layout (header, columns, footer...).
  const sections = Array.from(canvas.children).filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });

  // Tier 2: inside each section, stagger its repeated items when there is a sensible
  // number of them. Too few and the stagger is invisible; too many and it drags.
  const units = [];
  for (const section of sections) {
    const items = Array.from(section.querySelectorAll(ITEM_SELECTOR)).filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      // Skip nested matches — only animate the outermost item in a chain.
      return !el.parentElement?.closest?.(ITEM_SELECTOR) || el.closest(ITEM_SELECTOR) === el;
    });
    const inner = items.length >= 2 && items.length <= 40 ? items : [];
    units.push({ section, inner });
  }

  // Order everything top-to-bottom, left-to-right so the reveal reads naturally.
  const byPosition = (a, b) => {
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    return (ra.top - rb.top) || (ra.left - rb.left);
  };

  const timeline = [];
  for (const { section, inner } of units) {
    timeline.push({ el: section, kind: 'section' });
    for (const el of inner.sort(byPosition)) timeline.push({ el, kind: 'item' });
  }

  const anims = [];
  const add = (el, keyframes, timing) => {
    const a = el.animate(keyframes, { fill: 'both', easing: 'cubic-bezier(.22,.61,.36,1)', ...timing });
    a.pause();
    anims.push(a);
  };

  // Whole-canvas settle: a barely-there scale-down so the frame feels alive at t=0.
  // Scale only — fading the canvas itself would flash the page background, and the
  // sections underneath are already starting from opacity 0.
  add(canvas, [{ transform: 'scale(1.012)' }, { transform: 'scale(1)' }],
    { duration: 700, delay: 0 });

  // Stagger the reveal across the time we were given, leaving room for the last
  // element's own animation to finish inside the reveal window.
  const perStep = timeline.length > 1 ? Math.max(40, (revealMs - 900) / (timeline.length - 1)) : 0;

  timeline.forEach(({ el, kind }, i) => {
    const delay = 260 + i * perStep;
    const shift = kind === 'section' ? 26 : 14;
    add(el, [
      { opacity: 0, transform: `translateY(${shift}px)` },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: kind === 'section' ? 640 : 480, delay });
  });

  window.__anims = anims;
  window.__animEndMs = Math.max(...anims.map((a) => {
    const t = a.effect.getTiming();
    return Number(t.delay || 0) + Number(t.duration || 0);
  }));
  return { units: timeline.length, endMs: window.__animEndMs };
}

// ------------------------------------------------------------- render

const browser = await chromium.launch({ executablePath: findChromium() });
const results = [];

for (const file of htmlFiles) {
  const abs = resolve(file);
  const name = basename(file, '.html');
  const outDir = opt.outdir ? resolve(opt.outdir) : dirname(abs);
  mkdirSync(outDir, { recursive: true });

  const page = await browser.newPage({ viewport: { width: 1200, height: 1500 }, deviceScaleFactor: 1 });
  await page.goto('file://' + abs, { waitUntil: 'networkidle' });

  // Size the capture to the infographic canvas itself, rounded to even numbers so
  // H.264's yuv420p chroma subsampling is happy.
  const box = await page.evaluate(normalizePage);
  const width = Math.max(box.width - (box.width % 2), 400);
  const height = Math.max(box.height - (box.height % 2), 400);
  await page.setViewportSize({ width, height });

  const info = await page.evaluate(buildAnimation, { revealMs: opt.reveal * 1000 });

  const frameDir = join(tmpdir(), `infographic-frames-${name}-${process.pid}`);
  rmSync(frameDir, { recursive: true, force: true });
  mkdirSync(frameDir, { recursive: true });

  const revealFrames = Math.ceil((info.endMs / 1000) * opt.fps);
  const holdFrames = Math.ceil(opt.hold * opt.fps);
  const totalFrames = revealFrames + holdFrames;
  // Capture a fixed rectangle rather than the .canvas element: the animation puts a
  // transform on the canvas, and an element screenshot would track its transformed
  // bounding box and change size from frame to frame.
  const clip = { x: 0, y: 0, width, height };

  process.stdout.write(`${name}: ${info.units} reveal units, ${totalFrames} frames @ ${opt.fps}fps `);
  for (let f = 0; f < totalFrames; f++) {
    const t = Math.min(f * (1000 / opt.fps), info.endMs); // freeze on the last state during the hold
    await page.evaluate((ms) => { for (const a of window.__anims) a.currentTime = ms; }, t);
    await page.screenshot({ path: join(frameDir, `f${String(f).padStart(5, '0')}.png`), clip });
    if (f % 60 === 0) process.stdout.write('.');
  }
  process.stdout.write('\n');
  await page.close();

  const made = [];
  const run = (args) => execFileSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', ...args]);

  if (opt.format === 'mp4' || opt.format === 'both') {
    const out = join(outDir, `${name}.mp4`);
    run([
      '-framerate', String(opt.fps), '-i', join(frameDir, 'f%05d.png'),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      '-vf', `scale=${width}:${height}:flags=lanczos`,
      out,
    ]);
    made.push(out);
  }

  if (opt.format === 'gif' || opt.format === 'both') {
    const out = join(outDir, `${name}.gif`);
    // One pass with split/palettegen/paletteuse. The two-pass form that writes a
    // palette PNG and feeds it back as a second input fails with "Internal bug" on
    // the ffmpeg-static build, so the palette is generated inline instead.
    const dither = opt.gifDither === 'bayer' ? 'bayer:bayer_scale=3' : opt.gifDither;
    run([
      '-framerate', String(opt.fps), '-i', join(frameDir, 'f%05d.png'),
      '-lavfi', [
        `fps=${opt.gifFps},scale=${opt.gifWidth}:-2:flags=lanczos,split[a][b]`,
        `[a]palettegen=max_colors=${opt.gifColors}:stats_mode=diff[p]`,
        `[b][p]paletteuse=dither=${dither}:diff_mode=rectangle`,
      ].join(';'),
      '-loop', '0', out,
    ]);
    made.push(out);
  }

  if (!opt.keepFrames) rmSync(frameDir, { recursive: true, force: true });
  else console.log('  frames kept in', frameDir);

  for (const m of made) {
    const kb = Math.round(statSync(m).size / 1024);
    console.log(`  wrote ${m} (${kb} KB, ${width}x${height})`);
    results.push({ file: m, kb });
  }
}

await browser.close();
if (!results.length) process.exit(1);
