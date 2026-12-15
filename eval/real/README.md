# Real requests: blind labels

45 public Freelancer.com project posts (f01 to f45), copied by hand on 10 to 11 Dec 2026 with names replaced by [NAME], [BRAND] or [COMPANY]. **No person has labelled them yet:** `labels_manmath.csv` is still blank, so the only figure so far uses AI-drafted labels (below). One team member (Manmath) is due to label them by hand.

## 1. The texts
`requests.csv` holds all 45 posts in full. f32 and f35 have their links kept private because the link itself contains a name.

An earlier set of labels for these posts is in `gold_ai_draft.csv` (from the Round 2 project). **An AI drafted it and the two-person review was never done.** `score.ts` maps its 13 old details to the 9 decisions and scores the app against it; the first run is in `eval/results/real-ai-draft-first-run.txt`. Treat those numbers as AI-labelled, not as independent accuracy. Human labels (step 2) replace them when done.

## 2. Label (alone, without seeing the app's results)

The app has already been run on these posts against the AI-drafted labels, so say that when the human figure is shown. The labeller should not have opened those results.

Open `label.html` in a browser: it shows each post without the app's result, saves as you go, and exports `labels_manmath.csv`. Posts are done in order from f01, so a partial set is not hand-picked. For each request, read **only the text** and put one letter per decision:

- **C**: the client said it concretely. You could act on it without asking.
- **U**: the client touches on it, but you would still have to ask.
- **M**: the client never mentions it.

Do not run the app on these posts or look at `src/core` while labelling. Write anything you were unsure about in `notes`.

| Decision | C when the client gives… | U when… |
|---|---|---|
| deliverable | what is built: a website, an Android app, an API | two options ("website or app") |
| pages | a page count, or named pages or screens | "a few pages", "all needed pages" |
| features | things users can do: book, log in, pay, search | only "user-friendly", "good features" |
| content | who provides text, photos or logo ("we will send the photos") | content is mentioned, but not who provides it |
| look | colours, example sites, or a named reference ("like our Instagram") | only "modern", "professional", "clean" |
| deadline | an exact date, or a fixed span ("in 10 days", "within 2 weeks") | "ASAP", "soon", "by March", "before Diwali" |
| done | a way to check the work is finished (a test, a list to accept) | only a goal ("to get more customers") |
| approver | who gives the final yes, by name or role | someone will only look or review |
| limits | one budget figure, or a hard technical limit ("must use WordPress") | a budget **range** (the Freelancer "Budget ₹a – b" line is a range) |

If a decision is concrete in one place and vague in another, mark **U**.

## 3. Run (after the sheet is saved and committed)
The sheet is committed first so their git timestamp is earlier than the run. The app is run once on the texts, with no rule changes, and the raw output is saved under `eval/results/`. Reported: agreement of the app with the labels, per decision and overall, and every line the app Confirmed that was labelled U or M.

Limit: with one labeller there is no second opinion, so label mistakes count as app mistakes and cannot be measured. Say "labelled by one team member" whenever the figure is shown.
