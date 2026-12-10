import test from "node:test";
import assert from "node:assert/strict";
import { encodeText, MAX_TEXT_LENGTH } from "./text-art.js";

test("renders a recognizable compact bitmap for a supported letter", () => {
  const { active } = encodeText("A");
  assert.equal(active.length, 12);
  assert.ok(active.some(({ column, weekday }) => column === 1 && weekday === 1));
  assert.ok(active.some(({ column, weekday }) => column === 0 && weekday === 4));
});

test("uses wider diagonal strokes to distinguish M and N", () => {
  const toRows = (letter, width) => {
    const { active } = encodeText(letter);
    return Array.from({ length: 5 }, (_, row) =>
      Array.from({ length: width }, (_, column) =>
        active.some((cell) => cell.column === column && cell.weekday === row + 1) ? "#" : ".",
      ).join(""),
    );
  };

  assert.deepEqual(toRows("M", 5), ["#...#", "##.##", "#.#.#", "#...#", "#...#"]);
  assert.deepEqual(toRows("N", 4), ["#..#", "##.#", "#.##", "#..#", "#..#"]);
  assert.equal(encodeText("M").requiredColumns, 5);
  assert.equal(encodeText("N").requiredColumns, 4);
});

test("uses wider distinct bitmaps for Q and W", () => {
  const toRows = (letter, width) => {
    const { active } = encodeText(letter);
    return Array.from({ length: 5 }, (_, row) =>
      Array.from({ length: width }, (_, column) =>
        active.some((cell) => cell.column === column && cell.weekday === row + 1) ? "#" : ".",
      ).join(""),
    );
  };

  assert.deepEqual(toRows("Q", 4), [".##.", "#..#", "#..#", "#.##", ".###"]);
  assert.deepEqual(toRows("W", 5), ["#...#", "#...#", "#.#.#", "##.##", "#...#"]);
  assert.equal(encodeText("Q").requiredColumns, 4);
  assert.equal(encodeText("W").requiredColumns, 5);
});

test("normalizes lowercase letters and produces deterministic output", () => {
  assert.deepEqual(encodeText("hello"), encodeText("HELLO"));
});

test("keeps a visible two-column word gap", () => {
  const { active } = encodeText("A A");
  assert.equal(Math.max(...active.map(({ column }) => column)), 7);
  assert.ok(!active.some(({ column }) => column >= 3 && column < 5));
});

test("empty input produces no active cells", () => {
  assert.deepEqual(encodeText("").active, []);
});

test("reports unsupported characters without rendering them", () => {
  const { active, unsupported } = encodeText("AéB");
  assert.deepEqual(unsupported, ["É"]);
  assert.ok(!active.some(({ column }) => column >= 3 && column < 6));
});

test("renders all sixteen characters and flags longer input", () => {
  const encoded = encodeText("ABCDEFGHIJKLMNOP");
  assert.equal(encoded.tooLong, false);
  assert.equal(Math.max(...encoded.active.map(({ column }) => column)), 65);
  assert.equal(encoded.requiredColumns, 66);
  assert.equal(encodeText("ABCDEFGHIJKLMNOPQ").tooLong, true);
  assert.equal(MAX_TEXT_LENGTH, 16);
});

test("adds a readable inter-letter gap and preserves the phrase spaces", () => {
  const phrase = encodeText("HAPPY NEW YEAR");
  assert.equal(phrase.requiredColumns, 52);
  assert.equal(phrase.tooLong, false);
});

test("centers every glyph vertically and keeps M/N within their wider bitmap", () => {
  const alphabetAndDigits = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?-:'\"";
  for (const character of alphabetAndDigits) {
    const encoded = encodeText(character);
    assert.ok(encoded.active.length > 0, `${character} should have a glyph`);
    const widths = { M: 5, N: 4, Q: 4, W: 5 };
    const width = widths[character] ?? 3;
    assert.ok(encoded.active.every(({ column, weekday }) =>
      column >= 0 && column < width && weekday >= 1 && weekday < 6
    ), `${character} should fit in its vertically centered bitmap`);
  }
});
