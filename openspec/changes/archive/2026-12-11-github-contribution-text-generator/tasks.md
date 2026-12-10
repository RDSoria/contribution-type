# Tasks

## 1. Application foundation and text encoding

- [x] 1.1 Select and scaffold a static frontend stack with local development and test commands; verify dependency installation and that the starter app runs locally.
- [x] 1.2 Implement deterministic day-cell glyph patterns, supported-character normalization, spacing, and short-input validation; verify unit tests cover supported glyphs, spaces, empty input, unsupported characters, and the maximum length.
- [x] 1.3 Document supported characters and input limits in the app help text; verify the guidance matches the encoding behavior.

## 2. Contribution calendar experience

- [x] 2.1 Build the responsive contribution grid with month labels, weekday context, synthetic cell levels, and the specified December-to-current-year date window; verify calendar tests cover date boundaries and weekday alignment.
- [x] 2.2 Connect the short text field to the grid, including live update and clear behavior; verify component tests confirm recognizable glyph output and removal of stale cells.
- [x] 2.3 Add accessible labels and responsive layout behavior for the input and grid; verify keyboard operation and a narrow-viewport rendering.
- [x] 2.4 Document the app's local usage and explicitly state that its grid is synthetic; verify the documented local command works and the UI makes the synthetic nature clear.

## 3. Cloudflare deployment

- [x] 3.1 Add Wrangler configuration for the chosen static build output and deployment scripts; verify a production build produces the configured asset directory.
- [x] 3.2 Document Cloudflare prerequisites and Wrangler deployment steps; verify the documented build/deploy commands match project scripts and do not require credentials for local use.

## 4. Integration verification

- [x] 4.1 Run the full test suite and production build, then verify the built app renders an entered phrase in the expected calendar window without network access to GitHub.

## 5. Previous two-year iteration (superseded by section 6)

- [x] 5.1 Change the calendar bounds to December 1 two years before the current year through November 30 of the current year; verify tests cover both boundary dates, all 24 month labels, and weekday alignment.
- [x] 5.2 Raise the text limit from 8 to 16 characters in the encoder, input, help text, and README; verify tests confirm 16 characters render fully and longer input is rejected or reported.
- [x] 5.3 Run the full test suite and production build; verify the preview shows the two-year range and remains horizontally usable on a narrow viewport without GitHub API calls.

## 6. Keep 16 characters in a one-year window

- [x] 6.1 Return calendar bounds to December 1 of the previous year through November 30 of the current year; verify boundary dates, 12 month labels, and weekday alignment.
- [x] 6.2 Replace the wide glyphs with tightly packed 3×5 patterns while retaining the 16-character limit; verify every supported character and that all 16 glyph slots fit within the available week columns.
- [x] 6.3 Update visible date/length guidance and README; run tests and build, then verify the desktop layout fits without horizontal scrolling and the narrow layout remains usable.

## 7. Improve text legibility

- [x] 7.1 Add a blank week column between adjacent letters, preserve wider word spaces, and calculate the required columns; verify “HAPPY NEW YEAR” fits and over-wide input is reported without partial rendering.
- [x] 7.2 Update the help text and design/spec artifacts to explain spacing and fit feedback; verify the UI message matches the layout calculation.
- [x] 7.3 Run tests and production build; verify representative words remain legible and the 12-month calendar stays within its desktop panel.

## 8. Match the GitHub contribution area

- [x] 8.1 Recreate the contribution panel hierarchy, GitHub-style labels, settings control, month/weekday labels, and Less/More legend while preserving the annual window.
- [x] 8.2 Derive the visible annual contribution estimate by summing active synthetic cell intensities; clearly disclose that the count and grid are synthetic and verify with tests.
- [x] 8.3 Run the full test suite/build and inspect desktop and mobile layouts against the supplied reference.
