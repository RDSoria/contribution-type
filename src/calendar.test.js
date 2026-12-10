import test from "node:test";
import assert from "node:assert/strict";
import { buildCalendarDays, getBackgroundLevels, getContributionLevel, getMonthLabels } from "./calendar.js";
import { encodeText } from "./text-art.js";

test("calendar window includes all of December at both ends of the displayed year", () => {
  const { days, firstDay, lastDay } = buildCalendarDays(2026);
  assert.equal(firstDay.toISOString().slice(0, 10), "2025-12-01");
  assert.equal(lastDay.toISOString().slice(0, 10), "2026-12-31");
  assert.ok(days.some(({ date, inRange }) => inRange && date.toISOString().slice(0, 10) === "2025-12-01"));
  assert.ok(days.some(({ date, inRange }) => inRange && date.toISOString().slice(0, 10) === "2026-12-31"));
  assert.equal(days.filter(({ inRange }) => inRange).length, 396);
});

test("calendar weeks start on Monday and end on Sunday", () => {
  const { days, gridStart, gridEnd } = buildCalendarDays(2026);
  assert.equal(gridStart.getUTCDay(), 1);
  assert.equal(gridEnd.getUTCDay(), 0);
  assert.equal(days.length % 7, 0);
  for (let column = 0; column < days.length / 7; column += 1) {
    assert.deepEqual(days.slice(column * 7, column * 7 + 7).map(({ weekday }) => weekday), [0, 1, 2, 3, 4, 5, 6]);
  }
});

test("keeps leading partial weeks blank and starts text on the first full week", () => {
  const { days } = buildCalendarDays(2027, [{ column: 0, weekday: 0 }, { column: 1, weekday: 2 }]);
  assert.equal(days[0].active, false);
  const firstInRange = days.findIndex(({ inRange }) => inRange);
  assert.equal(days[firstInRange].active, false);
  const firstFullWeekMonday = days.findIndex(({ inRange, weekday }) => inRange && weekday === 0);
  assert.equal(days[firstFullWeekMonday].active, true);
  assert.ok(days.some(({ active }) => active));
});

test("month labels include all 13 months from December through the following December", () => {
  const { days } = buildCalendarDays(2026);
  const months = getMonthLabels(days);
  assert.equal(months[0].label, "Dec");
  assert.equal(months[0].year, 2025);
  assert.equal(months.at(-1).label, "Dec");
  assert.equal(months.at(-1).year, 2026);
  assert.equal(months.length, 13);
});

test("HAPPY NEW YEAR fits inside a one-year grid across different calendar alignments", () => {
  const phrase = encodeText("HAPPY NEW YEAR");
  assert.equal(phrase.requiredColumns, 52);
  for (const year of [2024, 2025, 2026, 2027, 2028]) {
    const calendar = buildCalendarDays(year, phrase.active);
    const { days } = calendar;
    const renderedMarks = days.filter(({ active }) => active);
    const availableColumns = days.length / 7 - calendar.firstInRangeColumn;
    assert.ok(phrase.requiredColumns <= availableColumns, `phrase should fit in ${year}`);
    assert.equal(renderedMarks.length, phrase.active.length, `all marks should fit in ${year}`);
  }
});

test("uses more brightest cells and adds some low-intensity cells on glyph edge rows", () => {
  const { active } = encodeText("HAPPY NEW YEAR");
  const levels = active.map(getContributionLevel);
  const brightestCount = levels.filter((level) => level === 4).length;
  const edgeMediumCount = active.filter(
    ({ weekday, column }) => (weekday === 1 || weekday === 5) && getContributionLevel({ weekday, column }) === 3,
  ).length;
  const nonBrightLevels = active
    .map(getContributionLevel)
    .filter((level) => level !== 4 && level !== 1);

  assert.ok(brightestCount / active.length >= 0.8);
  assert.ok(edgeMediumCount > 0);
  assert.ok(nonBrightLevels.length > 0);
  assert.ok(nonBrightLevels.every((level) => level === 3), "non-bright letter cells should use #26a641");
});

test("fills only 8% of empty calendar days with #0e4429, spaced apart deterministically", () => {
  const days = buildCalendarDays(2026, encodeText("HAPPY NEW YEAR").active).days;
  const emptyDays = days.filter(({ inRange, active }) => inRange && !active).length;
  const levels = getBackgroundLevels(days);
  const selectedLevels = [...levels.values()];

  assert.equal(selectedLevels.length, Math.floor(emptyDays * 0.08));
  assert.ok(selectedLevels.length > 0);
  assert.ok(selectedLevels.every((level) => level === 1));
  assert.deepEqual([...levels], [...getBackgroundLevels(days)]);

  const filled = days
    .filter(({ date }) => levels.has(date.toISOString().slice(0, 10)))
    .map(({ column, weekday }) => `${column}:${weekday}`);
  const filledSet = new Set(filled);
  for (const cell of filled) {
    const [column, weekday] = cell.split(":").map(Number);
    for (let columnOffset = -1; columnOffset <= 1; columnOffset += 1) {
      for (let weekdayOffset = -1; weekdayOffset <= 1; weekdayOffset += 1) {
        if (columnOffset === 0 && weekdayOffset === 0) continue;
        assert.ok(!filledSet.has(`${column + columnOffset}:${weekday + weekdayOffset}`));
      }
    }
  }
});

test("spreads background fill across the calendar instead of clustering in one area", () => {
  const days = buildCalendarDays(2026, encodeText("A").active).days;
  const background = getBackgroundLevels(days);
  const columns = days
    .filter(({ date }) => background.has(date.toISOString().slice(0, 10)))
    .map(({ column }) => column);

  assert.ok(columns.length > 0);
  assert.ok(Math.max(...columns) - Math.min(...columns) > 35);
});
