#!/usr/bin/env node
/**
 * FORGER — Local CC0 Artwork Pipeline
 * Downloads 9 public-domain masterpieces into /public/art/raw/
 * and converts them into crisp 16-bit pixelated 320px PNGs in /public/art/
 * using nearest-neighbor upscaling (zero blur).
 * Automatically generates a recognizable high-contrast 16-bit pixel-art
 * fallback PNG if any upstream download fails.
 */

import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const RAW_DIR = path.join(ROOT, "public", "art", "raw");
const OUT_DIR = path.join(ROOT, "public", "art");

const USER_AGENT =
  "ForgerMuseumGame/1.0 (https://forger.game; museum-curator@forger.game) Node.js";

const TARGET_WIDTH = 320;
const PIXEL_BLOCK = 4; // 80px grid upscaled 4x -> 320px crisp 16-bit pixels

const ARTWORKS = [
  {
    id: "girl-with-pearl-earring",
    filename: "girl-with-pearl-earring.png",
    urls: [
      "https://commons.wikimedia.org/wiki/Special:FilePath/1665_Girl_with_a_Pearl_Earring.jpg?width=640",
      "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/1665_Girl_with_a_Pearl_Earring.jpg/640px-1665_Girl_with_a_Pearl_Earring.jpg",
    ],
  },
  {
    id: "the-scream",
    filename: "the-scream.png",
    urls: [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Edvard_Munch,_1893,_The_Scream,_oil,_tempera_and_pastel_on_cardboard,_91_x_73_cm,_National_Gallery_of_Norway.jpg?width=640",
      "https://commons.wikimedia.org/wiki/Special:FilePath/The_Scream.jpg?width=640",
    ],
  },
  {
    id: "mona-lisa",
    filename: "mona-lisa.png",
    urls: [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg?width=640",
      "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg/640px-Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg",
    ],
  },
  {
    id: "starry-night",
    filename: "starry-night.png",
    urls: [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg?width=640",
      "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg/640px-Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg",
    ],
  },
  {
    id: "american-gothic",
    filename: "american-gothic.png",
    urls: [
      "https://www.artic.edu/iiif/2/b272df73-a965-ac37-4172-be4e99483637/full/640,/0/default.jpg",
      "https://commons.wikimedia.org/wiki/Special:FilePath/Grant_Wood_-_American_Gothic_-_Google_Art_Project.jpg?width=640",
    ],
  },
  {
    id: "great-wave",
    filename: "great-wave.png",
    urls: [
      "https://www.artic.edu/iiif/2/3c27b499-af56-f0d5-93b5-a7f2f1ad5813/full/640,/0/default.jpg",
      "https://commons.wikimedia.org/wiki/Special:FilePath/Tsunami_by_hokusai_19th_century.jpg?width=640",
    ],
  },
  {
    id: "son-of-man",
    filename: "son-of-man.png",
    urls: [
      "https://upload.wikimedia.org/wikipedia/en/e/e5/Magritte_TheSonOfMan.jpg",
      "https://commons.wikimedia.org/wiki/Special:FilePath/The_Son_of_Man.jpg?width=640",
    ],
  },
  {
    id: "birth-of-venus",
    filename: "birth-of-venus.png",
    urls: [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Sandro_Botticelli_-_La_nascita_di_Venere_-_Google_Art_Project_-_edited.jpg?width=640",
    ],
  },
  {
    id: "self-portrait-van-gogh",
    filename: "self-portrait-van-gogh.png",
    urls: [
      "https://www.artic.edu/iiif/2/26d3cea8-44c0-bfbd-a91a-19a007517152/full/640,/0/default.jpg",
      "https://commons.wikimedia.org/wiki/Special:FilePath/Vincent_van_Gogh_-_Self-Portrait_-_Google_Art_Project_(454045).jpg?width=640",
    ],
  },
];

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function downloadImage(urls) {
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "image/jpeg,image/png,image/webp,image/*;q=0.8",
        },
        redirect: "follow",
        signal: AbortSignal.timeout(20000),
      });

      if (!res.ok) {
        console.warn(`  [HTTP ${res.status}] ${url}`);
        continue;
      }

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.startsWith("image/")) {
        console.warn(`  [Non-image ${contentType}] ${url}`);
        continue;
      }

      const arrayBuffer = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      if (buffer.length < 4000) {
        console.warn(`  [Too small: ${buffer.length}b] ${url}`);
        continue;
      }

      return { buffer, contentType, url };
    } catch (err) {
      console.warn(`  [Fetch error] ${url}: ${err.message}`);
    }
  }
  return null;
}

