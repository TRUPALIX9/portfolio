---
name: reel-to-lines
description: Turn a shared Instagram reel, post, screenshot or pasted text into deep lines for Trupal's Lines notebooks (lines.trupalpatel.com, Hindi / English / Gujarati). Reads the words, checks credit and copyright, keeps only deep lines, shows a visual keep/drop board, then saves the picks through the portfolio MCP (or src/data/shayari.ts as a fallback). Use when the user shares a reel or quote for Lines, says "add this to lines", "shayari from this reel", or "/reel-to-lines".
---

# Reel to Lines

The rules live in one place: `src/data/lines-rules.ts` (`LINES_RULES`). The portfolio MCP serves the same text
as its instructions and from its `lines_guide` tool. Read it first and follow it exactly. In short:

- Three separate notebooks: `hi` शायरी, `en` Lines, `gu` કવિતા. Not translations of each other.
- Credit: no author for the user's own lines; poet's name for public domain (died 60+ years ago);
  verified film/series one-liners as "Character, Show (S1 E2)". Never song lyrics. Never living or recent
  creators' text, including the reel's creator: say so and offer an original line on the same feeling.
- **Deep lines only.** Most candidates get dropped. Keep a line only if it names a true, specific feeling, has a
  turn, and still lands on the third read without the video. Offer a tighter rewrite when a line is close.

## Steps

1. **Read the post.** Open the link in the built-in browser. Collect the caption and the on-screen text; for video,
   step through frames and read burned-in subtitles. If it needs a login or you can't read it, ask for a
   screenshot or the caption. Never guess words.
2. **Check what's there.** Call the MCP `list_lines` (or read `src/data/shayari.ts`) so you don't add duplicates.
3. **Show a visual board** before saving anything. Use `mcp__visualize__show_widget` when available (one card per
   candidate: the verse in its script, notebook, theme, author, and a Keep / Drop / Rewrite verdict with a one-line
   reason; clicking a card's buttons calls `sendPrompt`). Otherwise use `AskUserQuestion` (multiSelect) with the
   verse in each option. Ask which to keep, and where (notebook, theme) when it's unclear.
4. **Save the picks.** With the portfolio MCP connected: `propose_lines` (drafts; `publish: true` only if the user
   said publish), with `origin` = the reel URL and `note` = why it's deep. Without it: add entries to
   `SHAYARI` in `src/data/shayari.ts` (newest first), then run `npx tsc --noEmit`.
5. **Report**: what was saved where, what was dropped and why, and that drafts wait in `/playground` → Lines.
