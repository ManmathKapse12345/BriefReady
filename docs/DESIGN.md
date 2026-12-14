# Design

Written from the code as it is (`src/app/globals.css`), not a plan.

## Type
- Body and UI: IBM Plex Sans, 15 px, line height 1.5.
- Client quotes and the request text: IBM Plex Mono, 13.5 px. Monospace marks "these are the client's exact words".

## Colour (tokens in `globals.css`)
| Token | Hex | Use |
|---|---|---|
| ink | #16213a | text |
| mute | #4d5870 | secondary text |
| line | #d5dce8 | borders |
| wash | #eef1f6 | page background |
| paper | #ffffff | cards |
| ok / ok-wash | #136b53 / #e2f2ec | Confirmed |
| warn / warn-wash | #8a4f03 / #fcefd6 | Unclear |
| bad / bad-wash | #a3231b / #fce8e5 | Missing |
| accent | #2740c9 | links, focus ring |

Status colour always comes with a word (Confirmed, Unclear, Missing), never colour alone.

## Shape
- Corners: `rounded-md` almost everywhere; `rounded-xl` only for the two main panels.
- Focus: 2 px accent outline on every control.
- The request pane looks like ruled paper; highlights in it are green (confirmed) and amber (unclear).

## Rules
- No gradients, glow, emoji or invented figures on screen.
- No horizontal scroll at 390 px (an e2e test checks it).
