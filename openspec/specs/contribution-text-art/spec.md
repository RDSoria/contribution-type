# contribution-text-art Specification

## Purpose

This capability turns a user's short phrase into a synthetic, calendar-shaped contribution-grid graphic. It provides a visual text-art result without using real GitHub contribution data.

## Requirements

### Requirement: Render entered text as contribution-grid text art
The application MUST encode phrases of up to 16 supported characters as recognizable compact letter shapes formed from daily cells in a simulated contribution grid, with a blank week column separating adjacent letters in each word.

#### Scenario: Display a phrase
- **WHEN** the user enters supported text
- **THEN** the grid displays recognizable letter shapes corresponding to the entered text

#### Scenario: Accept a phrase that fits the available weeks
- **WHEN** the user enters a supported phrase of 16 characters or fewer whose glyph layout fits the calendar
- **THEN** the application renders the entire phrase without truncating its glyphs

#### Scenario: Keep neighboring letters distinct
- **WHEN** the user enters multiple adjacent letters in a word
- **THEN** the rendered glyphs have a blank week column between neighboring letters

#### Scenario: Explain a phrase that is too wide
- **WHEN** the phrase contains 16 or fewer characters but its glyph layout exceeds the available calendar weeks
- **THEN** the application explains that the phrase does not fit and does not display a partial phrase

#### Scenario: Reject text beyond the supported length
- **WHEN** the user attempts to enter more than 16 characters
- **THEN** the input prevents the extra characters or clearly reports the maximum length without silently rendering an incomplete phrase

#### Scenario: Update after text changes
- **WHEN** the user changes or clears the input
- **THEN** the displayed grid updates to reflect the current input and does not retain stale letter shapes

### Requirement: Provide a GitHub-inspired calendar grid
The application MUST present one square per calendar day in a week-row calendar layout, with month labels and weekday context, from December 1 of the previous year through December 31 of the current year, showing all 13 months without horizontal scrolling on a desktop viewport.

#### Scenario: View the calendar span
- **WHEN** the contribution text art is displayed
- **THEN** the calendar begins on December 1 of the previous year and ends on December 31 of the current year, with all 13 month labels represented

#### Scenario: Fit a maximum-length phrase in the one-year window
- **WHEN** the user enters a 16-character phrase whose spaced glyph layout fits the available weeks
- **THEN** the complete phrase fits within the one-year calendar without extending its date range or requiring horizontal scrolling on a desktop viewport

#### Scenario: Inspect daily cells
- **WHEN** the user views the grid
- **THEN** each displayed day is represented by a square cell and the layout communicates the month and weekday positions

### Requirement: Keep the visualization synthetic
The application MUST generate its grid locally from the text and MUST NOT access, modify, or present real GitHub contribution history as the generated result.

#### Scenario: Estimate contributions from letter intensity
- **WHEN** a phrase is rendered as contribution cells
- **THEN** the displayed contribution total is the sum of the synthetic intensity levels for its active letter cells and filled background cells, and is labeled as contributions in the last year

#### Scenario: Present GitHub-style contribution controls and legend
- **WHEN** the contribution calendar is displayed
- **THEN** it includes “Contribution settings”, “Learn how we count contributions”, and the “Less”/“More” intensity legend
- **AND** it clearly discloses that the grid and estimated count are synthetic rather than real GitHub activity

#### Scenario: Generate without GitHub data
- **WHEN** the user enters a phrase and views the grid
- **THEN** the result is generated without a GitHub account, GitHub API request, or contribution-history data

### Requirement: Export and share the generated art
The application MUST let the user export the current contribution art as an image and share it on X with the generated PNG when the browser supports file sharing or, as a fallback, with a downloaded PNG and a link that restores the phrase, without requesting GitHub or X data before the user initiates sharing.

#### Scenario: Download an image
- **WHEN** the user chooses Download image for a phrase that fits the calendar
- **THEN** the application saves a PNG image containing the current phrase, contribution total, synthetic calendar, and a disclosure that it is not real GitHub data

#### Scenario: Share the image with the native share sheet
- **WHEN** the user chooses Share on X and the browser supports sharing PNG files
- **THEN** the application opens the native share sheet with the generated PNG and a message containing the phrase and a link to the current page

#### Scenario: Fall back when file sharing is unavailable
- **WHEN** the user chooses Share on X and the browser does not support sharing PNG files
- **THEN** the application downloads the PNG and opens the X post composer with a message containing the phrase and a link to the current page so the image can be attached manually

#### Scenario: Restore a shared phrase
- **WHEN** the page is opened with a supported phrase in the `text` query parameter
- **THEN** the input and contribution calendar display that phrase

#### Scenario: Avoid sharing invalid art
- **WHEN** the phrase is empty, unsupported, or too wide to fit
- **THEN** the export and share actions are disabled

### Requirement: Support local use and Cloudflare deployment
The application MUST be runnable locally for development and provide a deployment path using Cloudflare Wrangler.

#### Scenario: Run locally
- **WHEN** a developer follows the documented local setup
- **THEN** the application can be started and used on the developer's machine

#### Scenario: Deploy with Wrangler
- **WHEN** a developer follows the documented deployment setup with Cloudflare credentials configured
- **THEN** the application can be deployed to Cloudflare using Wrangler
