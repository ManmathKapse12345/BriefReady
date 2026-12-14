# Architecture

One pure-TypeScript engine (`src/core`) runs in the browser and on the server. The server is only a thin model proxy for the optional Smart mode.

## The trust rule

A proposer can only suggest a line with a quote. Code decides. Whatever is shown to the user as the client's words was cut from the client's text by `locateQuote`, never written by a proposer.

```
text ──► proposeByRules (+ optional LLM)  ──► verifyAll: G1 G2 G3 G4 ──► compile ──► Brief
```

| Gate | Question it answers | If it fails |
|---|---|---|
| G1 | Is the quote a word-aligned piece of the text? | line dropped |
| G2 | Is the wording concrete (no "soon", "flexible", "a few")? | line Unclear |
| G3 | Do the numbers and dates in the claim appear in the quote? | claim removed, Unclear |
| G4 | Is the quote about this decision? | line dropped |

## Round 3 additions

### 1. Answer-back loop (`answers.ts`, `thread.ts`)

- `parseReply(reply, asked)` splits a reply into answers. A line starting `N.`, `N)` or `N:` answers the Nth question that was sent (the numbering of the copied client message). A label (`Deadline:`, `Budget -`) wins over a number. Bullet or indented lines continue the previous answer. `5-6 pages` and `2.5 lakh` are never read as answer numbers. A bare date or amount is typed only if that question was open.
- `verifyAnswer` runs the same four gates. G1 is run on the reply text. G4 passes because the answer is anchored to a question, with the reason shown. G3 is trivial because the value is the quote. G2 is `findVague` plus `gapForAnswer(decision, quote)`, which is looser than the request rule (the question already set the topic) but still needs a concrete thing: an exact date, a page count or named pages, one named approver, a number or hard tool for limits, and so on. `NON_ANSWER` phrases ("idk", "as discussed", "will let you know", "later") never confirm.
- Merge (`thread.ts`): a concrete answer replaces an Unclear or Missing decision (the old lines move to `earlier`, shown as "Replaces: …"). A vague answer keeps it Unclear and `sharpQuestion` rewrites the question quoting the reply. A decision that is already Confirmed is never silently replaced.
- Each reply stores the question order it answered (`asked`), so numbering stays right after later edits. The person can remap any answer with a dropdown.

### 2. Conflict flags (`claims.ts`, `conflicts.ts`)

- `extractClaims(text, doc)` finds comparable facts, each with its exact quote and span: deadline dates (only after a strong marker such as "by", "launch", "deadline"), amounts (only in a clause about money), page counts and named page lists, approvers (name or role, with scope: design, content, ...), platforms, and counts of other things.
- A claim is **soft** when it is a milestone, range, bound ("up to", "at most"), recurring cost, or phased ("later"). Soft claims never make a conflict.
- `disagree(a, b)` compares two hard claims of one kind. Named pages more than the stated count is a conflict.
- Only the latest text that says anything about a point counts (`effectiveClaims`), and a confirmed reply answer written after both sides settles it. Conflicted lines are downgraded to Unclear, the Brief shows a banner, and one question replaces the generic one.

### 3. Change-request check (`changes.ts`)

- `freezeAgreed` snapshots the Confirmed lines and texts. `checkChange(frozen, message)` extracts claims from the message and compares them with the agreed claims, then reads the remaining clauses.
- Each ask is **covered** (same fact, or its content words are already in the brief), **changes** (same decision, different fact: old and new quote side by side), **new** (an add cue with words not in the brief), or **vague** (style asks, flagged not judged). Small talk is ignored. The reply it drafts is plain text to copy; nothing is sent.

## Persistence

`Workbench.tsx` saves request, replies, frozen brief, edits, added/removed lines and ticks to `localStorage` (key `briefready:v2`, versioned, in try/catch) and loads them after mount. A different request (an example, "Paste your own") starts a new thread. **Clear saved data** removes everything. Nothing is sent to the server.

## Server (Smart mode only)

`POST /api/analyze` masks emails and phones, asks an OpenAI-compatible model for JSON proposals, parses them with Zod, and returns proposals. The browser re-runs all four gates. Failures fall back to rules-only. Rate limit 30 requests per IP per hour. Request bodies are not logged. `GET /api/health` reports whether a model is configured.

## Hardest problem

Deciding when two quotes really contradict. A date after "draft by" is not a deadline, "up to 8 pages" next to "6 pages" is not a conflict, and "Meera approves the design, Rahul approves the content" is two people with different scopes. The answer was to be strict about what counts as a claim, to treat soft wording as never conflicting, and to measure false flags on all 43 labelled requests plus 14 legitimate look-alikes (0 false flags). The price is recall: a contradiction phrased without a marker is missed rather than invented.
