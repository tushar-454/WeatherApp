# WeatherApp artwork

Original artwork generated with the built-in imagegen tool. No stock or Apple artwork was downloaded.

## Generation prompt

Use case: logo-brand. Create original premium minimalist weather brand mark for a blue weather mobile app. Deliver one centered white softly rounded cloud with a small warm golden sun peeking from behind its upper right, clean elegant silhouette, subtle restrained dimensional shading, soft white #F3F9FF, warm #FFD58A. Transparent background, no blue tile, no frame, no text, no rays, no extra shapes or decorations. Balanced recognizability at 32 pixels. Cloud and sun together occupy central 75% of a square 1024x1024 canvas with generous transparent padding. Cloud has a distinctive broad low base and two gently asymmetric rounded lobes. Calm polished original design, not a copy of any existing branded icon. Clean crisp edges; no external shadow or glow beyond silhouette. Used for adaptive icon foreground and native splash over navy #1c3d5b.

## Finishing and exports

The generated transparency had extraction fringe. A follow-up image edit requested clean edges, but retained artifacts. The selected original `generated-mark.png` was therefore clipped using `contour.svg`, which follows its cloud and sun silhouette, before resizing with Lanczos interpolation. `background.svg` provides the atmospheric blue gradient. Cached Sharp tooling handled deterministic clipping, compositing, alpha-only monochrome conversion and PNG export; no app dependencies were added.

All runtime assets are 1024 × 1024 PNGs. `icon.png` and `android-adaptive-background.png` are opaque RGB. Foreground, monochrome and splash assets are RGBA with transparent padding. The iOS and main icon intentionally share the same opaque square file without pre-rounded corners. Light and dark splash use the same high-contrast logo rather than duplicate files.

The trimmed mark is centered at widths of 720 px (main icon), 508 px (adaptive foreground) and 820 px (splash logo). Adaptive nontransparent pixels fit within the central circle of diameter 66/108 of the canvas. The monochrome image is white RGB with the foreground alpha preserved.

`../preview.png` is a static design review sheet, showing small launcher sizes, circular and rounded adaptive masks, and light/dark splash compositions. It is not a device screenshot. Native OS rendering still requires a release build.
