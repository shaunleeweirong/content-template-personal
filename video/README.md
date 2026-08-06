# Infographic → MP4 / GIF

Turns any static infographic HTML in this repo into an **animated MP4 and GIF** with a
staggered top-to-bottom reveal. Same input as `daily-ai-news/render.mjs` (which makes the
still PNG) — this makes the moving version for feeds that favour video.

## Run it

```bash
npm i                                              # playwright + ffmpeg-static
node video/render-video.mjs path/to/infographic.html
node video/render-video.mjs daily/2026-07-22        # or a whole directory
```

Writes `<name>.mp4` and `<name>.gif` next to the HTML (or into `--outdir`).

## Options

| Flag | Default | What it does |
|---|---|---|
| `--format mp4\|gif\|both` | `both` | Which files to write |
| `--fps <n>` | `30` | MP4 frame rate |
| `--reveal <s>` | `7` | How long the staggered reveal takes |
| `--hold <s>` | `3` | Still frame held at the end |
| `--gif-fps <n>` | `15` | GIF frame rate |
| `--gif-width <px>` | `540` | GIF width; height follows the canvas ratio |
| `--gif-colors <n>` | `128` | GIF palette size (lower = smaller file) |
| `--gif-dither <mode>` | `bayer` | `none` \| `bayer` \| `sierra2_4a` |
| `--outdir <dir>` | next to the HTML | Where to write output |
| `--keep-frames` | off | Leave the PNG frames on disk for debugging |

A 1080×1350 infographic at the defaults gives a **10s video**: ~1 MB MP4 at full
resolution, ~650 KB GIF at half. Rendering takes about a minute.

## How it works

1. **Playwright** loads the HTML using the Chromium already on disk at `/opt/pw-browsers`.
2. The page is **normalised** — body padding and flex centring stripped, `.canvas` pinned
   so it can't flex-shrink — then measured, and the viewport is set to the canvas size
   rounded to even numbers (H.264 `yuv420p` needs even dimensions).
3. An **animation is built in the page** off the structure: each direct child of `.canvas`
   is a section, and repeated elements inside it (`li`, `.kpi`, `.card`, `.stat`, …) are
   staggered individually when there are between 2 and 40 of them. Everything is ordered
   top-to-bottom, left-to-right, and rises + fades in.
4. Every animation is **paused**, then for each frame `currentTime` is set to an exact
   timestamp and the frame is screenshotted. Nothing depends on wall-clock speed, so the
   same HTML always produces the same video.
5. **ffmpeg** (`ffmpeg-static`, no system install needed) encodes H.264 for the MP4 and a
   `split`/`palettegen`/`paletteuse` chain for the GIF.

No per-infographic markup or annotation is required — it reads whatever structure is there.

## Gotchas

- The capture is a **fixed rectangle**, not an element screenshot. The animation
  transforms `.canvas`, and an element screenshot would follow its transformed bounding
  box and change size between frames.
- The GIF is built in **one ffmpeg pass**. The usual two-pass form — write a palette PNG,
  feed it back as a second input — fails with `Internal bug, should not have happened` on
  the `ffmpeg-static` build, so the palette is generated inline via `split`.
- Frame 0 is intentionally near-empty (the reveal hasn't started). If you need a poster
  image, use the still PNG from `daily-ai-news/render.mjs`.
