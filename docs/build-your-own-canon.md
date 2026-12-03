# Build your own canon: mini-crm-site

The mechanism in this pack is the form pipeline, the database, the board, the alerts and the report. Keep it. What ships on top of it is one invented cleaning company: its colours, its page structure, seven deal stages, a follow-up rhythm, a list of lost reasons, a 15-minute callback target and the wording of the alert. All of that is an example. Replace it with yours using the recipes below.

## What is baked in

| File | What it holds | Slot that overrides it |
|---|---|---|
| `app/public/index.html` | Landing look | The `:root` token block at the top of its `<style>` |
| `app/src/admin.js` | Board and sign-in look | The `:root` token block at the top of `STYLE` (same token names) |
| `app/public/index.html` body | Page structure and copy for a local service | Your own sections and text; rules in `skills/crm-customize/references/landing-copy.md` |
| `skills/crm-operate/references/pipeline-rules.md` | Stage meanings, follow-up cadence, lost reasons | `STATUSES`, `OPEN_STATUSES`, `WON_STATUSES`, `FOLLOW_UP_DAYS`, `LOST_REASONS` in `app/src/config.js` |
| `app/src/lib.js` `formatLeadMessage` | Alert wording | `ALERT` in `app/src/config.js` |
| `skills/crm-operate/scripts/report.py` `DEFAULTS` | Callback target, stale rule, small-sample line | `REPORT` and `FIRST_CONTACT_SLA_MIN` in `app/src/config.js`, read with `--config app/src/config.js`; or a JSON copy of `templates/report.example.json` |

`app/src/config.js` is the one slot file for process and wording. The two `:root` blocks are the slot for the look.

## Recipe 1. Design: from a screenshot or URL to this pack's tokens

Inputs: your existing site (a URL is best), or 2 screenshots of it at 1440 and 390 wide. No site yet: 2 or 3 pages you like.

1. Read the values. With a URL, ask your agent to list computed styles for the body, headings, the main button, inputs and the page container. With screenshots, estimate and round.
2. Fill the tokens. Both files use the same names:

   | Token | Meaning | Shipped landing value |
   |---|---|---|
   | `--bg`, `--surface` | Page background, field and card background | `#fbfaf7`, `transparent` |
   | `--text`, `--muted` | Main text, secondary text | `#1c1c1a`, `#5f5e58` |
   | `--border` | Lines around the form and inputs | `#e3e1da` |
   | `--accent`, `--on-accent` | Button colour and the text on it | `#0b6e4f`, `#fff` |
   | `--danger` | Error text, late-lead marker on the board | `#b3261e` |
   | `--font`, `--font-size`, `--font-size-sm`, `--font-size-lg`, `--line-height` | Type | system stack, 16px, 13px, 18px, 1.55 |
   | `--font-size-xl` | Headline (landing only) | `clamp(28px,5vw,44px)` |
   | `--radius` | Inputs and buttons; cards add a few pixels to it | `10px` |
   | `--radius-pill` | Counter pills in the board header (board only) | `99px` |
   | `--space` | Spacing step; every gap and padding is a multiple | `4px` |
   | `--container` | Page width (landing only) | `980px` |

3. Edit the first `:root` block in `app/public/index.html`, then the dark-mode block right under it (colours only). Do the same in `STYLE` in `app/src/admin.js`. Do not edit the layout rules below the `LAYOUT` comment.
4. A web font needs a `<link>` or `@font-face` in `index.html`; then put its name first in `--font`.
5. Take colours, type and spacing from a reference. Leave its logo, photos and wording.

Test: run `npx wrangler dev` in `app/`, open `/` and `/admin` in light and dark mode at 390 and 1440 wide. Put your site next to it. A person who was not part of the work should say they belong together. Check that button text and muted text stay readable (contrast 4.5:1 or better). Then `cd app && node --no-warnings test/run.mjs`.

## Recipe 2. Stages: from your last 20 deals

Inputs: your last 20 closed deals, won and lost, from wherever they live (notes, chat, a spreadsheet). Hold 5 of them back for the test.

