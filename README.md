# Contribution Type

![Contribution Type screenshot](./screenshot.png)

Turn a short phrase into a synthetic GitHub-inspired contribution calendar. The grid is generated in your browser and does not connect to GitHub or use real contribution history.

The calendar spans 13 named months: December of the previous year through December of the current year. Its compact letter patterns have a blank week between letters and fit many phrases up to 16 characters. If a phrase is too wide for the calendar, the app explains that rather than showing a partial phrase.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). To run the automated tests and create a production build:

```sh
npm test
npm run build
```

## Entering text

The preview updates as you type. It supports up to 16 characters: letters A–Z, digits 0–9, spaces, and `. , ! ? - : ' "`. Letters are displayed in uppercase. Unsupported symbols are left blank in the phrase pattern; the input reports which symbols were not recognized.

The generated squares are decorative text marks only. They are not GitHub contributions, and the app does not request or store GitHub data.

## Deploy to Cloudflare

You need a Cloudflare account with Workers enabled. Authenticate Wrangler once:

```sh
npx wrangler login
```

Then build and deploy the static site:

```sh
npm run deploy
```

The deploy script runs `npm run build` first; `wrangler.jsonc` publishes the resulting `dist/` directory as static assets. Local development and tests do not require a Cloudflare account or credentials.
