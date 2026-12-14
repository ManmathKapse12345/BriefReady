# Real requests: blind labels

23 public Freelancer.com project posts (ids f01, f02, f25 to f45), first collected on 10 to 11 Dec 2026. These give the first accuracy figure on real text. The labels must come from people, not from the app or an AI.

## 1. Fill in the text (once, one person)
Only f01's text survived. For every other row in `requests.csv`, open the link, **copy the client's post by hand** (no scraping tools), and paste it into the `text` column. Remove names, company names, phone numbers, emails and links. If a post is gone, write `GONE` in `text`. f32 and f35 have their links kept private because the link itself contains a name; ask Manmath for them.

## 2. Label (each person alone, before anyone runs the app)
Copy `labels_TEMPLATE.csv` to `labels_<yourname>.csv`. For each request, read **only the text** and put one letter per decision:

- **C**: the client said it concretely. You could act on it without asking.
- **U**: the client touches on it, but you would still have to ask.
- **M**: the client never mentions it.

Do not look at the app, the other person's sheet, or `src/core`. Write anything you were unsure about in `notes`.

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

## 3. Run (Manmath and Claude, after both sheets are saved and committed)
The sheets are committed first so their git timestamp is earlier than the run. The app is run once on the texts, with no rule changes, and the raw output is saved under `eval/results/`. Reported: agreement between the two people, agreement of the app with each person, and every line the app Confirmed that a person marked U or M.
