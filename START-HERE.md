# Start here

This template is a freebie page gated by a short survey. She answers a few questions, gets the freebie, and every answer lands in GoHighLevel.

You only change **one block**: `SETTINGS` near the bottom of `public/index.html`. Your AI does it with you in two short steps: first the branding, then the questions.

**What you need ready:**
- your creator's name, and the freebie (a PDF, or a link to it)
- a cover photo or image of the freebie, if you have one
- her colors, or a screenshot of her brand
- her audience's main countries

Open this folder in **Claude** (Claude Code, or the Claude desktop app's Code tab). The prompts below are written for Claude. If you use another AI, paste them as they are: each one starts with a line that tells your AI how to adapt.

**See what you're building as you go.** Ask Claude to start the preview, and the page opens on `localhost`, the real way to preview it. Double-clicking `index.html` isn't enough: fonts, photos and links often don't show that way.

## Step 1: brand it

Paste this:

```
If you are not Claude: these steps were written for Claude. Do each one in the
most effective way you can with the tools you have, and tell me plainly if a
step isn't possible for you.

I'm a growth operator. This folder is a freebie-survey template for the creator
I work with. Read START-HERE.md and public/index.html first.

Help me brand it by filling in the SETTINGS block in public/index.html. Only
change that block, and only the brand, creator, freebie, text and topCountries
parts. Don't touch the questions yet. Never touch the code under
"END OF SETTINGS".

Ask me one question at a time, and don't guess anything:
1. The creator's name, and the language of the page.
2. The freebie's title, and 2 or 3 short lines on what's inside.
3. The cover photo or image of the freebie. If I have one, tell me to put it
   in public/assets and use it. If I don't, leave it empty: the page draws a
   simple cover.
4. The freebie itself: the file (I'll put it in public/assets) or a link to it.
5. Her brand: colors (hex codes, or I describe them, or I share a
   screenshot), light or dark background, fonts (or the vibe she wants), film
   grain yes or no, round or square corners. Pick fonts that exist on Google
   Fonts and build the fontsUrl for them. Make sure text on the accent color
   is easy to read.
6. Her audience's main countries (they go to the top of the country list).
7. Every text on the page (buttons, consent line with her name, thank-you
   screen), in the page's language and in her tone.

Before the first question, start the localhost preview and open it, so I can
watch the page change as we go. The preview is set up in .claude/launch.json
(it runs "node preview.mjs" and opens http://localhost:5500). If that can't run
here, start another simple local server for the public/ folder. Never just
open the file directly: I need the localhost address.
```

## Step 2: write the questions

Paste this:

```
If you are not Claude: these steps were written for Claude. Do each one in the
most effective way you can with the tools you have, and tell me plainly if a
step isn't possible for you.

Now the survey questions, in the "questions" part of the SETTINGS block in
public/index.html. Only change that part.

First ask me, one at a time: what the creator teaches, and what result her
audience wants.

Then rewrite the 8 questions so they fit HER niche and HER audience:
- Keep all 8, in the same order, with the same id and type.
- Keep each question's "job" (written next to it). The words and answer
  options change, the job doesn't.
- Keep the same number of answer options.
- The country question stays as it is.
- Never ask "how much would you invest" directly: people answer what they
  wish, not what they have. Keep an indirect purchasing-power question like
  the dream-number one (what she'd need to earn per month to quit her job and
  feel at ease), adapted to her niche, in her currency.
- Keep it short and casual, in the page's language.

Show me all the questions before you write them in the file, and let me change
anything. Then write them in and refresh the localhost preview so I can click
through them. (The matching fields in GHL create themselves, nothing to set up
there.)
```

## Step 3: click through it on localhost

If the preview isn't open yet, ask Claude: "Start the localhost preview." In Claude it opens right next to the chat. Anywhere else, run `node preview.mjs` in this folder and open http://localhost:5500 in your browser.

On `localhost` the page is in **preview mode**: click through the whole survey as if you were her. Nothing is sent anywhere.

## Step 4: connect GHL and put it online

Follow `README.md`. It covers Vercel, Netlify and Cloudflare, and what to do on any other host.
