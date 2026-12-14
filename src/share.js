import { getContributionLevel } from "./calendar.js";
import { MAX_TEXT_LENGTH } from "./text-art.js";

export const SHARE_IMAGE_WIDTH = 1600;
export const SHARE_IMAGE_HEIGHT = 900;

const CELL_COLORS = {
  0: "#161b22",
  1: "#0e4429",
  2: "#006d32",
  3: "#26a641",
  4: "#39d353",
};

export function readPhraseFromUrl(pageUrl) {
  try {
    const url = new URL(pageUrl);
    const text = url.searchParams.get("text");
    if (text === null) return null;
    return [...text].slice(0, MAX_TEXT_LENGTH).join("");
  } catch {
    return null;
  }
}

export function buildSharePageUrl(pageUrl, phrase) {
  const url = new URL(pageUrl);
  url.hash = "";
  if (phrase) url.searchParams.set("text", phrase);
  else url.searchParams.delete("text");
  return url.toString();
}

function getShareText(phrase) {
  return phrase
    ? `I made "${phrase}" with Contribution Type.`
    : "I made a year of tiny green marks with Contribution Type.";
}

export function buildShareMessage({ pageUrl, phrase }) {
  return `${getShareText(phrase)}\n\n${buildSharePageUrl(pageUrl, phrase)}`;
}

export function buildXShareUrl({ pageUrl, phrase }) {
  const sharePageUrl = buildSharePageUrl(pageUrl, phrase);
  const params = new URLSearchParams({ text: getShareText(phrase), url: sharePageUrl });
  return `https://x.com/intent/post?${params.toString()}`;
}

