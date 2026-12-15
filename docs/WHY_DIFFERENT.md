# What is different here, and what is not

Searched on Tue 15 Dec 2026: 16 web searches, listed at the end. Every tool in the table has a page we opened and read. We read public pages and abstracts; we did not sign up for or test any of these products, so "does" below means "its page says it does".

## The closest things that already exist

| Name | What its page says it does | Same as BriefReady | Different |
|---|---|---|---|
| [Briefance](https://briefance.com/) | Paste a client email, get a 9-slot brief, the gaps to ask about, a price band, and a check of later asks (in scope, ambiguous, change order) with a drafted reply | The closest match. Same user, same paste-in start, gaps and questions, later-message check | It also prices the work, which we do not. Its sample brief rewrites the client ("End of quarter, soft target"); ours shows only the client's words. Full briefs need an account; ours does not |
| [Text2Task](https://www.text2task.com/) | Paste an email or WhatsApp message, get a project with tasks, deadline and budget, with the source text highlighted, saved only after you approve | Takes WhatsApp text, shows the source, a person decides | It makes tasks to do. We track nine decisions and say which are vague or never said |
| [BriefShield](https://www.notion.com/custom-agent-templates/briefshield) (Notion agent) | Reads a request and lists what is defined, what is missing, the assumptions and scope risks, with a follow-up message. Says it does not invent details | Same aim: show uncertainty, do not fill it in | It is an AI agent inside Notion. Ours is a web page where code checks each line against the text |
| [Scope-Creep Catcher](https://dev.to/krishti/scope-creep-catcher-1jp7) | A local app that splits a client message into asks and marks each as included, billable extra or needs clarification, with a change order | Very close to our Changes tab, and also keeps text on your machine | It starts from a signed statement of work. We start from the raw request and compare with the client's earlier words |
| [Glossa Contradiction Check](https://www.pr.com/press-release/953864) (press release) | Finds requirement pairs that conflict or overlap across a project and traces each to its source conversation | Flags contradictions and keeps the source | Built for software implementation teams with many conversations. Ours covers one client's dates, amounts, counts, platforms and approvers, and misses softer conflicts |
| [QVscribe](https://qracorp.com/qvscribe-features/) | Scores engineering requirements 1 to 5 by fixed rules, shows the exact words behind each finding, and looks for contradictions between requirements | Fixed rules, same input gives the same result, finding tied to the words | For engineers writing formal requirements, far more mature. Ours reads informal client messages |
| [LangExtract](https://github.com/google/langextract) | A library that pulls structured data out of text with a model and maps each item to its place in the source; items it cannot find get no position, so you can filter them out | The same idea as our first check (G1): no match in the source, no entry | A general library. We add checks for vague wording, for numbers and for the right topic |
| [Claude Citations](https://platform.claude.com/docs/en/build-with-claude/citations) | An API feature that returns cited text with pointers into the document that are guaranteed valid | Quotes that really are in the source | It shows where text came from, not whether the client was specific |
| [Paska](https://arxiv.org/abs/2305.07097), [ALICE](https://link.springer.com/article/10.1007/s10515-024-00452-x), [ClarifyGPT](https://arxiv.org/abs/2310.10996) (research) | Paska finds quality problems such as ambiguity in requirements; ALICE finds contradictions with logic plus a model; ClarifyGPT spots unclear requirements and asks questions before writing code | The three problems we work on are known research problems | They were evaluated on real or public data sets. Ours has only been tested on AI-made or AI-labelled data |

## NOT new

- Turning a messy client message into a brief.
- Listing what is missing and writing the questions to send back.
- Checking a later message against the agreed scope and drafting a reply.
- Spotting vague words with word lists and rules.
- Finding contradictions between requirements.
- Tying each extracted item to its exact place in the source.
- Letting a model propose and plain code check it.
- Accepting WhatsApp text, and running locally with no account.

## NEW IN THIS PRODUCT

These are about the pages we opened, not about every tool in the world.

- I did not find a client-brief tool whose page says that a line shows only the client's own words, and that a real quote still stays Unclear when the wording is vague.
- I did not find one that puts the client's later answers through the same checks as the first request, so "whatever is reasonable" cannot fill a gap.
- I did not find one that says it reads Roman-script Hinglish, or that asks which sender in a WhatsApp export is the client and quotes only that person.
- I did not find one that publishes its failed first test runs next to the fixed numbers.

## WHAT WE CANNOT CLAIM

- That nobody else does this. A product may do any of it without saying so on the page we read.
- That we are more accurate than any tool above. We ran no comparison.
- That it works for real clients. No outside tester's results are in yet, and all labels are AI-made (SIMULATED).
- That a Confirmed line is always right. On the blind set, 12 of 540 cells are still wrongly Confirmed after fixes (MEASURED on SIMULATED data, `eval/results/blind-after-fix.txt`).
- That it catches every contradiction. It found 5 of 12 on that set.
- That Hinglish is solved. Agreement is 77% on 20 AI-written requests, after tuning on them (`eval/results/hinglish-after-fix.txt`).

## In one line

**The parts are known; what BriefReady adds is a strict rule for small client jobs: a line is the client's own words, or it is a question.**

## Searches

| # | Query | Opened from it or because of it |
|---|---|---|
| 1 | AI tool turn vague client request email into project brief freelancers | briefance.com |
| 2 | AI scope of work generator from client messages flags missing information questions to ask client | [ScopeGuard post](https://contra.com/community/F62EvYLU-i-built-scope-guard-a-one-page-ai), [ScopeLock article](https://news.lavx.hu/article/scopelock-taming-the-client-chaos-with-ai-powered-scope-definition) |
| 3 | scope creep detector tool freelancers paste client message compare with agreed scope change order | [Crept article](https://startupfortune.com/crept-catches-scope-creep-inside-gmail-before-the-freelancer-has-already-lost-the-money/) |
| 4 | requirements ambiguity detection tool natural language requirements vague words QVscribe requirements smells | QVscribe, Paska |
| 5 | LLM structured extraction verbatim quote source grounding exact text spans library langextract | LangExtract README |
| 6 | contradiction detection in requirements documents automated conflict detection formal logic LLM paper | ALICE |
| 7 | WhatsApp chat to project brief or quotation AI tool freelancers India Hinglish | [WhatsForm article](https://whatsform.com/blog/whatsapp-for-freelancers/) |
| 8 | WhatsApp chat export extract requirements tasks AI tool client messages scope | [A WhatsApp export analyser](https://dev.to/match_mgt/how-i-built-a-whatsapp-chat-analyzer-powered-by-claude-ai-mgl) (for dating chats) |
| 9 | LLM clarifying questions ambiguous software requirements ClarifyGPT requirements elicitation | ClarifyGPT |
| 10 | Anthropic citations API cited text exact passages guaranteed valid pointers documents | Claude Citations docs |
| 11 | AI brief analyzer agency finds gaps contradictions in client brief quotes the brief generates clarification questions | BriefShield |
| 12 | github open source client brief analyzer freelancer scope creep extract requirements evidence quotes | Scope-Creep Catcher |
| 13 | client brief tool every requirement linked to exact client quote "confirmed" "missing" scope evidence freelancer app | nothing new that opened |
| 14 | AI project scoping tool detects conflicting requirements in client emails contradictory budget deadline flags contradictions | Glossa, [BRDGenAI](https://brdgenai.vercel.app/), [an n8n scope check](https://n8n.io/workflows/20840-detect-scope-creep-in-client-emails-with-gmail-openai-and-google-sheets/) |
| 15 | Hinglish code-mixed requirements extraction client brief tool Roman script Hindi freelancers | language research only, none opened |
| 16 | paste WhatsApp conversation with client generate project scope or requirements "WhatsApp" freelancer scope tool AI | Text2Task, [Client Brief Generator](https://apps.apple.com/us/app/client-brief-generator/id6759202714) |

Seen in results but not described here, because the page did not open for us: ReqBrief, Scope Creep Defender, ScopePilot, the Notion scope creep agent.
