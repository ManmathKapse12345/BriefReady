# Roadmap

Ordered. Each step names who it is for and what it needs.

1. **Test with real clients and real people (next, 2 to 3 weeks).** For freelancers and small agencies. Collect 30 to 50 real client requests with permission, have two freelancers label them blind, and report agreement and wrongly-Confirmed counts that are not written by the author of the rules. Already built: the `/test-it` page, where a freelancer rates the app on a request they received and sends back a result block; `scripts/tally-feedback.ts` counts them. Needs: participants, a consent note, a labelling sheet. This replaces every SIMULATED number.
2. **Measure Smart mode.** Same real requests through the model path, compare against rules-only on the same labels. Needs: a model key on the deployment and the labelled set from step 1. Only then say anything about its accuracy.
3. **Hindi, Kannada and Hinglish in Devanagari/Kannada script.** For Indian freelancers, whose clients often write mixed language. Needs: lexicon and rule work per language and labelled examples from real chats. Today only English and Roman-script Hinglish work.
4. **Save and share a brief.** A link a client can open to see the brief and answer questions in the page, with an account-free edit link. Needs: a small database, expiry and delete, and a privacy review, because it ends the "nothing on the server" promise.
5. **Import from email threads.** WhatsApp exports are already read (pick the client, only their words are used). Email threads with quoted history need their own parser, and both need tests on real exports, which we do not have. Needs: real exported threads, shared with consent.
6. **Longer requests and attachments.** Lift the 6,000-character limit with section-aware checks; read text from PDF briefs. Needs: chunking that keeps quotes word for word.
7. **Scope history.** Keep every frozen version and show how the agreed scope moved over time, with each change linked to the client's message. Needs: step 4's storage.

Not planned: letting a model write brief lines directly. The point of the product is that every line is the client's own words.
