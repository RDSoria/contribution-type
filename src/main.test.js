import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import { buildCalendarDays } from "./calendar.js";
import { encodeText } from "./text-art.js";

const window = new Window({ url: "http://localhost/" });
const { document } = window;
document.body.innerHTML = `
  <main>
    <section>
      <label id="phrase-label" for="phrase">Enter up to 16 characters</label>
      <input id="phrase" name="phrase" type="text" maxlength="16" aria-labelledby="phrase-label" aria-describedby="phrase-help" />
      <p id="phrase-help"></p>
      <span id="phrase-count"></span>
    </section>
    <section>
      <h2 id="contribution-heading"><strong id="contribution-count">0</strong> contributions in the last year</h2>
      <div id="calendar" role="region" aria-label="Synthetic contribution calendar" tabindex="0"></div>
      <a class="learn-link">Learn how we count contributions</a>
      <div class="settings-menu">
        <button id="settings-button" class="settings-button" aria-expanded="false" aria-controls="settings-menu-list">Contribution settings <span class="settings-caret"></span></button>
        <div id="settings-menu-list" class="settings-popover" role="menu" hidden>
          <a role="menuitem" href="https://github.com/RDSoria/contribution-type" target="_blank" rel="noopener noreferrer">Go to Github repository</a>
        </div>
      </div>
      <span class="legend"><span>Less</span><i></i><span>More</span></span>
      <div class="share-actions">
        <p id="share-status" role="status" aria-live="polite"></p>
        <button id="download-image" type="button">Download image</button>
        <a id="share-x" href="https://x.com/intent/post" target="_blank" rel="noopener noreferrer">Share on X</a>
      </div>
    </section>
  </main>
`;
globalThis.document = document;
globalThis.window = window;
await import("./main.js");

test("updates the calendar when text changes and clears stale marks", () => {
  const phrase = document.querySelector("#phrase");
  const calendar = document.querySelector("#calendar");
  const year = new Date().getFullYear();
  assert.match(document.querySelector("#contribution-heading").textContent, /contributions in the last year/);
  assert.equal(
    calendar.querySelectorAll(".day-cell.is-letter-cell").length,
    buildCalendarDays(year, encodeText("HAPPY NEW YEAR").active).days.filter(({ active }) => active).length,
  );
  const expectedEstimate = [...calendar.querySelectorAll(".day-cell.is-letter-cell, .day-cell.is-background-cell")]
    .reduce((sum, cell) => sum + Number(cell.dataset.level), 0);
  assert.equal(Number(document.querySelector("#contribution-count").textContent.replaceAll(",", "")), expectedEstimate);
  const letterEstimate = [...calendar.querySelectorAll(".day-cell.is-letter-cell")]
    .reduce((sum, cell) => sum + Number(cell.dataset.level), 0);
  assert.ok(expectedEstimate > letterEstimate, "the total should include filled background cells");

  phrase.value = "A";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(
    calendar.querySelectorAll(".day-cell.is-letter-cell").length,
    buildCalendarDays(year, encodeText("A").active).days.filter(({ active }) => active).length,
  );

  phrase.value = "";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(calendar.querySelectorAll(".day-cell.is-letter-cell").length, 0);
});

test("shows character count and understandable unsupported-character feedback", () => {
  const phrase = document.querySelector("#phrase");
  phrase.value = "Aé";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(document.querySelector("#phrase-count").textContent, "2 / 16");
  assert.match(document.querySelector("#phrase-help").textContent, /Unsupported character left blank: É/);
  assert.equal(phrase.getAttribute("aria-invalid"), "true");
});

test("keeps the example phrase readable and explains the letter separator", () => {
  const phrase = document.querySelector("#phrase");
  phrase.value = "HAPPY NEW YEAR";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(phrase.getAttribute("aria-invalid"), "false");
  assert.ok(document.querySelector("#calendar").querySelectorAll(".day-cell.is-letter-cell").length > 0);
  assert.match(document.querySelector("#phrase-help").textContent, /blank-week separator/);
});