/**
 * Pixelates an input image buffer to a crisp 16-bit 320px-wide PNG
 * using an 80px grid + palette quantization + nearest-neighbor upscale.
 */
async function pixelateBuffer(inputBuffer) {
  const image = sharp(inputBuffer).rotate();
  const meta = await image.metadata();
  if (!meta.width || !meta.height) {
    throw new Error("Could not read image dimensions");
  }

  const smallW = TARGET_WIDTH / PIXEL_BLOCK; // 80
  const smallH = Math.max(40, Math.round((smallW * meta.height) / meta.width));
  const outW = smallW * PIXEL_BLOCK; // 320
  const outH = smallH * PIXEL_BLOCK;

  // Step 1: Downscale to 16-bit pixel grid and quantize palette cleanly
  const quantizedSmall = await sharp(inputBuffer)
    .rotate()
    .resize(smallW, smallH, {
      fit: "fill",
      kernel: sharp.kernel.lanczos3,
    })
    .modulate({ saturation: 1.12 })
    .sharpen({ sigma: 0.6 })
    .png({
      palette: true,
      colours: 48,
      dither: 0.2,
    })
    .toBuffer();

  // Step 2: Upscale with nearest-neighbor for razor-sharp pixel blocks
  const finalPng = await sharp(quantizedSmall)
    .resize(outW, outH, {
      fit: "fill",
      kernel: sharp.kernel.nearest,
    })
    .png({ compressionLevel: 9 })
    .toBuffer();

  return { buffer: finalPng, width: outW, height: outH };
}

/**
 * Recognizable high-contrast 16-bit pixel-art SVG fallbacks (80px grid)
 * rendered cleanly at 320px via nearest-neighbor scaling.
 */