1. For each of the other 15, write the timeline in one line: what happened, on which day, who made the next move.
2. Mark the points where a deal waited on you or on the customer. Each distinct waiting point that shows up in at least a third of the deals is a stage. Fewer is better; five to seven is normal.
3. Name each stage by what is true when a card is in it ("price sent"), not by what you hope ("hot").
4. Write them into `STATUSES` in `app/src/config.js`. Keep the shipped keys where the meaning matches and change only the label: keys are stored in the database. A new or removed key needs a migration; follow `skills/crm-customize/references/schema-changes.md`.
5. Set `OPEN_STATUSES` (still needs work) and `WON_STATUSES` (money agreed or received).
6. Follow-up rhythm: for each stage where you waited on the customer, take the median days between your touches in the deals you won. Put it in `FOLLOW_UP_DAYS`. The board shows it as a hint in the follow-up field.
7. Lost reasons: list the reason for each lost deal in the customer's words, merge near-duplicates, keep five to eight. Put them in `LOST_REASONS`.
8. Rewrite `skills/crm-operate/references/pipeline-rules.md` to match, so the operator's rules and the code agree.
9. Run `python3 skills/crm-customize/scripts/check_config.py app` and `cd app && node --no-warnings test/run.mjs`.

Test: replay the 5 held-out deals on paper. Every day of each deal must fit exactly one stage, and each lost one must fit one reason. A deal that sits between two stages means the stages overlap; one that fits none means a stage is missing.

## Recipe 3. Thresholds: from your own callback data

Inputs: at least 8 weeks of leads in the database, or your call log if you are starting.

1. Export the database: in `app/`, run `npx wrangler d1 export crm --remote --output crm.sql`. Then, from the repo folder, run `python3 skills/crm-operate/scripts/report.py --dump app/crm.sql --config app/src/config.js`. To try it without a deploy, use `--dump examples/sample-data.sql --now 2026-11-16T12:00`.
2. Callback target: read "median first contact". Set `FIRST_CONTACT_SLA_MIN` to a number your team hits on about half of leads today, then tighten it. A target nobody meets turns every card red and people stop looking.
3. Stale rule: in your won deals, find the longest normal silence between touches. Set `REPORT.staleDays` one day above it and `REPORT.staleStatuses` to the stages where silence is a risk.
4. `REPORT.smallSample` decides when the fast-versus-slow line is called a hint. Leave it at 20 unless you have a reason.
5. Work hours and digest hour: set `WORK_HOURS` and `DIGEST_HOUR` to when someone really answers the phone.

Test: run the report with `--now` set four weeks back, using the new values. The "Do today" lists should name leads that did go cold. If they name leads that closed fine, the rule is too tight.

## Recipe 4. Voice: from your site and your reviews

Inputs: your current site text, 10 to 20 customer reviews or messages, 5 messages you sent to customers that got a reply. Hold back 3 reviews.

1. From reviews, copy the phrases customers use for the problem and the result. These are your headline words.
2. From your own messages, note sentence length, how you greet, whether you use first names, what you never say.
3. Rewrite the page in `app/public/index.html` following the section order in `skills/crm-customize/references/landing-copy.md`: headline, one proof line, form, what happens next, price range, reviews, phone. Use only numbers you can back up.
4. Match the promise to the system: the callback time on the page equals `FIRST_CONTACT_SLA_MIN`, the hours equal `WORK_HOURS`.
5. Set the alert labels in `ALERT` in the language your operators read.
6. Keep field names, the hidden `website` input and the `utm_*` inputs as they are.

Test: read the page next to the 3 held-out reviews. The page should describe the service the way those customers do. Then ask someone outside the business what happens after they press the button; they should answer from the page alone.

## B2B variant

The shipped stages fit a short local sale with one decision maker. For B2B, run Recipe 2 on your own deals; typical differences:

- Stages gain a qualification step and a proposal step, for example new, qualified, meeting held, proposal sent, negotiation, won, lost. Add them through a migration.
- `FOLLOW_UP_DAYS` gets longer and the callback target is measured in hours. Set `FIRST_CONTACT_SLA_MIN` to minutes all the same, for example 240.
- The form asks for company and work email. Set `FORM.requireEmail` to `true` and add fields with `skills/crm-customize/scripts/add_field.py`.
- `LOST_REASONS` usually include budget, timing, no decision and chose a competitor.
- One phone number per contact stops being true. Dedup by phone still works for a single buyer; several people from one company become separate contacts.

## When to recalibrate

- After every 20 to 30 closed deals, or once a quarter: rerun Recipe 3 and reread the lost reasons.
- "(no reason given)" or a free-text reason outside `LOST_REASONS` passes 20% of lost leads: the vocabulary no longer fits.
- A stage holds cards that never move, or operators skip it: rerun Recipe 2.
- You change the site design, the price list or who answers the phone.

Shared method behind these recipes: https://github.com/mavrin-xv/agent-skill-packs/blob/main/docs/build-your-own-canon.md
