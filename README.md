# MarketMind AI

[![Open MarketMind AI live demo](https://img.shields.io/badge/Live%20Demo-Open%20MarketMind%20AI-00776B?style=for-the-badge&logo=githubpages&logoColor=white)](https://pratik327654.github.io/MarketMind-AI/)

**MarketMind AI helps analysts check whether company figures are comparable.** Select a company, trace a number to its source and see which claims still need review.

[90-second project walkthrough](PROJECT.md) · [Sample EV report](docs/examples/0.pdf) · [Sample quick-commerce report](docs/examples/2.pdf)

The public demo runs in the browser with four saved research examples across two industries. It needs no account, API key or database. Bookmarks and archive changes reset on refresh.

![MarketMind overview with an Indian EV market comparison](dashboard.png)

## Try it in one minute

1. Open the Indian EV comparison. Switch from market share to units and select Tata Motors.
2. Choose **Inspect sources**. Compare the 40% table entry with the 39.6% excerpt. Could rounding explain the difference?
3. Open **Workflow**. The original run accepted no findings. A separate review produced the table, so the saved status remains **Limited**.
4. Choose **View report** to download the brief. Search History for Blinkit to explore a different reporting period.

## Graph-based AI workflow

The private application uses **Google Agent Development Kit (ADK)** to connect five workflow nodes. **Verify** decides where the run goes next. It can request more research, return to analysis when enabled, or finish with the evidence available.

[![MarketMind AI workflow showing the five ADK nodes, verification loops, session storage and the separate GitHub Pages demo](MarketMind-Architecture.svg)](MarketMind-Architecture.svg)

For supported annual comparisons, Python selects the facts before Gemini receives up to three eligible statements in one call. This path skips the reanalysis loop. If a conflict affects a statement, the report can flag it for human review and withhold it from the model.

**Google ADK Web UI** was used during development to inspect agent runs and saved sessions. Analysts use the **React dashboard** to explore evidence and download reports. The public demo replays saved examples independently of the private workflow.

## Public demo and private application

| | GitHub Pages demo | Private research application |
|---|---|---|
| Data | Saved EV and quick-commerce examples | Web research with source references |
| Analysis | Displays the recorded outcome | Python checks figures before Gemini interprets eligible statements |
| Review | Inspect source notes and periods | Flag conflicts, missing measures and unsupported commentary |
| Storage | Temporary browser state | FastAPI and PostgreSQL session history |
| Output | Prebuilt HTML and PDF examples | Reports generated from saved sessions |

**Why show missing figures?** In one private FY2026 test, all three companies had a finding, but only eight of fifteen requested values appeared. Two of those eight still needed review. [See how the workflow handled the gaps](PROJECT.md#what-happened-in-one-fy2026-test).

The public code uses React, TypeScript, TanStack Query and Vite. The private workflow uses Google ADK, Tavily, Python and Gemini. The backend, credentials and private session history stay outside this repository.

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

## Validation

The production build passed TypeScript checks. A local Chromium walkthrough tested company selection, metric changes, search, evidence navigation, HTML and PDF downloads, and layouts at 320, 390, 768 and 1280 pixels. The walkthrough made no requests to external services.

## Credits

Product direction and workflow design by Pratik Nichal. gpt6.3astra implemented the frontend. Font and dependency notices are included alongside this README.

## Author

**Pratik Nichal** · [GitHub](https://github.com/Pratik327654) · [LinkedIn](https://www.linkedin.com/in/pratik-nichal/)
