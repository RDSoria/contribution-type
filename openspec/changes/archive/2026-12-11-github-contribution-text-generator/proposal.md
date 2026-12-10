# Proposal

## Why

People may want to turn a short phrase into a shareable GitHub-style contribution-grid graphic without using or modifying their real GitHub contribution history. This change introduces a local-first web app that visualizes typed text as a pattern of daily contribution squares and can later be deployed to Cloudflare.

## What Changes

- Add a short-text input and a simulated, GitHub-inspired contribution grid that encodes the entered phrase using day-sized squares.
- Show a GitHub-style calendar window from December of the previous year through December of the current year, including both full December months.
- Encode phrases of up to 16 characters using compact, clearly separated letter shapes so more text fits without expanding the calendar period.
- Explain when a phrase's glyph layout cannot fit the available weeks instead of showing a partial phrase.
- Support running the app locally and deploying it to Cloudflare with Wrangler.
- Keep all contributions synthetic; do not connect to GitHub or read, write, or imply actual contribution data.

## Capabilities

### New Capabilities
- `contribution-text-art`: Converts a short phrase into a simulated contribution-grid visualization and presents it in a calendar-like layout.

### Modified Capabilities
- None.

## Impact

- Greenfield web application; the repository currently contains no application source, tests, or package configuration.
- Adds the frontend, local development setup, and Cloudflare Wrangler deployment configuration.
- No GitHub API integration or backend is required by this proposal.
