# Course Outline Converter

Turns university course outlines (PDF or pasted text) into a checked deadline table, a weekly workload chart and a calendar file.

**Live app:** https://course-outline-converterr.vercel.app

## What it does

1. Enter your term start date (and reading week), so "Week 5" turns into a real date.
2. Upload an outline PDF or paste the text, with a course code.
3. Gemini finds every graded item, and the server checks the answer with Zod.
4. Fix anything wrong in the table. My own rules flag missing dates, TBD dates, missing weights, week-only dates and course totals that aren't 100%.
5. See which weeks are heavy (over 20%) and what has no date yet.
6. Download an `.ics` file for Google, Apple or Outlook calendar.

"Try the sample outline" loads a made-up course without using the API, so the demo works even when the free quota runs out.

## Running

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # add your Gemini API key to .env.local
npm run dev                  # http://localhost:3000
npm test
```

Get a free key at [Google AI Studio](https://aistudio.google.com/apikey).

## Files

| File | What it does |
| --- | --- |
| `src/app/page.tsx` | The page, and saving to localStorage |
| `src/app/api/extract/route.ts` | Checks the upload, reads the PDF, asks Gemini |
| `src/components/` | Term setup, add outline, review table, dashboard |
| `src/lib/schema.ts` | The data shape and the rules for TBD, weeks and "best 4 of 5" |
| `src/lib/gemini.ts` | Prompts and the Gemini call (retries once) |
| `src/lib/dates.ts` | Dates and term weeks |
| `src/lib/rules.ts` | Flags, course totals and weekly totals |
| `src/lib/calendar.ts` | The `.ics` file |
| `eval/eval.ts` | Accuracy check against my hand-labelled outlines |

## Figma designs

The UI was designed in Figma in two versions, V1 and V2. The Figma agent was used to turn both versions into a clickable layout so you can switch between them.

**Link:** https://kneel-mule-81983304.figma.site

## AI usage

I used Claude as a coding assistant throughout:

- **Written by AI:** most of the code, including the components, API route, prompts, rules, date and schema logic, calendar export, tests, eval script and CSS. It also drafted the gold labels for the 5 development outlines.
- **My work:** I planned the product and its scope, chose and collected the outlines, got permission to use them, checked and corrected the dev labels, and labelled the 5 held-out outlines myself. I also ran the evals and decided on each prompt change, tested the app with students, designed the Figma versions, deployed it, and built the project commit by commit.
- **Gemini** (`gemini-3.5-flash-lite`) is the model inside the app that reads the outlines.

## Development history

Changes made while building the app:

- **Simplified the code** from about 2,100 lines to about 1,200, keeping every feature but merging and shortening files.
- **Simplified "best 4 of 5" groups.** Each item now stores its share of the weight plus a `countBest` number, instead of three separate group fields. The course total counts only the best N items, so there's no false "105%" warning.
- **Cut two extra flags** (exam clash, date before term) to keep the scope small.
- **Made the eval stop on failed API calls.** At first, a busy Gemini server (error 503) was scored as "found nothing", which wrongly dropped recall to 19%. The eval now stops without scoring, and finished outlines stay cached.
- **Improved the prompt in three versions.** v0 was a one-line baseline. v1 added rules for dates, TBD and weights. v2 switched to one row per line of the grading table and fixed problems found in v1.

## Evaluation

I labelled 10 real University of Waterloo Fall 2026 outlines: 5 to improve the prompt (dev) and 5 held out to test the final prompt once. Full results: [eval/results.md](eval/results.md).

**How it's scored**
- **Found:** gold rows the AI returned, matched by exact title.
- **Dates right** and **Weights right:** out of the rows found.

| | Found | Dates right | Weights right |
| --- | --- | --- | --- |
| Target | 90% | 90% | 90% |
| Dev, first prompt (v0) | [x]% ([x]/43) | [x]% | [x]% |
| Dev, v1 | [x]% ([x]/43) | [x]% | [x]% |
| Dev, final prompt (v2) | 91% (39/43) | 97% (38/39) | 100% (39/39) |
| Held-out, final prompt | [x]% | [x]% | [x]% |

### What went wrong and why

- **v1 split grouped items into separate rows.** For example, "5 Python assignments, 5%" became 5 rows, but the outline never names them separately. v2 fixed this by using one row per grading-table line.
- **Dates were run into titles (SYDE 161).** That outline has long, wrapped table cells. When the PDF is turned into text, the title and date columns run together, so the AI returned titles like "Sketches due in tutorial". Because the eval matches titles exactly, 4 items it actually found were scored as missed, so real recall on dev is close to 43/43.
- **An exam period was treated as a date (MATH 115).** The outline gives the final exam period as a range, and the AI used the last day as the exam date. That conflicts with the "exam period means no date" rule, and it's the riskiest kind of mistake, because the app would show a date the outline never gave.
- **Weights were 100% right,** most likely because these outlines put weights in clear tables.

### Caveats

- The sample is small: 43 rows from 5 outlines, so one mistake moves a score by about 3 points.
- The prompts were tuned on the dev outlines, so dev scores are likely higher than real-world accuracy. The held-out score is the fairer number.
- All 10 outlines come from one university and use similar templates.

## Privacy and security

- Outlines are sent to Google's Gemini free tier, which Google may use to improve its products. The app says this by the upload button.
- I asked permission before using each outline. The PDFs aren't in the repo; only my labels are.
- Nothing is saved on the server. Your data stays in your browser.
- The API key is only on the server, never in the code or the browser.
- The server checks the course code, file type, file size (4 MB) and text length.

## Limits

- Scanned PDFs have no text, so paste the text instead.
- "Best 4 of 5" assumes one rule per type in a course (for example, all quizzes).
- No rate limit beyond Google's free quota.
- English only, no mobile layout, and the 20% line is fixed.

## Future improvements

- **Prompt:** keep dates out of titles, and never turn an exam period into a date.
- **Eval:** match titles that are close rather than exact, so wording differences aren't counted as misses.
- **Data:** test on outlines from other universities and formats.
- **Grading rules:** support two grading schemes (like MATH 115) and bonus marks, instead of using only the first scheme.
- **PDF reading:** better table extraction, and reading scanned PDFs with OCR.
- **App:** a mobile layout, and an option to pull updated dates (like a TBD final exam) back into the calendar.
- **Reliability:** retry automatically when Gemini is busy (error 503), and add a rate limit so one person can't use up the shared quota.
