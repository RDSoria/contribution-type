export function getCalendarWindow(currentYear) {
  const firstDay = new Date(Date.UTC(currentYear - 1, 11, 1));
  const lastDay = new Date(Date.UTC(currentYear, 11, 31));
  const firstWeekday = (firstDay.getUTCDay() + 6) % 7;
  const lastWeekday = (lastDay.getUTCDay() + 6) % 7;
  const gridStart = new Date(firstDay);
  const gridEnd = new Date(lastDay);
  gridStart.setUTCDate(gridStart.getUTCDate() - firstWeekday);
  gridEnd.setUTCDate(gridEnd.getUTCDate() + (6 - lastWeekday));
  const firstInRangeColumn = firstWeekday === 0 ? 0 : 1;

  return { firstDay, lastDay, gridStart, gridEnd, firstInRangeColumn };
}

export function buildCalendarDays(currentYear, activeCells = []) {
  const { firstDay, lastDay, gridStart, gridEnd, firstInRangeColumn } = getCalendarWindow(currentYear);
  const active = new Set(activeCells.map(({ column, weekday }) => `${column + firstInRangeColumn}:${weekday}`));
  const days = [];

  for (let cursor = new Date(gridStart), index = 0; cursor <= gridEnd; cursor.setUTCDate(cursor.getUTCDate() + 1), index += 1) {
    const date = new Date(cursor);
    const inRange = date >= firstDay && date <= lastDay;
    const column = Math.floor(index / 7);
    const weekday = (date.getUTCDay() + 6) % 7;
    days.push({
      date,
      inRange,
      column,
      weekday,
      active: inRange && active.has(`${column}:${weekday}`),
    });
  }

  return { days, ...getCalendarWindow(currentYear) };
}

export function getMonthLabels(days) {
  const seen = new Set();
  return days.reduce((months, day) => {
    if (!day.inRange) return months;
    const key = `${day.date.getUTCFullYear()}-${day.date.getUTCMonth()}`;
    if (seen.has(key)) return months;
    seen.add(key);
    months.push({
      label: day.date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
      column: day.column,
      year: day.date.getUTCFullYear(),
    });
    return months;
  }, []);
}

export function getContributionLevel({ column, weekday }) {
  const isGlyphEdge = weekday === 1 || weekday === 5;
  if (isGlyphEdge && (column + weekday) % 3 === 0) return 3;

  return 4;
}

export function getBackgroundLevels(days) {
  const emptyDays = days.filter(({ inRange, active }) => inRange && !active);
  const weekCount = days.reduce((max, day) => Math.max(max, day.column + 1), 0);
  const rankedDays = emptyDays
    .map((day) => {
      const dateKey = day.date.toISOString().slice(0, 10);
      let hash = 2166136261;
      for (const character of dateKey) {
        hash ^= character.charCodeAt(0);
        hash = Math.imul(hash, 16777619);
      }
      return { day, dateKey, rank: hash >>> 0 };
    })
    .sort((a, b) => a.rank - b.rank);

  const fillTarget = Math.floor(rankedDays.length * 0.08);
  if (fillTarget === 0) return new Map();
  const selected = [];
  const occupied = new Set();
  const canPlace = (candidate) => {
    const touchesAnother = [-1, 0, 1].some((columnOffset) =>
      [-1, 0, 1].some((weekdayOffset) => {
        if (columnOffset === 0 && weekdayOffset === 0) return false;
        return occupied.has(`${candidate.day.column + columnOffset}:${candidate.day.weekday + weekdayOffset}`);
      }),
    );
    if (touchesAnother) return false;
    selected.push(candidate);
    occupied.add(`${candidate.day.column}:${candidate.day.weekday}`);
    return true;
  };
  const bins = Array.from({ length: fillTarget }, () => []);
  for (const candidate of rankedDays) {
    const bin = Math.min(fillTarget - 1, Math.floor(candidate.day.column * fillTarget / weekCount));
    bins[bin].push(candidate);
  }
  for (const bin of bins) {
    if (selected.length >= fillTarget) break;
    for (const candidate of bin) {
      if (canPlace(candidate)) break;
    }
  }
  for (const candidate of rankedDays) {
    if (selected.length >= fillTarget) break;
    if (selected.includes(candidate)) continue;
    canPlace(candidate);
  }

  const levels = new Map();
  selected.forEach(({ dateKey }) => {
    levels.set(dateKey, 1);
  });
  return levels;
}
