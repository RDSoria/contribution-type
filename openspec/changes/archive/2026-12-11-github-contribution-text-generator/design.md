# Design

## Context

This is a greenfield project with no existing application stack, source files, tests, or deployment configuration. See proposal.md for motivation and specs/contribution-text-art/spec.md for externally observable behavior.

## Goals / Non-Goals

**Goals:**
- Keep the app static and local-first, with no server-side state or GitHub integration.
- Make the phrase-to-grid mapping deterministic so the same input produces the same visual result.
- Provide a responsive calendar visualization inspired by the supplied GitHub contribution graph.
- Keep local development and Cloudflare deployment instructions aligned with the chosen static app setup.

**Non-Goals:**
- Reading, importing, or publishing real GitHub contribution data.
- User accounts, persistence, sharing services, or a backend API.
- Pixel-perfect replication of GitHub's private contribution rendering implementation.

## Decisions

- **Mirror the GitHub contribution panel hierarchy and copy.** Place the annual contribution total above the grid, a “Contribution settings” control at the opposite edge, and the calendar inside a subtle bordered panel. Use month/weekday labels and a footer with “Learn how we count contributions” and a “Less”/“More” scale. Add a plain-language synthetic-data disclosure without implying the estimate is fetched from GitHub.
- **Estimate the displayed total from the synthetic marks.** Each active day already has a deterministic intensity from 1–4; sum those intensity values and display the result as “N contributions in the last year.” Do not use GitHub APIs or real activity data.

- **Use a static client-side web application.** The product behavior is an input and a generated visualization, so a backend would add deployment and data complexity without a need. A conventional frontend build and local development server can support both local use and static hosting through Wrangler.
- **Encode glyphs using compact 3×5 day-cell patterns with letter separation.** Each character occupies three week columns and five weekday rows. Insert one blank week column between adjacent non-space glyphs; spaces remain three-column blank slots. This keeps letters distinguishable while retaining a high text capacity.
- **Include complete December months at both calendar boundaries.** For current year `Y`, render December 1 of `Y-1` through December 31 of `Y`, with week rows aligned Monday through Sunday. Keep the 13-month display within the compact panel without desktop horizontal scrolling.
- **Support up to 16 characters without extending the calendar.** The renderer computes the actual week-column width, including letter gaps and spaces. If it exceeds the available full weeks, show a validation message and render no partial text. “HAPPY NEW YEAR” uses 51 columns and fits the typical 52–53-week window.
- **Normalize supported text and constrain it to a short length.** Accept a documented set of Latin letters, digits, spaces, and basic punctuation; normalize letter case for glyph lookup while preserving the user's input in the field. Enforce a 16-character limit and handle unsupported characters predictably as blank glyph slots.
- **Use Wrangler for static deployment.** Keep deploy configuration minimal and target Cloudflare's static asset hosting. Local development remains available without Cloudflare credentials; deployment requires the developer's own Cloudflare setup.

## Risks / Trade-offs

- [Separators and spaces increase phrase width] → Calculate actual glyph width before rendering and clearly report when a phrase will not fit.
- [A custom glyph set may not cover all user input] → Support a stated character set and provide visible validation or a predictable fallback for unsupported characters.
- [Some 16-character phrases could exceed the year grid] → Validate layout width against available weeks and avoid rendering a truncated phrase.
- [Cloudflare deployment details may vary with the frontend framework] → Select the framework/build target during implementation and verify the Wrangler configuration against its generated static output.

## Migration Plan

No existing deployment or user data needs migration. Add local setup and Wrangler deployment instructions, verify a local build, then deploy the static output to a Cloudflare test environment before publishing. Roll back by redeploying the previous static asset version or removing the test deployment.
