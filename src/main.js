import { buildCalendarDays, getBackgroundLevels, getContributionLevel, getMonthLabels } from "./calendar.js";
import {
  buildShareMessage,
  buildXShareUrl,
  canvasToPngBlob,
  drawShareImage,
  getShareFileName,
  readPhraseFromUrl,
} from "./share.js";
import { encodeText, MAX_TEXT_LENGTH } from "./text-art.js";

const phraseInput = document.querySelector("#phrase");
const phraseHelp = document.querySelector("#phrase-help");
const phraseCount = document.querySelector("#phrase-count");
const calendar = document.querySelector("#calendar");
const contributionCount = document.querySelector("#contribution-count");
const settingsButton = document.querySelector("#settings-button");
const settingsMenu = document.querySelector("#settings-menu-list");
const settingsMenuContainer = document.querySelector(".settings-menu");
const downloadButton = document.querySelector("#download-image");
const shareXButton = document.querySelector("#share-x");
const shareStatus = document.querySelector("#share-status");
const currentYear = new Date().getFullYear();
let shareModel = null;
let statusTimer;

function setShareStatus(message) {
  clearTimeout(statusTimer);
  shareStatus.textContent = message;
  if (message) {
    statusTimer = setTimeout(() => {
      shareStatus.textContent = "";
    }, 4000);
  }
}

