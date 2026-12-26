# MarketMind AI

[![Open MarketMind AI live demo](https://img.shields.io/badge/Live%20Demo-Open%20MarketMind%20AI-00776B?style=for-the-badge&logo=githubpages&logoColor=white)](https://pratik327654.github.io/MarketMind-AI/)

**Pratik Nichal · AI engineering portfolio**

MarketMind helps analysts compare companies and inspect the evidence behind a finding. This interactive portfolio demo includes four saved research examples, two industry comparisons and downloadable reports. It runs as a static website without a database, API keys or paid model calls.

![MarketMind overview with an Indian EV market comparison](dashboard.png)

## Try a one-minute walkthrough

1. Open the EV comparison. Change the chart from market share to units and select a company to see its source.
2. Notice the **Limited** status. The saved table covers 88% of the market, but the original workflow accepted no findings. A later review of the table did not change that outcome.
3. Open **View report** to download the PDF or inspect **Evidence**. Search History for Blinkit to see a different reporting period.
4. Bookmark a run, archive it and restore it. Changes to example records reset on refresh.

## Run the demo

[Open the live demo](https://pratik327654.github.io/MarketMind-AI/) in your browser. No installation is required.

### Optional local setup

To run your own copy, install Python 3 and run this command from the repository root.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Keep the terminal open and enter `http://127.0.0.1:8080/` in your browser on the same computer. This address works only while the local server is running. Press Ctrl+C to stop it.

The prebuilt site is in `docs/`. It uses relative asset paths so it works under a repository subdirectory. For GitHub Pages, use the branch containing this README and the `/docs` folder as the publishing source.

## Development

Use Node.js 22.12+ and npm. The React interface uses TypeScript, TanStack Query and Vite.

```sh
npm ci
npm run build
npm run preview
```

Edit the examples in `src/examples.json` and their matching PDF and HTML files in `public/examples/`. Rebuild after changes.

## How the full application works

The private application uses Google ADK to coordinate search, analysis and verification. Tavily retrieves excerpts, Gemini proposes findings and conditional implications, and Python checks reporting periods, entity scope, units and citations. FastAPI and PostgreSQL serve saved sessions. Unresolved conflicts remain visible for human review.

This repository contains the frontend showcase and saved examples. It excludes the live research backend, credentials, database and private session history. The demo does not run inference. Static examples illustrate historical research and should not be treated as current market data.

## Validation

The production build passed TypeScript checks. A local Chromium walkthrough tested company selection, metric changes, search, evidence navigation, HTML and PDF downloads, and layouts at 320, 390, 768 and 1280 pixels. The walkthrough made no requests to external services.

## Credits

Product direction and workflow design by Pratik Nichal. ChatGPT implemented the frontend. Implementation and testing were AI-assisted. Font and dependency notices are included alongside this README.

## Author

**Pratik Nichal** · [GitHub](https://github.com/Pratik327654) · [LinkedIn](https://www.linkedin.com/in/pratik-nichal/)