test("renders a fitting sixteen-character phrase and reports phrases wider than the year", () => {
  const phrase = document.querySelector("#phrase");
  phrase.value = "I I I I I I I I!";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(document.querySelector("#phrase-count").textContent, "16 / 16");
  assert.equal(phrase.getAttribute("aria-invalid"), "false");

  phrase.value = "ABCDEFGHIJKLMNOP";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.match(document.querySelector("#phrase-help").textContent, /needs 66 weekly columns/);
  assert.equal(phrase.getAttribute("aria-invalid"), "true");
  assert.equal(document.querySelector("#calendar").querySelectorAll(".day-cell.is-letter-cell").length, 0);

  phrase.value = "ABCDEFGHIJKLMNOPQ";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.match(document.querySelector("#phrase-help").textContent, /Use 16 characters or fewer/);
});

test("provides an accessible name and keyboard-focusable calendar region", () => {
  const phrase = document.querySelector("#phrase");
  const calendar = document.querySelector("#calendar");
  assert.equal(document.querySelector(`#${phrase.getAttribute("aria-labelledby")}`).textContent, "Enter up to 16 characters");
  phrase.focus();
  assert.equal(document.activeElement, phrase);
  calendar.focus();
  assert.equal(document.activeElement, calendar);
});

test("shows the requested GitHub-style labels without extra estimate copy", () => {
  assert.equal(document.querySelector("#settings-button").textContent.trim(), "Contribution settings");
  assert.ok(document.querySelector(".settings-caret"));
  assert.equal(document.querySelector(".learn-link").textContent, "Learn how we count contributions");
  assert.equal(document.querySelector(".legend").lastElementChild.textContent, "More");
  assert.equal(document.querySelector("#calendar-title"), null);
  assert.equal(document.querySelector(".calendar-disclaimer"), null);
  assert.equal(document.querySelector("#synthetic-note"), null);
});

test("enables export and share only for a phrase that fits", () => {
  const phrase = document.querySelector("#phrase");
  const downloadButton = document.querySelector("#download-image");
  const shareXButton = document.querySelector("#share-x");

  phrase.value = "HAPPY NEW YEAR";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(downloadButton.disabled, false);
  assert.equal(shareXButton.getAttribute("aria-disabled"), null);
  assert.match(shareXButton.href, /^https:\/\/x\.com\/intent\/post\?/);

  phrase.value = "ABCDEFGHIJKLMNOP";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(downloadButton.disabled, true);
  assert.equal(shareXButton.getAttribute("aria-disabled"), "true");
  assert.equal(shareXButton.hasAttribute("href"), false);
  assert.ok(shareXButton.classList.contains("is-disabled"));

  phrase.value = "";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(downloadButton.disabled, true);
  assert.equal(shareXButton.getAttribute("aria-disabled"), "true");

  phrase.value = "A";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal(downloadButton.disabled, false);
  assert.equal(shareXButton.getAttribute("aria-disabled"), null);
  assert.match(shareXButton.href, /^https:\/\/x\.com\/intent\/post\?/);
});

test("links to an X post with the current phrase and a URL that restores it", () => {
  const phrase = document.querySelector("#phrase");
  const shareXButton = document.querySelector("#share-x");
  phrase.value = "HELLO!";
  phrase.dispatchEvent(new window.Event("input", { bubbles: true }));

  const xUrl = new URL(shareXButton.href);
  assert.equal(`${xUrl.origin}${xUrl.pathname}`, "https://x.com/intent/post");
  assert.match(xUrl.searchParams.get("text"), /HELLO!/);
  const sharedPageUrl = new URL(xUrl.searchParams.get("url"));
  assert.equal(sharedPageUrl.searchParams.get("text"), "HELLO!");
});

test("opens the contribution settings menu with a link to the project repository", () => {
  const button = document.querySelector("#settings-button");
  const menu = document.querySelector("#settings-menu-list");
  button.click();
  assert.equal(menu.hidden, false);
  assert.equal(button.getAttribute("aria-expanded"), "true");

  const repositoryLink = menu.querySelector("[role='menuitem']");
  assert.equal(repositoryLink.href, "https://github.com/RDSoria/contribution-type");
  assert.equal(repositoryLink.textContent, "Go to Github repository");
  assert.equal(repositoryLink.target, "_blank");
  assert.match(repositoryLink.rel, /noopener/);
});
