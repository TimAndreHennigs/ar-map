# AR Experience — 5 targets → model + audio

Static A-Frame + MindAR prototype. No backend, no build step. Deploy on GitHub Pages.

## Files to drop in (code already references these paths)

    targets.mind                     ← compiled from your 5 target images
    assets/models/target0.glb … target4.glb
    assets/audio/target0.mp3  … target4.mp3

Index in each filename = MindAR `targetIndex`. Keep the naming and you never
touch the code.

## Compile targets.mind

Use the MindAR image compiler: https://hiukim.github.io/mind-ar-js-doc/tools/compile
Upload all 5 target images IN ORDER (0..4), export the single `targets.mind`,
put it next to `index.html`.

## Tweak points (all commented in the files)

- Per-target model scale / position / rotation → `index.html`, target blocks.
- `maxTrack` (simultaneous targets) → `index.html`, `mindar-image=...`. Lower to 1 for best perf.
- Lighting intensity if models look dark/flat → `index.html`, the two `light` entities.
- Add `loop` to any `<audio>` in `index.html` to repeat that narration.
