# FORGER — Production Architecture & Development Plan

**FORGER** is a 16-bit retro museum daily web game where players memorize a public-domain masterpiece, forge the missing cutout piece in 30 seconds, and try to fool an AI art critic.

---

## Modular File Structure

```text
FORGER/
├── PLAN.md
├── package.json
├── next.config.ts
├── tsconfig.json
├── postcss.config.mjs
├── public/
│   └── art/
│       ├── raw/                          # Downloaded CC0 source images (gitignored or kept local)
│       ├── girl-with-pearl-earring.png   # Daily #1 (Easy)
│       ├── the-scream.png                # Daily #2 (Medium)
│       ├── mona-lisa.png                 # Daily #3 (Boss)
│       ├── starry-night.png              # Archive
│       ├── american-gothic.png           # Archive
│       ├── great-wave.png                # Archive
│       ├── son-of-man.png                # Archive
│       ├── birth-of-venus.png            # Archive
│       └── self-portrait-van-gogh.png    # Archive
├── scripts/
│   └── fetch-art.mjs                     # CC0 artwork downloader + nearest-neighbor 16-bit pixelator + fallback generator
└── src/
    ├── app/
    │   ├── layout.tsx                    # Root layout: Press Start 2P + Space Mono, metadata, viewport lock
    │   ├── globals.css                   # Retro museum CSS variables, Tailwind theme tokens, pixel borders, dvh lock
    │   ├── page.tsx                      # Entry route (Screen 1: Zero-Login Splash + challenge banner + game entry)
    │   └── debug-art/
    │       └── page.tsx                  # Temporary Phase 1 visual verification route for all 9 artworks & mask cutouts
    ├── components/
    │   ├── ui/
    │   │   ├── PixelFrame.tsx            # Reusable 16-bit stepped-border container (gold/velvet/cream/crimson variants)
    │   │   ├── PixelButton.tsx           # Tactile 16-bit pixel button with press state & variants
    │   │   └── PixelToast.tsx            # Crisp retro notification toast (e.g., iOS fullscreen tip)
    │   ├── shell/
    │   │   ├── MuseumShell.tsx           # Locked 100dvh mobile-first viewport centered in a desktop museum frame
    │   │   └── TopBar.tsx                # FORGER wordmark, streak badge (🔥), and 1-tap Fullscreen toggle
    │   └── screens/
    │       └── SplashScreen.tsx          # Screen 1: Zero-Login Splash, challenge banner, Daily Heist CTA, Restore Pass
    ├── data/
    │   └── artworks.ts                   # Typed catalog of 9 artworks (3 daily, 6 archive), masks, difficulty, 4-color palettes
    ├── hooks/
    │   └── useFullscreen.ts              # Cross-platform fullscreen toggle with iOS Safari detection
    └── lib/                              # (Phase 2+) Scoring engine, daily seed, localStorage streak/pass state, share URLs
```

---

## Phased Roadmap

### Phase 1: Foundation, Visual System, Artwork Pipeline & App Shell (Current)
1. **Project Initialization**: Next.js (App Router, TypeScript), Tailwind CSS v4, `sharp` for local image processing.
2. **16-Bit Retro Museum Theme & Typography**:
   - Colors: Deep Gallery Wall (`#14110f`), Velvet Panel (`#1e1915`), Antique Gold (`#d4af37`), Museum Cream (`#f4ebd9`), Crimson Alert (`#c93b3b`).
   - Fonts: `Press Start 2P` (display/headers) and `Space Mono` (readable body/metrics) via `next/font/google`.
   - Components: `PixelFrame` and `PixelButton` with crisp stepped pixel corners and tactile press states.
3. **Local CC0 Artwork Pipeline**:
   - `scripts/fetch-art.mjs` downloads 9 masterpieces from Wikimedia Commons / Art Institute of Chicago using a compliant `User-Agent` header into `/public/art/raw/`.
   - Pixelates each image to a crisp 320px-wide 16-bit PNG in `/public/art/` using nearest-neighbor upscaling (zero blur) and quantized pixel blocks.
   - Automatic high-contrast 16-bit pixel-art fallback generator if any upstream download fails.
   - `src/data/artworks.ts` defines metadata, same-origin `/art/...` paths, percentage-based focal cutout masks, and 4-color palettes.
4. **Responsive App Shell & Screen 1 (Splash)**:
   - Locked `100dvh` viewport with `overscroll-behavior: none`, centered in a desktop museum frame.
   - Top bar with pixel `FORGER` wordmark, streak badge (`🔥`), and 1-tap Fullscreen toggle (native `requestFullscreen()` + iOS Safari toast tip).
   - Zero-login Splash screen with 1-sentence goal, `[ START TODAY'S HEIST (3 ROUNDS) ]`, `[ Restore Pass ]`, and `?challenge=name&score=amount&art=id` gold challenge banner.
5. **Verification**: `npm run build` passes and `/debug-art` confirms all 9 pixelated paintings and cutout mask boxes align cleanly.

### Phase 2: Core Gameplay Loop & Pixel Forgery Canvas (Next)
- Memorization countdown timer (with peeking prevention) and cutout reveal.
- Touch-first 16-bit pixel canvas constrained to the cutout region using the artwork's 4-color palette, brush sizes, undo, and 30-second heist timer.

### Phase 3: AI Critic Appraisal, Scoring & Shareable Challenges
- Pixel/perceptual similarity scoring + witty museum critic verdict & dollar valuation.
- 3-round Daily Heist summary, streak persistence, and shareable `?challenge=...` links.

### Phase 4: Archive Gallery & Museum Pass
- Playable 6-painting Archive gallery, Restore Pass flow, and polish/audio SFX.
