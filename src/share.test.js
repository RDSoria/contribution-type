import test from "node:test";
import assert from "node:assert/strict";
import { buildCalendarDays, getBackgroundLevels, getContributionLevel, getMonthLabels } from "./calendar.js";
import {
  buildShareMessage,
  buildSharePageUrl,
  buildXShareUrl,
  canvasToPngBlob,
  drawShareImage,
  getShareFileName,
  getShareImageLayout,
  readPhraseFromUrl,
  SHARE_IMAGE_HEIGHT,
  SHARE_IMAGE_WIDTH,
} from "./share.js";
import { encodeText } from "./text-art.js";

function createFakeContext() {
  const calls = [];
  const record = (name) => (...args) => {
    calls.push({ name, args });
  };
  return {
    calls,
    clearRect: record("clearRect"),
    fillRect: record("fillRect"),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    fillText: record("fillText"),
    measureText: (text) => ({ width: String(text).length * 8 }),
    beginPath: record("beginPath"),
    moveTo: record("moveTo"),
    arcTo: record("arcTo"),
    closePath: record("closePath"),
    fill: record("fill"),
    stroke: record("stroke"),
  };
}

test("reads a share phrase from the URL and clamps it to the supported length", () => {
  assert.equal(readPhraseFromUrl("https://example.com/"), null);
  assert.equal(readPhraseFromUrl("https://example.com/?text="), "");
  assert.equal(readPhraseFromUrl("https://example.com/?text=HELLO%20WORLD"), "HELLO WORLD");
  assert.equal(readPhraseFromUrl("https://example.com/?text=ABCDEFGHIJKLMNOPQ"), "ABCDEFGHIJKLMNOP");
  assert.equal(readPhraseFromUrl("not a url"), null);
});

test("builds a share page URL that preserves the phrase and other parameters", () => {
  const shareUrl = new URL(buildSharePageUrl("https://example.com/app?theme=dark#calendar", "HAPPY NEW YEAR"));
  assert.equal(shareUrl.searchParams.get("theme"), "dark");
  assert.equal(shareUrl.searchParams.get("text"), "HAPPY NEW YEAR");
  assert.equal(shareUrl.hash, "");
  assert.equal(readPhraseFromUrl(shareUrl), "HAPPY NEW YEAR");

  const clearedUrl = new URL(buildSharePageUrl("https://example.com/app?text=OLD&theme=dark", ""));
  assert.equal(clearedUrl.searchParams.has("text"), false);
  assert.equal(clearedUrl.searchParams.get("theme"), "dark");
});

test("builds a share message with the phrase and a link that restores it", () => {
  const message = buildShareMessage({
    pageUrl: "https://example.com/app",
    phrase: "HAPPY NEW YEAR",
  });
  assert.match(message, /I made "HAPPY NEW YEAR" with Contribution Type\./);
  const [sentence, link] = message.split("\n\n");
  assert.ok(sentence);
  const sharedPageUrl = new URL(link);
  assert.equal(sharedPageUrl.searchParams.get("text"), "HAPPY NEW YEAR");
});

test("builds an X intent URL with a sentence and a link to the same art", () => {
  const intent = new URL(buildXShareUrl({
    pageUrl: "https://example.com/app",
    phrase: "HAPPY NEW YEAR",
  }));
  assert.equal(`${intent.origin}${intent.pathname}`, "https://x.com/intent/post");
  assert.match(intent.searchParams.get("text"), /"HAPPY NEW YEAR"/);
  assert.match(intent.searchParams.get("text"), /Contribution Type/);
  const sharedPageUrl = new URL(intent.searchParams.get("url"));
  assert.equal(sharedPageUrl.searchParams.get("text"), "HAPPY NEW YEAR");
});

test("creates a readable PNG filename from the phrase", () => {
  assert.equal(getShareFileName("HAPPY NEW YEAR"), "contribution-type-happy-new-year.png");
  assert.equal(getShareFileName("Hello, world!"), "contribution-type-hello-world.png");
  assert.equal(getShareFileName("   "), "contribution-type-art.png");
});

test("lays out the share card so the calendar fits inside the card", () => {
  for (const weekCount of [53, 54, 55]) {
    const layout = getShareImageLayout(weekCount);
    assert.equal(layout.width, SHARE_IMAGE_WIDTH);
    assert.equal(layout.height, SHARE_IMAGE_HEIGHT);
    assert.ok(layout.grid.cellSize >= 10);
    assert.ok(layout.grid.x + layout.grid.width <= layout.card.x + layout.card.width - layout.paddingX);
    assert.ok(layout.grid.y + layout.grid.height < layout.card.y + layout.card.height);
  }
});

test("draws the share card with the phrase, calendar cells, and synthetic-data note", () => {
  const days = buildCalendarDays(2026, encodeText("HAPPY NEW YEAR").active).days;
  const backgroundLevels = getBackgroundLevels(days);
  const estimate = days.reduce((total, day) => (
    total + (day.active ? getContributionLevel(day) : (backgroundLevels.get(day.date.toISOString().slice(0, 10)) ?? 0))
  ), 0);
  const ctx = createFakeContext();
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ctx,
  };

  drawShareImage(canvas, {
    days,
    backgroundLevels,
    monthLabels: getMonthLabels(days),
    phrase: "HAPPY NEW YEAR",
    estimate,
  });

  assert.equal(canvas.width, SHARE_IMAGE_WIDTH);
  assert.equal(canvas.height, SHARE_IMAGE_HEIGHT);
  assert.ok(ctx.calls.some(({ name, args }) => name === "fillText" && args[0] === "HAPPY NEW YEAR"));
  assert.ok(ctx.calls.some(({ name, args }) => name === "fillText" && args[0] === "DEC 2025 – DEC 2026"));
  assert.ok(ctx.calls.some(({ name, args }) => name === "fillText" && args[0].includes("contributions in the last year")));
  assert.ok(ctx.calls.some(({ name, args }) => name === "fillText" && args[0].includes("not real GitHub data")));
  assert.ok(ctx.calls.filter(({ name }) => name === "fill").length > days.filter(({ inRange }) => inRange).length);

  for (const { name, args } of ctx.calls) {
    for (const argument of args) {
      if (typeof argument === "number") {
        assert.ok(Number.isFinite(argument), `${name} received a non-finite coordinate`);
      }
    }
  }
});

test("converts a canvas to a PNG blob and reports failures", async () => {
  const blob = await canvasToPngBlob({
    toBlob: (callback) => callback({ type: "image/png" }),
  });
  assert.deepEqual(blob, { type: "image/png" });

  await assert.rejects(
    () => canvasToPngBlob({ toBlob: (callback) => callback(null) }),
    /Could not create the PNG image/,
  );
  await assert.rejects(
    () => canvasToPngBlob({}),
    /PNG export is not supported/,
  );
});