function buildFallbackSvg(id) {
  const scenes = {
    "girl-with-pearl-earring": `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 96" shape-rendering="crispEdges">
        <rect width="80" height="96" fill="#0d0b0a"/>
        <!-- Ochre coat -->
        <rect x="16" y="64" width="48" height="32" fill="#9c7a3c"/>
        <rect x="24" y="64" width="24" height="14" fill="#c49d52"/>
        <rect x="34" y="58" width="12" height="10" fill="#f0ece1"/>
        <!-- Blue headscarf & yellow drape -->
        <rect x="24" y="14" width="32" height="24" fill="#1f4e79"/>
        <rect x="20" y="20" width="36" height="14" fill="#2b6ca3"/>
        <rect x="46" y="24" width="16" height="30" fill="#d4a72c"/>
        <rect x="52" y="34" width="12" height="28" fill="#b8881e"/>
        <!-- Face -->
        <rect x="24" y="30" width="24" height="26" fill="#e6c39c"/>
        <rect x="26" y="34" width="18" height="18" fill="#f2d6b3"/>
        <!-- Eyes, nose, lips -->
        <rect x="28" y="38" width="4" height="3" fill="#1e1612"/>
        <rect x="38" y="38" width="4" height="3" fill="#1e1612"/>
        <rect x="33" y="42" width="3" height="5" fill="#c99b72"/>
        <rect x="30" y="49" width="8" height="3" fill="#b84a48"/>
        <!-- Iconic Pearl Earring -->
        <rect x="46" y="48" width="5" height="5" fill="#d9d6cc"/>
        <rect x="47" y="49" width="3" height="3" fill="#ffffff"/>
      </svg>`,
    "the-scream": `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 100" shape-rendering="crispEdges">
        <rect width="80" height="100" fill="#1e3554"/>
        <!-- Fiery sky bands -->
        <rect x="0" y="0" width="80" height="12" fill="#c93b2b"/>
        <rect x="0" y="10" width="80" height="10" fill="#e86a2c"/>
        <rect x="0" y="18" width="80" height="8" fill="#f2b84b"/>
        <rect x="0" y="24" width="80" height="8" fill="#d94e2a"/>
        <!-- Swirling fjord -->
        <rect x="12" y="34" width="56" height="22" fill="#2c4e78"/>
        <rect x="24" y="38" width="36" height="8" fill="#46709e"/>
        <!-- Diagonal bridge -->
        <polygon points="0,42 80,82 80,100 0,100" fill="#5e3a22"/>
        <polygon points="0,48 80,88 80,94 0,54" fill="#8f5c34"/>
        <!-- Screaming figure -->
        <rect x="30" y="60" width="20" height="40" fill="#16141a"/>
        <rect x="32" y="38" width="16" height="22" fill="#d9c698"/>
        <rect x="34" y="36" width="12" height="22" fill="#e8d8ad"/>
        <!-- Hands on cheeks -->
        <rect x="28" y="44" width="5" height="16" fill="#c7b282"/>
        <rect x="47" y="44" width="5" height="16" fill="#c7b282"/>
        <!-- Eyes & O-mouth -->
        <rect x="35" y="43" width="3" height="3" fill="#16141a"/>
        <rect x="42" y="43" width="3" height="3" fill="#16141a"/>
        <rect x="37" y="50" width="6" height="8" fill="#16141a"/>
      </svg>`,
    "mona-lisa": `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 112" shape-rendering="crispEdges">
        <rect width="80" height="112" fill="#4b6358"/>
        <rect x="0" y="0" width="80" height="36" fill="#6d877a"/>
        <rect x="0" y="36" width="80" height="30" fill="#594a36"/>
        <!-- Dark veil & hair -->
        <rect x="22" y="14" width="36" height="48" fill="#1c1612"/>
        <!-- Face -->
        <rect x="29" y="20" width="22" height="28" fill="#d9b484"/>
        <rect x="31" y="22" width="18" height="24" fill="#e6c496"/>
        <!-- Eyes & enigmatic smile -->
        <rect x="33" y="30" width="4" height="2" fill="#241a14"/>
        <rect x="43" y="30" width="4" height="2" fill="#241a14"/>
        <rect x="35" y="40" width="10" height="2" fill="#7a4232"/>
        <rect x="34" y="39" width="2" height="2" fill="#7a4232"/>
        <rect x="44" y="39" width="2" height="2" fill="#7a4232"/>
        <!-- Chest & dark gown -->
        <rect x="30" y="48" width="20" height="14" fill="#d4ab79"/>
        <rect x="16" y="60" width="48" height="52" fill="#241d17"/>
        <!-- Folded hands -->
        <rect x="26" y="84" width="28" height="10" fill="#d4ab79"/>
      </svg>`,
    "starry-night": `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 64" shape-rendering="crispEdges">
        <rect width="80" height="64" fill="#172c54"/>
        <!-- Swirling sky -->
        <rect x="10" y="14" width="38" height="10" fill="#2d5a9e"/>
        <rect x="18" y="18" width="24" height="6" fill="#5d94d4"/>
        <rect x="36" y="22" width="26" height="8" fill="#3a6eb5"/>
        <!-- Stars & Crescent Moon -->
        <rect x="62" y="6" width="12" height="12" fill="#f2c94c"/>
        <rect x="64" y="8" width="6" height="6" fill="#172c54"/>
        <rect x="26" y="6" width="6" height="6" fill="#f5de7a"/>
        <rect x="44" y="10" width="5" height="5" fill="#f5de7a"/>
        <rect x="12" y="26" width="5" height="5" fill="#f5de7a"/>
        <!-- Rolling hills & village -->
        <rect x="0" y="44" width="80" height="20" fill="#101d38"/>
        <rect x="34" y="48" width="38" height="14" fill="#1d2f52"/>
        <rect x="48" y="34" width="3" height="24" fill="#2c3e66"/>
        <rect x="38" y="52" width="4" height="4" fill="#f2c94c"/>
        <rect x="56" y="54" width="4" height="4" fill="#f2c94c"/>
        <!-- Cypress tree -->
        <rect x="10" y="16" width="10" height="48" fill="#0d1712"/>
        <rect x="13" y="6" width="5" height="14" fill="#0d1712"/>
      </svg>`,
    "american-gothic": `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 96" shape-rendering="crispEdges">
        <rect width="80" height="96" fill="#7aa6c2"/>
        <!-- White farmhouse & gothic window -->
        <polygon points="40,8 72,38 72,96 8,96 8,38" fill="#ebe3d0"/>
        <rect x="35" y="22" width="10" height="16" fill="#2b2622"/>
        <!-- Woman (left) -->
        <rect x="14" y="42" width="18" height="22" fill="#e6c39c"/>
        <rect x="14" y="38" width="18" height="8" fill="#d9b26a"/>
        <rect x="10" y="64" width="26" height="32" fill="#2b2420"/>
        <rect x="14" y="68" width="18" height="28" fill="#8f5336"/>
        <!-- Man (right) -->
        <rect x="44" y="34" width="20" height="26" fill="#dfb68c"/>
        <rect x="47" y="43" width="5" height="4" fill="#222"/>
        <rect x="55" y="43" width="5" height="4" fill="#222"/>
        <rect x="38" y="60" width="32" height="36" fill="#1a1817"/>
        <rect x="46" y="62" width="16" height="24" fill="#e8e4dc"/>
        <!-- Pitchfork -->
        <rect x="40" y="54" width="2" height="42" fill="#5e4326"/>
        <rect x="34" y="54" width="14" height="3" fill="#7a7a7a"/>
        <rect x="34" y="42" width="2" height="14" fill="#7a7a7a"/>
        <rect x="40" y="42" width="2" height="14" fill="#7a7a7a"/>
        <rect x="46" y="42" width="2" height="14" fill="#7a7a7a"/>
      </svg>`,
    "great-wave": `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 56" shape-rendering="crispEdges">
        <rect width="80" height="56" fill="#e6d6b5"/>
        <rect x="0" y="0" width="80" height="18" fill="#d6c096"/>
        <!-- Mount Fuji -->
        <polygon points="48,40 58,28 68,40" fill="#1e3c6b"/>
        <polygon points="55,32 58,28 61,32" fill="#f5f0e4"/>
        <!-- Great Wave -->
        <rect x="0" y="36" width="80" height="20" fill="#173866"/>
        <rect x="4" y="14" width="38" height="26" fill="#1f4e8c"/>
        <rect x="28" y="10" width="22" height="14" fill="#2b6cb0"/>
        <!-- White foam claws -->
        <rect x="26" y="8" width="26" height="6" fill="#f5f0e4"/>
        <rect x="44" y="12" width="12" height="6" fill="#f5f0e4"/>
        <rect x="12" y="12" width="18" height="5" fill="#f5f0e4"/>
        <!-- Boats -->
        <rect x="18" y="38" width="26" height="4" fill="#b88b4a"/>
        <rect x="46" y="44" width="24" height="4" fill="#b88b4a"/>
      </svg>`,
    "son-of-man": `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 104" shape-rendering="crispEdges">
        <!-- Overcast sky -->
        <rect width="80" height="58" fill="#8ca6ba"/>
        <rect x="0" y="0" width="80" height="24" fill="#a8becf"/>
        <rect x="8" y="10" width="26" height="8" fill="#d9e3eb"/>
        <rect x="48" y="16" width="24" height="8" fill="#d9e3eb"/>
        <!-- Sea & Low stone wall -->
        <rect x="0" y="54" width="80" height="14" fill="#46657d"/>
        <rect x="0" y="68" width="80" height="36" fill="#7a746c"/>
        <rect x="0" y="68" width="80" height="4" fill="#9c958b"/>
        <!-- Black overcoat & white shirt & red tie -->
        <rect x="18" y="50" width="44" height="54" fill="#17171a"/>
        <rect x="33" y="50" width="14" height="22" fill="#f2efe9"/>
        <rect x="38" y="52" width="4" height="24" fill="#b82525"/>
        <!-- Face behind apple -->
        <rect x="29" y="28" width="22" height="24" fill="#e6c39c"/>
        <rect x="32" y="35" width="4" height="3" fill="#1e1612"/>
        <rect x="44" y="35" width="4" height="3" fill="#1e1612"/>
        <!-- Iconic Bowler Hat -->
        <rect x="27" y="10" width="26" height="16" fill="#141417"/>
        <rect x="22" y="24" width="36" height="4" fill="#141417"/>
        <rect x="30" y="13" width="8" height="4" fill="#2c2c33"/>
        <!-- Iconic Green Apple -->
        <rect x="31" y="31" width="18" height="18" fill="#5da832"/>
        <rect x="33" y="33" width="12" height="12" fill="#7bc949"/>
        <rect x="35" y="35" width="4" height="4" fill="#b2ed77"/>
        <rect x="39" y="26" width="2" height="6" fill="#4a3219"/>
        <rect x="41" y="27" width="6" height="4" fill="#3a7d20"/>
      </svg>`,
    "birth-of-venus": `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 52" shape-rendering="crispEdges">
        <rect width="80" height="26" fill="#a8c9cf"/>
        <rect x="0" y="26" width="80" height="26" fill="#5f8f8b"/>
        <!-- Scallop shell -->
        <rect x="28" y="36" width="24" height="12" fill="#d9c69e"/>
        <rect x="32" y="38" width="16" height="8" fill="#efe2c4"/>
        <!-- Venus -->
        <rect x="36" y="10" width="8" height="8" fill="#f0d1b0"/>
        <rect x="34" y="8" width="12" height="22" fill="#c77a32"/>
        <rect x="37" y="10" width="6" height="7" fill="#f0d1b0"/>
        <rect x="36" y="18" width="8" height="20" fill="#f0d1b0"/>
        <!-- Zephyr (left) -->
        <rect x="8" y="12" width="14" height="16" fill="#7c9eb8"/>
        <!-- Hora with cloak (right) -->
        <rect x="58" y="16" width="14" height="28" fill="#d98c7a"/>
      </svg>`,
    "self-portrait-van-gogh": `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 96" shape-rendering="crispEdges">
        <!-- Swirling turquoise background -->
        <rect width="80" height="96" fill="#4f8f96"/>
        <rect x="6" y="10" width="24" height="8" fill="#6db0b8"/>
        <rect x="48" y="18" width="26" height="8" fill="#6db0b8"/>
        <rect x="10" y="34" width="20" height="8" fill="#3a7278"/>
        <rect x="52" y="42" width="22" height="8" fill="#3a7278"/>
        <!-- Jacket -->
        <rect x="14" y="64" width="52" height="32" fill="#2c4e6b"/>
        <rect x="32" y="64" width="16" height="32" fill="#3c678a"/>
        <!-- Face & Reddish-Orange Beard/Hair -->
        <rect x="26" y="16" width="28" height="16" fill="#c75c24"/>
        <rect x="28" y="26" width="24" height="28" fill="#e6be8a"/>
        <rect x="26" y="44" width="28" height="20" fill="#c75c24"/>
        <rect x="30" y="48" width="20" height="14" fill="#d97236"/>
        <!-- Intense eyes -->
        <rect x="32" y="35" width="4" height="3" fill="#1e3b38"/>
        <rect x="44" y="35" width="4" height="3" fill="#1e3b38"/>
        <rect x="37" y="46" width="6" height="2" fill="#9e3e24"/>
      </svg>`,
  };

  return (
    scenes[id] ||
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" shape-rendering="crispEdges">
      <rect width="80" height="80" fill="#1e1915"/>
      <rect x="10" y="10" width="60" height="60" fill="#d4af37"/>
      <rect x="16" y="16" width="48" height="48" fill="#f4ebd9"/>
    </svg>`
  );
}

async function generateFallbackPng(id) {
  const svg = buildFallbackSvg(id);
  const svgBuf = Buffer.from(svg, "utf8");
  const meta = await sharp(svgBuf).metadata();
  const smallW = TARGET_WIDTH / PIXEL_BLOCK; // 80
  const smallH = Math.round((smallW * (meta.height || 80)) / (meta.width || 80));
  const outW = smallW * PIXEL_BLOCK;
  const outH = smallH * PIXEL_BLOCK;

  const smallPng = await sharp(svgBuf)
    .resize(smallW, smallH, { fit: "fill", kernel: sharp.kernel.nearest })
    .png()
    .toBuffer();

  const finalPng = await sharp(smallPng)
    .resize(outW, outH, { fit: "fill", kernel: sharp.kernel.nearest })
    .png({ compressionLevel: 9 })
    .toBuffer();

  return { buffer: finalPng, width: outW, height: outH };
}

async function main() {
  await fs.mkdir(RAW_DIR, { recursive: true });
  await fs.mkdir(OUT_DIR, { recursive: true });

  console.log("FORGER CC0 Artwork Pipeline starting...\n");

  const results = [];

  for (const art of ARTWORKS) {
    console.log(`→ Processing ${art.id}...`);
    const downloaded = await downloadImage(art.urls);
    const outPath = path.join(OUT_DIR, art.filename);

    if (downloaded) {
      const ext = downloaded.contentType.includes("png") ? "png" : "jpg";
      const rawPath = path.join(RAW_DIR, `${art.id}.${ext}`);
      await fs.writeFile(rawPath, downloaded.buffer);

      try {
        const { buffer, width, height } = await pixelateBuffer(
          downloaded.buffer
        );
        await fs.writeFile(outPath, buffer);
        console.log(
          `  [OK: CC0] ${art.filename} (${width}x${height}px) from ${downloaded.url}`
        );
        results.push({ id: art.id, source: "cc0", width, height });
      } catch (err) {
        console.warn(`  [Pixelate error] ${err.message} — using 16-bit fallback`);
        const fb = await generateFallbackPng(art.id);
        await fs.writeFile(outPath, fb.buffer);
        results.push({ id: art.id, source: "fallback", width: fb.width, height: fb.height });
      }
    } else {
      console.warn(`  [Fallback] Generating crisp 16-bit pixel-art for ${art.id}`);
      const fb = await generateFallbackPng(art.id);
      await fs.writeFile(outPath, fb.buffer);
      results.push({ id: art.id, source: "fallback", width: fb.width, height: fb.height });
    }

    // Polite delay between Wikimedia/AIC requests to avoid rate limiting
    await sleep(450);
  }

  console.log("\nSummary:");
  for (const r of results) {
    console.log(`  - ${r.id.padEnd(24)} ${r.source.padEnd(10)} ${r.width}x${r.height}`);
  }
}

main().catch((err) => {
  console.error("Pipeline fatal error:", err);
  process.exit(1);
});