function supportsImageShare() {
  try {
    const navigatorRef = window.navigator;
    const FileConstructor = window.File;
    if (
      typeof navigatorRef?.share !== "function"
      || typeof navigatorRef?.canShare !== "function"
      || typeof FileConstructor !== "function"
    ) return false;
    const probe = new FileConstructor([new Uint8Array([0])], "contribution-type.png", { type: "image/png" });
    return navigatorRef.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

async function createShareImageFile(model) {
  if (document.fonts?.ready) await document.fonts.ready;
  const canvas = document.createElement("canvas");
  drawShareImage(canvas, model);
  const blob = await canvasToPngBlob(canvas);
  const FileConstructor = window.File;
  if (typeof FileConstructor !== "function") throw new Error("File sharing is not available");
  return new FileConstructor([blob], getShareFileName(model.phrase), { type: "image/png" });
}

async function saveShareImage(model) {
  const file = await createShareImageFile(model);
  const objectUrl = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  return file;
}

function setShareAvailable(isAvailable, phrase) {
  downloadButton.disabled = !isAvailable;
  shareXButton.classList.toggle("is-disabled", !isAvailable);
  if (isAvailable) {
    shareXButton.href = buildXShareUrl({ pageUrl: window.location.href, phrase });
    shareXButton.removeAttribute("aria-disabled");
    shareXButton.tabIndex = 0;
  } else {
    shareXButton.removeAttribute("href");
    shareXButton.setAttribute("aria-disabled", "true");
    shareXButton.tabIndex = -1;
  }
}

function setSettingsMenuOpen(isOpen) {
  settingsButton.setAttribute("aria-expanded", String(isOpen));
  settingsMenu.hidden = !isOpen;
}

settingsButton.addEventListener("click", () => {
  setSettingsMenuOpen(settingsMenu.hidden);
});

document.addEventListener("click", (event) => {
  if (!settingsMenuContainer.contains(event.target)) setSettingsMenuOpen(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !settingsMenu.hidden) {
    setSettingsMenuOpen(false);
    settingsButton.focus();
  }
});

function renderCalendar() {
  setShareStatus("");
  const encoded = encodeText(phraseInput.value);
  const emptyCalendar = buildCalendarDays(currentYear);
  const weekCount = emptyCalendar.days.length / 7;
  const availableColumns = weekCount - emptyCalendar.firstInRangeColumn;
  const fits = encoded.requiredColumns <= availableColumns;
  const { days, firstDay, lastDay } = fits
    ? buildCalendarDays(currentYear, encoded.active)
    : emptyCalendar;
  const monthLabels = getMonthLabels(days);
  const backgroundLevels = getBackgroundLevels(days);
  const letterCount = days.reduce((total, day) => (
    total + (day.active ? getContributionLevel(day) : 0)
  ), 0);
  const estimatedCount = letterCount + [...backgroundLevels.values()].reduce((total, level) => total + level, 0);
  const dates = document.createDocumentFragment();
  const months = document.createDocumentFragment();

  calendar.style.setProperty("--week-count", weekCount);
  calendar.replaceChildren();
  calendar.classList.toggle("is-empty", phraseInput.value.length === 0);

  for (const month of monthLabels) {
    const label = document.createElement("span");
    label.className = "month-label";
    label.style.gridColumn = `${month.column + 1} / span 4`;
    label.textContent = month.label;
    label.title = String(month.year);
    months.append(label);
  }

  for (const day of days) {
    const cell = document.createElement("span");
    const dateKey = day.date.toISOString().slice(0, 10);
    const isBackgroundCell = !day.active && backgroundLevels.has(dateKey);
    const level = day.active
      ? getContributionLevel(day)
      : (backgroundLevels.get(dateKey) ?? 0);
    cell.className = `day-cell${day.inRange ? "" : " is-padding"}${day.active ? " is-letter-cell" : ""}${isBackgroundCell ? " is-background-cell" : ""}`;
    cell.dataset.level = level;
    cell.style.gridColumn = day.column + 1;
    cell.style.gridRow = day.weekday + 1;
    cell.setAttribute("aria-hidden", "true");
    if (day.inRange) cell.title = day.date.toLocaleDateString("en-US", { dateStyle: "full", timeZone: "UTC" });
    dates.append(cell);
  }

  const monthRow = document.createElement("div");
  monthRow.className = "month-row";
  monthRow.style.gridTemplateColumns = `repeat(${weekCount}, var(--cell-size))`;
  monthRow.append(months);
  const weekdayLabels = document.createElement("div");
  weekdayLabels.className = "weekday-labels";
  weekdayLabels.setAttribute("aria-hidden", "true");
  weekdayLabels.innerHTML = "<span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span>";
  const grid = document.createElement("div");
  grid.className = "day-grid";
  grid.style.gridTemplateColumns = `repeat(${weekCount}, var(--cell-size))`;
  grid.append(dates);
  const calendarBody = document.createElement("div");
  calendarBody.className = "calendar-body";
  calendarBody.append(weekdayLabels, grid);
  calendar.append(monthRow, calendarBody);

  const shownDates = `${firstDay.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })} – ${lastDay.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}`;
  calendar.setAttribute("aria-label", `Synthetic contribution calendar for ${phraseInput.value.trim() || "an empty phrase"}, ${shownDates}`);
  contributionCount.textContent = estimatedCount.toLocaleString("en-US");
  phraseCount.textContent = `${[...phraseInput.value].length} / ${MAX_TEXT_LENGTH}`;

  const messages = [];
  if (encoded.tooLong) messages.push(`Use ${MAX_TEXT_LENGTH} characters or fewer.`);
  if (encoded.unsupported.length) messages.push(`Unsupported ${encoded.unsupported.length === 1 ? "character" : "characters"} left blank: ${encoded.unsupported.join(" ")}`);
  if (phraseInput.value.length > 0 && !fits) {
    messages.push(`This phrase needs ${encoded.requiredColumns} weekly columns; only ${availableColumns} fit. Add spaces or shorten it.`);
  }
  phraseHelp.textContent = messages.length
    ? messages.join(" ")
    : "A–Z, 0–9, spaces and . , ! ? - : ' \" are supported. Most letters use 3×5 cells; M, N, Q and W are wider. Letters have a blank-week separator, so longer text may not fit.";
  phraseHelp.classList.toggle("has-error", encoded.tooLong || encoded.unsupported.length > 0 || !fits);
  phraseInput.setAttribute("aria-invalid", String(encoded.tooLong || encoded.unsupported.length > 0 || !fits));

  const canShare = phraseInput.value.trim().length > 0 && !encoded.tooLong && encoded.unsupported.length === 0 && fits;
  shareModel = canShare
    ? { days, backgroundLevels, monthLabels, phrase: phraseInput.value, estimate: estimatedCount }
    : null;
  setShareAvailable(canShare, phraseInput.value);
}

phraseInput.addEventListener("input", renderCalendar);

downloadButton.addEventListener("click", async () => {
  const model = shareModel;
  if (!model) return;
  downloadButton.disabled = true;
  try {
    await saveShareImage(model);
    setShareStatus("Image downloaded.");
  } catch (error) {
    console.error(error);
    setShareStatus("Could not export the image. Try again.");
  } finally {
    downloadButton.disabled = !shareModel;
  }
});

shareXButton.addEventListener("click", async (event) => {
  const model = shareModel;
  if (!model) {
    event.preventDefault();
    return;
  }

  if (!supportsImageShare()) {
    // The X intent cannot attach media, so open it and download the PNG for manual attach.
    setShareStatus("Downloading the image for your post…");
    try {
      await saveShareImage(model);
      setShareStatus("Image downloaded. Attach it to your post in X.");
    } catch (error) {
      console.error(error);
      setShareStatus("Could not export the image. Try again.");
    }
    return;
  }

  event.preventDefault();
  setShareStatus("Opening the share sheet…");
  try {
    const file = await createShareImageFile(model);
    const message = buildShareMessage({ pageUrl: window.location.href, phrase: model.phrase });
    await window.navigator.share({ files: [file], text: message });
    setShareStatus("Shared.");
  } catch (error) {
    if (error?.name === "AbortError") {
      setShareStatus("");
      return;
    }
    console.error(error);
    try {
      await saveShareImage(model);
      setShareStatus("Could not open the share sheet. Image downloaded — attach it in X.");
    } catch (downloadError) {
      console.error(downloadError);
      setShareStatus("Could not share the image. Try again.");
    }
  }
});

phraseInput.value = readPhraseFromUrl(window.location.href) ?? "HAPPY NEW YEAR";
renderCalendar();
