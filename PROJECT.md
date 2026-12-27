# MarketMind AI · Project walkthrough

**Pratik Nichal** · [Open the interactive demo](https://pratik327654.github.io/MarketMind-AI/) · [Back to the README](README.md)

## Can a chart be useful when no finding passed verification?

The first example shows three EV brands accounting for 88% of the market in a saved table. The run still says **Limited**. The table came from a separate review of the source material. The original workflow accepted zero findings. Keeping both visible lets a reviewer inspect the numbers without rewriting the research record.

## A 90-second demo

| Time | Show | Explain |
|---|---|---|
| 0–20 s | Open **Overview** and select the 2025 Indian EV comparison. | The three visible brands account for 154,843 units in the saved retail table. The remaining 12% of share falls outside this selection. |
| 20–40 s | Switch from market share to units. Select Tata Motors and open **Inspect sources**. | A source gives 39.6% and the table shows 40%. Rounding could explain the difference. The period and the definition of a sale still matter. |
| 40–60 s | Open **Workflow** and review the outcome. | The separate table remains visible while the original run keeps its Limited status. |
| 60–75 s | Switch to the quick-commerce comparison. | Blinkit and Zepto appear in the same dated excerpt. The undated Instamart figure cannot establish a trend. |
| 75–90 s | Choose **View report** and open the PDF. | A reviewer can follow the figures back to their sources and see what still needs checking. |

[EV research brief](docs/examples/0.pdf) · [Quick-commerce research brief](docs/examples/2.pdf)

## How the private application handles an annual comparison

The public site replays saved examples. The following workflow runs in the separate local application for supported English questions about up to three companies in one fiscal year.

1. **Retrieve.** Google ADK coordinates research. Tavily returns excerpts. Each retained source has a publisher and an identifier.
2. **Check the figures.** Python matches the company, fiscal year, measure and unit. It checks for conflicting values and separates annual measures from quarterly figures and snapshots.
3. **Select the evidence.** A company may have an accepted finding while several requested measures remain missing. If a conflict affects a statement, the report can show it for review while withholding it from model input.
4. **Interpret.** Gemini receives up to three eligible statements in a single application call. It proposes a conditional business implication for each. The workflow skips the call if no statements qualify.
5. **Report.** Python checks references and filters the commentary. Each company receives a labelled AI interpretation or a rule-based check. The application retains the figures independently of the commentary.

### What happened in one FY2026 test

An IT services comparison requested five measures for each of three companies. The report displayed eight of the fifteen values, including two flagged for review. Two statements went to the model. The final summary used one AI interpretation and two rule-based checks.

This test illustrates why the interface reports **company coverage**, **metric coverage** and **AI commentary** separately. It does not measure accuracy across industries. The checks can miss unfamiliar wording, and a conditional comment still needs human review.

## Explore the public code

| File | What to look for |
|---|---|
| [src/examples.json](src/examples.json) | Saved values, periods, source references and review notes |
| [src/Report.tsx](src/Report.tsx) | Report, Evidence and Workflow views |
| [src/main.tsx](src/main.tsx) | Navigation, history and the demo guide |
| [public/examples/](public/examples/) | Downloadable HTML and PDF briefs |
| [vite.config.js](vite.config.js) | Relative asset paths and the GitHub Pages build |

[Pratik Nichal on GitHub](https://github.com/Pratik327654) · [LinkedIn](https://www.linkedin.com/in/pratik-nichal/)
