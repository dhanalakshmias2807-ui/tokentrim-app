# Retro

My reflections on the 6-day build (15–21 Dec 2026).

## How this was built (being open about it)

I built TokenTrim **with an AI coding assistant (Claude Code)**, which wrote most of the code and the
first drafts of the documents. My part: following the plan every day, making the decisions, setting
up the Vercel deployment and the Neon database myself, checking the app, contacting people for
customer interviews, and confirming my hours in [BUILD_LOG.md](BUILD_LOG.md).

## What went well

- The app was built and went live in 5 working days: https://tokentrim-app.vercel.app
- It has 42 automated tests, CI is green on every push, and every price and quality tier has a source.

## What was hard for me

- **Getting real customer conversations was the hardest part.** I sent LinkedIn invitations with a note
  to 3 people working at AI companies on 16 Dec and kept trying to reach out, but nobody replied before the
  deadline. I also ran out of free LinkedIn notes for the month. I decided not to fill the gap with
  made-up answers. See [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md).
- I'm new to coding tools, so ideas like "localhost", deployment and finding settings in Vercel were new to me.

## What I'd do differently

- Start on Day 1 instead of Day 2.
- Contact people for customer interviews much earlier, and many more than 3, through more channels
  (WhatsApp, college seniors, developer communities), not only LinkedIn.
- Understand each part of the code myself before moving on, instead of mainly relying on the AI.

## What I learned

- How a web app goes from my laptop to a live link (GitHub → Vercel).
- Why a cheaper model, caching and batching can cut an LLM bill a lot.
- An AI's answer must be checked before you trust it. The app does the same thing: the AI only fills
  in the form, and the user checks the numbers.
