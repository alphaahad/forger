import {
  formatUsd,
  type PlaqueFrameStyle,
  type RoundAppraisal,
  type RoundSubmission,
} from "@/types/game";

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 4
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

const FRAME_THEMES: Record<
  PlaqueFrameStyle,
  {
    bg: string;
    panel: string;
    outerBorder: string;
    innerBorder: string;
    headerColor: string;
    subtitle: string;
    showFooterWatermark: boolean;
  }
> = {
  bronze: {
    bg: "#0A221B",
    panel: "#13382C",
    outerBorder: "#C28E52",
    innerBorder: "#1E5241",
    headerColor: "#E0AE72",
    subtitle: "CLASSIC BRONZE APPRAISAL",
    showFooterWatermark: true,
  },
  gold: {
    bg: "#0A221B",
    panel: "#13382C",
    outerBorder: "#F4C95D",
    innerBorder: "#9E7B22",
    headerColor: "#FFE49E",
    subtitle: "GILDED COLLECTOR EDITION",
    showFooterWatermark: true,
  },
  interpol: {
    bg: "#0A221B",
    panel: "#13382C",
    outerBorder: "#E04F5F",
    innerBorder: "#9E2B39",
    headerColor: "#FAF6EE",
    subtitle: "INTERPOL CLASSIFIED DOSSIER",
    showFooterWatermark: false,
  },
};