export function getShareFileName(phrase) {
  const slug = String(phrase ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return `contribution-type-${slug || "art"}.png`;
}

export function getShareImageLayout(weekCount) {
  const card = { x: 96, y: 356, width: 1408, height: 384 };
  const paddingX = 32;
  const weekdayWidth = 54;
  const gridGapX = 14;
  const gridLeft = card.x + paddingX + weekdayWidth + gridGapX;
  const availableWidth = card.x + card.width - paddingX - gridLeft;
  const cellGap = 5;
  const cellSize = Math.max(10, Math.floor((availableWidth - (weekCount - 1) * cellGap) / weekCount));
  const gridWidth = weekCount * cellSize + (weekCount - 1) * cellGap;
  const gridHeight = 7 * cellSize + 6 * cellGap;

  return {
    width: SHARE_IMAGE_WIDTH,
    height: SHARE_IMAGE_HEIGHT,
    card,
    paddingX,
    grid: {
      x: gridLeft,
      y: card.y + 118,
      cellSize,
      cellGap,
      width: gridWidth,
      height: gridHeight,
    },
  };
}

function roundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function fillSpacedText(ctx, text, x, y, spacing) {
  let cursor = x;
  for (const character of text) {
    ctx.fillText(character, cursor, y);
    cursor += ctx.measureText(character).width + spacing;
  }
}

function toDateKey(date) {
  return date.toISOString().slice(0, 10);
}

export function drawShareImage(canvas, { days, backgroundLevels, monthLabels, phrase, estimate }) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available");

  canvas.width = SHARE_IMAGE_WIDTH;
  canvas.height = SHARE_IMAGE_HEIGHT;
  const weekCount = days.length / 7;
  const layout = getShareImageLayout(weekCount);
  const { card, grid, paddingX } = layout;
  const step = grid.cellSize + grid.cellGap;

  ctx.clearRect(0, 0, layout.width, layout.height);
  ctx.fillStyle = "#0b0f14";
  ctx.fillRect(0, 0, layout.width, layout.height);

  const glow = ctx.createRadialGradient(1320, 40, 0, 1320, 40, 620);
  glow.addColorStop(0, "rgba(33, 117, 71, 0.22)");
  glow.addColorStop(1, "rgba(33, 117, 71, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, layout.width, layout.height);

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  ctx.font = '500 14px "DM Mono", monospace';
  ctx.fillStyle = "#70d58c";
  fillSpacedText(ctx, "A LITTLE ART, ONE DAY AT A TIME", 96, 94, 2.8);

  ctx.font = '600 62px "Manrope", sans-serif';
  const contributionWidth = ctx.measureText("Contribution ").width;
  ctx.fillStyle = "#e6edf3";
  ctx.fillText("Contribution", 96, 168);
  ctx.fillStyle = "#7bdc96";
  ctx.fillText("Type", 96 + contributionWidth, 168);

  ctx.font = '400 20px "Manrope", sans-serif';
  ctx.fillStyle = "#a4afb9";
  ctx.fillText("Turn a short phrase into a year of tiny green marks.", 96, 210);

  ctx.font = '500 13px "DM Mono", monospace';
  ctx.fillStyle = "#70d58c";
  fillSpacedText(ctx, "YOUR PHRASE", 96, 264, 2.2);

  ctx.font = '500 42px "DM Mono", monospace';
  ctx.fillStyle = "#e6edf3";
  ctx.fillText(phrase, 96, 318);

  roundedRectPath(ctx, card.x, card.y, card.width, card.height, 12);
  ctx.fillStyle = "#0d1117";
  ctx.fill();
  ctx.strokeStyle = "#30363d";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = '600 24px "Manrope", sans-serif';
  ctx.fillStyle = "#e6edf3";
  ctx.fillText(`${estimate.toLocaleString("en-US")} contributions in the last year`, card.x + paddingX, card.y + 48);

  const firstInRange = days.find(({ inRange }) => inRange);
  const lastInRange = [...days].reverse().find(({ inRange }) => inRange);
  const rangeLabel = firstInRange && lastInRange
    ? `${firstInRange.date.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" })} – ${lastInRange.date.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" })}`.toUpperCase()
    : "";
  ctx.textAlign = "right";
  ctx.font = '500 13px "DM Mono", monospace';
  ctx.fillStyle = "#8c99a5";
  ctx.fillText(rangeLabel, card.x + card.width - paddingX, card.y + 46);
  ctx.textAlign = "left";

  ctx.font = '500 14px "Manrope", sans-serif';
  ctx.fillStyle = "#8b949e";
  for (const month of monthLabels) {
    ctx.fillText(month.label, grid.x + month.column * step, card.y + 106);
  }

  ctx.font = '500 13px "Manrope", sans-serif';
  ctx.textAlign = "right";
  for (const [row, label] of [[0, "Mon"], [2, "Wed"], [4, "Fri"]]) {
    const labelY = grid.y + row * step + grid.cellSize / 2 + 4.5;
    ctx.fillText(label, grid.x - 12, labelY);
  }
  ctx.textAlign = "left";

  const cornerRadius = Math.max(2, Math.round(grid.cellSize * 0.18));
  for (const day of days) {
    if (!day.inRange) continue;
    const level = day.active
      ? getContributionLevel(day)
      : (backgroundLevels.get(toDateKey(day.date)) ?? 0);
    const color = CELL_COLORS[level] ?? CELL_COLORS[0];
    roundedRectPath(
      ctx,
      grid.x + day.column * step,
      grid.y + day.weekday * step,
      grid.cellSize,
      grid.cellSize,
      cornerRadius,
    );
    ctx.fillStyle = color;
    ctx.fill();
  }

  const footerY = card.y + card.height - 38;
  ctx.font = '500 13px "Manrope", sans-serif';
  ctx.fillStyle = "#8b949e";
  ctx.fillText("Synthetic contribution art · not real GitHub data", card.x + paddingX, footerY);

  const legendSquare = 14;
  const legendGap = 5;
  const lessWidth = ctx.measureText("Less").width;
  const moreWidth = ctx.measureText("More").width;
  const legendWidth = lessWidth + 10 + 5 * legendSquare + 4 * legendGap + 10 + moreWidth;
  let legendX = card.x + card.width - paddingX - legendWidth;
  ctx.fillText("Less", legendX, footerY);
  legendX += lessWidth + 10;
  for (const level of [0, 1, 2, 3, 4]) {
    roundedRectPath(ctx, legendX, footerY - 11, legendSquare, legendSquare, 3);
    ctx.fillStyle = CELL_COLORS[level];
    ctx.fill();
    legendX += legendSquare + legendGap;
  }
  legendX += legendGap;
  ctx.fillText("More", legendX, footerY);

  ctx.fillStyle = "#70d58c";
  ctx.font = '500 13px "DM Mono", monospace';
  ctx.fillText("github.com/RDSoria/contribution-type", 96, 842);
}

export function canvasToPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob !== "function") {
      reject(new Error("PNG export is not supported in this browser"));
      return;
    }
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not create the PNG image"));
    }, "image/png");
  });
}