export async function renderSharePlaqueBlob({
  submission,
  appraisal,
  percentileLabel,
  streak,
  frameStyle = "bronze",
}: {
  submission: RoundSubmission;
  appraisal: RoundAppraisal;
  percentileLabel: string;
  streak: number;
  frameStyle?: PlaqueFrameStyle;
}): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const theme = FRAME_THEMES[frameStyle];

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  // 1. Emerald Vault background + subtle auction stripes
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle =
    frameStyle === "interpol"
      ? "rgba(224, 79, 95, 0.05)"
      : "rgba(30, 82, 65, 0.25)";
  for (let x = 0; x < W; x += 28) {
    ctx.fillRect(x, 0, 4, H);
  }

  // 2. Double pixel frame
  ctx.strokeStyle = theme.outerBorder;
  ctx.lineWidth = 12;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.strokeStyle = theme.innerBorder;
  ctx.lineWidth = 4;
  ctx.strokeRect(64, 64, W - 128, H - 128);

  // Corner rivets
  const rivets = [
    [82, 82],
    [W - 98, 82],
    [82, H - 98],
    [W - 98, H - 98],
  ];
  ctx.fillStyle = theme.outerBorder;
  for (const [rx, ry] of rivets) {
    ctx.fillRect(rx, ry, 16, 16);
  }

  // 3. Header
  ctx.textAlign = "center";
  ctx.fillStyle = theme.headerColor;
  ctx.font = 'bold 58px "Press Start 2P", monospace';
  ctx.fillText("FORGER", W / 2, 168);

  ctx.fillStyle = frameStyle === "interpol" ? "#E04F5F" : "#A3C2B7";
  ctx.font = 'bold 26px "Space Mono", monospace';
  ctx.fillText(theme.subtitle, W / 2, 218);

  // 4. Framed forged painting area
  const frameX = 150;
  const frameY = 270;
  const frameW = W - 300;
  const frameH = 820;

  ctx.fillStyle = theme.panel;
  ctx.fillRect(frameX, frameY, frameW, frameH);
  ctx.strokeStyle = theme.outerBorder;
  ctx.lineWidth = 12;
  ctx.strokeRect(frameX, frameY, frameW, frameH);

  const innerPad = 24;
  const innerX = frameX + innerPad;
  const innerY = frameY + innerPad;
  const innerW = frameW - innerPad * 2;
  const innerH = frameH - innerPad * 2;

  if (appraisal.confiscated) {
    ctx.fillStyle = "#1a1410";
    ctx.fillRect(innerX, innerY, innerW, innerH);

    ctx.save();
    ctx.translate(W / 2, innerY + innerH / 2);
    ctx.rotate(-0.14);
    ctx.fillStyle = "#c93b3b";
    ctx.fillRect(-310, -90, 620, 180);
    ctx.strokeStyle = "#f4ebd9";
    ctx.lineWidth = 8;
    ctx.strokeRect(-298, -78, 596, 156);
    ctx.fillStyle = "#f4ebd9";
    ctx.font = 'bold 34px "Press Start 2P", monospace';
    ctx.fillText("CONFISCATED", 0, -10);
    ctx.font = 'bold 28px "Press Start 2P", monospace';
    ctx.fillText("BY INTERPOL", 0, 44);
    ctx.restore();
  } else if (submission.compositeDataUrl) {
    try {
      const img = await loadImg(submission.compositeDataUrl);
      const scale = Math.min(innerW / img.width, innerH / img.height);
      const drawW = Math.round(img.width * scale);
      const drawH = Math.round(img.height * scale);
      const drawX = Math.round(innerX + (innerW - drawW) / 2);
      const drawY = Math.round(innerY + (innerH - drawH) / 2);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    } catch {
      ctx.fillStyle = "#26201b";
      ctx.fillRect(innerX, innerY, innerW, innerH);
    }
  }

  // 5. Artwork Title & Valuation
  ctx.fillStyle = "#FAF6EE";
  ctx.font = 'bold 30px "Space Mono", monospace';
  ctx.fillText(
    `${submission.artwork.title.toUpperCase()} (${submission.artwork.year})`,
    W / 2,
    1155
  );

  ctx.fillStyle = appraisal.valuationUsd >= 500 ? "#F4C95D" : "#E04F5F";
  ctx.font = 'bold 64px "Press Start 2P", monospace';
  ctx.fillText(formatUsd(appraisal.valuationUsd), W / 2, 1255);

  // Persona Stamp Badge
  const stampText = appraisal.personaStamp.toUpperCase();
  ctx.font = 'bold 24px "Press Start 2P", monospace';
  const stampW = Math.min(
    W - 200,
    Math.max(360, ctx.measureText(stampText).width + 72)
  );
  const stampX = (W - stampW) / 2;
  const stampY = 1295;
  ctx.fillStyle =
    appraisal.confiscated || appraisal.isGraffiti || frameStyle === "interpol"
      ? "#E04F5F"
      : theme.outerBorder;
  ctx.fillRect(stampX, stampY, stampW, 66);
  ctx.strokeStyle = "#FAF6EE";
  ctx.lineWidth = 4;
  ctx.strokeRect(stampX, stampY, stampW, 66);

  ctx.fillStyle =
    appraisal.confiscated || appraisal.isGraffiti || frameStyle === "interpol"
      ? "#FAF6EE"
      : "#0A221B";
  ctx.fillText(stampText, W / 2, stampY + 44);

  // 6. Ivory Museum Critic Roast Plaque
  const plaqueX = 110;
  const plaqueY = 1405;
  const plaqueW = W - 220;
  const plaqueH = 260;

  ctx.fillStyle = "#FAF6EE";
  ctx.fillRect(plaqueX, plaqueY, plaqueW, plaqueH);
  ctx.strokeStyle = theme.outerBorder;
  ctx.lineWidth = 8;
  ctx.strokeRect(plaqueX, plaqueY, plaqueW, plaqueH);

  ctx.fillStyle = "#0A221B";
  ctx.font = 'bold 30px "Space Mono", monospace';
  const lines = wrapLines(ctx, `"${appraisal.criticRoast}"`, plaqueW - 80, 4);
  const startY = plaqueY + 72;
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, startY + i * 42);
  });

  ctx.fillStyle = "#1E5241";
  ctx.font = 'bold 24px "Space Mono", monospace';
  ctx.fillText(`— ${appraisal.personaName}`, W / 2, plaqueY + plaqueH - 32);

  // 7. Percentile & Streak + Optional Watermark Footer
  ctx.fillStyle = "#A3C2B7";
  ctx.font = 'bold 26px "Space Mono", monospace';
  ctx.fillText(
    `${percentileLabel}  •  ${Math.max(1, streak)}-Day Heist Streak`,
    W / 2,
    1745
  );

  if (theme.showFooterWatermark) {
    ctx.fillStyle = theme.outerBorder;
    ctx.font = 'bold 28px "Press Start 2P", monospace';
    ctx.fillText("forger.app", W / 2, 1820);
  } else {
    ctx.fillStyle = "#E04F5F";
    ctx.font = 'bold 22px "Press Start 2P", monospace';
    ctx.fillText("CASE FILE // CLEARANCE LEVEL S", W / 2, 1820);
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error("Failed to encode Share Plaque PNG"));
      else resolve(blob);
    }, "image/png");
  });
}

export async function exportSharePlaque({
  submission,
  appraisal,
  percentileLabel,
  streak,
  frameStyle = "bronze",
}: {
  submission: RoundSubmission;
  appraisal: RoundAppraisal;
  percentileLabel: string;
  streak: number;
  frameStyle?: PlaqueFrameStyle;
}): Promise<"shared" | "downloaded"> {
  const blob = await renderSharePlaqueBlob({
    submission,
    appraisal,
    percentileLabel,
    streak,
    frameStyle,
  });

  const filename = `forger-${submission.artwork.id}-${frameStyle}-plaque.png`;
  const file = new File([blob], filename, { type: "image/png" });

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] }) &&
    typeof navigator.share === "function"
  ) {
    try {
      await navigator.share({
        title: `FORGER — ${formatUsd(appraisal.valuationUsd)} Appraisal`,
        text: `My "${submission.artwork.title}" forgery was appraised at ${formatUsd(appraisal.valuationUsd)}!`,
        files: [file],
      });
      return "shared";
    } catch {
      // Fall back to direct PNG download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return "downloaded";
}
