# Bazous UI

**The open-source interface kit of [Bazous](https://bazous.com).** Every money question (*how much do I have now? what do I owe before payday? how low might I go?*) is a self-contained module, rendered in five languages from a public data contract. Anyone can add, improve or translate one without ever touching an account, a key or real data.

[![npm](https://img.shields.io/npm/v/@bazous/ui)](https://www.npmjs.com/package/@bazous/ui) [▶ Demo](https://bazous.com/demo) · [Live gallery](https://bazousdotcom.github.io/ui/) · [Question matrix](docs/matrix.md) · [Contributing](CONTRIBUTING.md) · [Français](README.fr.md)

## What is inside

| Folder | Role |
| --- | --- |
| `schema/snapshot.schema.json` | The contract: the Bazous API response (`GET /api/v1/cockpit`), the only thing the kit knows about. |
| `schema/canvas.json` | The Capture canvas contract: the tags, classes and intents an AI is allowed to write. |
| `src/modules/<id>/` | One module = one question. A pure `select(snapshot)` function and a React view. |
| `src/primitives/` | Card, tile, row, button, cash-flow chart. |
| `src/i18n/`, `src/format/` | Five languages (FR, DE, IT, RM, EN) and Swiss number formatting: `3’420.50` everywhere. |
| `src/engine/scenario.ts` | The kit's only computation: replaying the bills when a "what if" lever is switched on. |
| `src/canvas/` | The CSS and bridge of the Capture canvas (sandboxed iframe, no network request). |
| `fixtures/` | Invented households computed by the real Bazous engine: Léa and Sam "before" (`before.json`) and "after" the diagnosis (`after.json`), a demo household and an empty one, with their answers (`answers-*.json`). |
| `src/answers/` | The answer pictures: a `drawVisual()` function without React, and the `<AnswerPicture>` component. |
| `schema/answers.schema.json` | The contract of the answers and their `visual` block. |
| `gallery/` | The public gallery: every module, the drawn answers and the matrix, in five languages and two themes. |
| `docs/matrix.md` | The matrix: the 17 questions, their module, their picture, and the ones still waiting for one. |

## Financial weather

The full-width `financial-weather` module shares the selected month and payment moves with the dashboard. It shows the lowest projected balance, its date and a weather state for each month. A month that drops below zero is always a storm, even if it recovers. A partial month or doubtful data gets no weather unless it drops below zero. The landscape follows the calendar (snow, meadow, flowers, russet leaves) and the sky follows the balance. The path links the months; its height is not an amount. Music and sounds are synthesised in the page and stay off until the person turns them on. The Alpine scene loads on visibility and falls back to two-dimensional rendering when WebGL is unavailable. The readable figures remain available without animation.

```tsx
import { Dashboard, createFinancialWeather } from "@bazous/ui";
import "@bazous/ui/styles.css";

const weather = createFinancialWeather({
  currency: snapshot.base_currency,
  targets: householdPlan.monthEndTargets,
  tolerance: householdPlan.tolerance,
  alert: householdPlan.alert,
  today: householdPlan.today,
});
return <Dashboard modules={[weather]} snapshot={snapshot} locale="fr" />;
```

The host supplies targets in major currency units keyed by ISO year-month, a nonnegative tolerance, an alert threshold at least as high, and today's ISO date. A target is compared only if the last calendar day is in the forecast and currencies match. `findModule("financial-weather")` works without a private plan. No journal, credentials or account details are bundled. Keep runtime plans in the host. This is a projection, and the weather rules are illustrative.

## The modules

**One question, one expert answer.** Nobody should have to know what to ask: each module arrives with the answer. A good module reads as one sentence: a verdict, its tone (fine, watch out, risk) and, when useful, the reason.

| id | Question | Size | Reads from the contract | Shows today | Intents emitted | Expert answer? | What is missing | Target verdict (fictional example) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `available-now` | How much do I have now? | tile | `opening_balance`, `accounts`, `data_quality` | What is available, and "N accounts without a balance" | — | ✅ yes | How fresh the figure is | "3’420.50 CHF available · 1 account without a balance, figure incomplete" |
| `due-before-payday` | What do I owe before payday? | tile | `due_before_next_income`, `gap_before_next_income`, `opening_balance`, `next_income_date` | "Covered · X left" or "X short before income" | — | ✅ yes, the model to follow | — | already there |
| `low-point` | How low might I go? | tile | `low_point`, `next_income_date`, `second_income_date` | Projected low point and its date, "N days before income" | — | ✅ mostly | A tone: +50 and −1’200 look alike | "Low point −1’240 on 20.10 · overdrawn 4 days before payday" |
| `margin-after-payday` | What will be left? | tile | `end_of_horizon`, `second_income_date`, `data_quality` | The margin at a date, flagged when recurring items have no amount | — | ✅ yes | — | already there |
| `monthly-structure` | What does a month cost me? | narrow | `structure`, `debts`, `data_quality` | Fixed costs / income, ratio, structural margin, debts | — | ⚠️ mostly figures | A judgement: is this ratio healthy? | "Your fixed costs take 76 % of income: about 2’200 CHF a month is left" |
| `next-actions` | What next? | wide | `actions`, `next_income_date` | "N decisions · M min", grouped, each with advice | `mark_paid`, `reschedule`, `classify_transaction`, `review_obligation`, `open` | ✅ yes, the most "expert" | — | already there |
| `pay-cycles` | What falls due each pay cycle? | full width | `cycles`, `events`, `next_income_date`, `horizon_end` | The bills of each pay cycle | `mark_paid`, `open` | ⚠️ a list, no conclusion | Which cycle is tight | "The 24.10 → 24.11 cycle is the tightest: 5’600 out for 4’800 in" |
| `what-if` | What if I move a payment? | full width | `points`, `events`, `main_cycle`, `low_point`, `end_of_horizon`… (11 fields) | Curve, horizon, "Why?", levers to switch on, "Save as scenario" | `set_horizon`, `save_scenario` | ❌ asks the person to explore | Lead with the best lever | "Best move: pay the rent on 24.10 → no day below zero" |
| `payday-pressure` | How much pressure before payday? | wide | `opening_balance`, `due_before_next_income`, `gap_before_next_income`, `cycles` | Two circles of proportional area (available / due), the largest, second and next bill | — | ✅ yes | — | "You are 3’800 CHF short until 30.10" |
| `cost-constellation` | Where does my money go each month? | narrow | `structure` | Each category of fixed costs as a star around the monthly total | — | ✅ yes | — | "Kids take 32 % of your fixed costs" |
| `money-flow` | Where does my income go each month? | full width | `structure` | The monthly income as a river that splits into one ribbon per category of fixed costs and one for what is left; the missing part enters in red when the costs exceed the income | `focus` | ✅ yes | Income by source and variable spending: the contract only has the total and the fixed costs | "Of 5’200 CHF of income, 67% goes to fixed costs: 1’740 CHF is left" |
| `balance-river` | Why does my balance go down? | full width | `points`, `events`, `low_point`, `opening_balance` | The balance as a step river, the 4 largest outflows numbered and explained | — | ✅ yes | — | "4 bills make 52 % of the outflows down to the low point" |
| `bill-map` | Which bills weigh the most? | full width | `events`, `as_of`, `horizon_end`, income dates | Each bill as a bubble (date, weight, currency), the heaviest 7 days shaded | — | ✅ yes | — | "From 01.11 to 07.11, 4’900 CHF goes out: 35 % of the period" |
| `financial-weather` | When could my balance drop below zero? | full width | Daily points, events, opening balance and data quality | Low date, balance, coverage, optional gap to target and original path after a move | `focus` | ✅ yes | No weather on partial or doubtful data, unless below zero | "The lowest balance is 120 CHF on 18.04" |
| `month-wall` | What does each month look like? | full width | `points`, `events`, `opening_balance` | One column per month: in, out, low point, month end, its curve and its largest movements | — | ✅ yes | — | "November is the tightest month: low point −6’000 CHF on 28.11" |

**Where 0.1 stood:** 5 modules answer, 2 show data, 1 asks the person to explore. No module returns `null`: with incomplete data they answer in part and say so.

**Pictures from the community (0.4):** in September 2026 people using Bazous sent five hand-made dashboards ("Cash River", "Deadline Galaxy", "Pressure Shockwave", "Calendar Wall", "Category Constellation"). Their figures were typed in by hand and sometimes contradicted each other; the five modules above keep the drawings and take every number from the engine. Decorative parts (orbits, halos) were left out, and so were the ideas the contract cannot answer yet: a forecast range for variable spending and a delay cost per bill. Both need new fields in the contract first.

**« Nuit » (0.5): money drawn as light, and scenes you can question.** The five pictures become night scenes: gold is money you have, red is what is missing, green is the income that comes. In the dark theme they glow as night; in the light theme (« Jour », 0.6) the same scenes turn to ivory, with deeper colours and soft shadows instead of glows. The scenes share one **focus** (`ctx.focus`), changed with a `focus` intent and kept by `<Dashboard>`:

- **drill down:** a month in `month-wall` lights it in every scene; a star, planet or numbered cause opens that bill, with all its occurrences;
- **filter:** the category band of `bill-map` and the stars of `cost-constellation` narrow every scene to one category (events carry `category` since 0.5);
- **roll up:** `bill-map` groups by bill, week, category or month; `balance-river` reads by day or by week;
- **what-if:** « What if I pay it on 30.10? » moves one occurrence to the next payday; `replayMoves` replays the engine's events (with nothing moved it is the engine's curve), the old river stays as a ghost and the payday core is recomputed from the engine's due amount.

The focus bar above the grid says what is shown and undoes it piece by piece. Nothing is saved, and every intent still reaches the host. Asking in words is the assistant's job: in ChatGPT or Claude, the same answers come from `get_household_answers`.

**The scenes in the assistants (0.7).** The five « Nuit » scenes are React and run on bazous.com; Claude and ChatGPT show a static card. `drawVisual` now draws each of them as a still picture (`orbit`, `constellation`, `river`, `billmap`, `wall`), in the card's light or dark theme. The engine sends them when one of these questions is asked on its own; such an answer may then have the tone `ok`, since it is given in full even when all is fine. Two labels the community saw are fixed as well: the low point of the valley keeps a ring of the card's colour so the curve never crosses it, and a moved bill keeps a name as long as half the picture.

**The income as a river (0.7.1).** A sixth picture from the community: `money-flow` draws the monthly income splitting into one ribbon per category of fixed costs and one for what is left, each as thick as its amount; when the costs exceed the income, the missing part enters in red. It reads `structure` only. Income by source and variable spending wait for new fields in the contract.

**A property you let (0.8).** The community asked « Mon bien locatif est-il rentable ? » (*is my rental property worth it?*). An owner knows the rent and the loan payment, rarely what is left once the owner costs, the interest and the local tax are paid, nor what that is on the money actually put in. The engine answers it from one year of figures the household gives once (value, rents, costs, loan, local tax), in the property's own currency, and sends a `waterfall`: the year's rent as one bar, cut into what each deduction takes, the net gain in green (a loss runs past the rent, dashed), the cash it costs once the loan capital is repaid, and the gross, net and on-equity yields. Swiss taxes and capital gains are left out, and said so in the answer.

On bazous.com the same answer is a « Nuit » scene you can question, `<RentalScene>`: the year's rent flows as light into costs, interest, local tax and the net gain, particles running along each ribbon. **Drill down** from all the properties to one, then to its costs line by line; the breadcrumb **rolls back up**. Roll the unit up too: per year, per month, per 100 of rent. **What if**: rent +5 %, costs −10 %, rate −0.5 point, one empty month; every combination comes computed by the engine (`outcomes`), the flow morphs to it, figures count to their new value, and the real year stays as a dashed ghost with its amounts. Properties in different currencies are never added up: they become planets to open. Motion follows `prefers-reduced-motion`.

```tsx
import { RentalScene } from "@bazous/ui";

<RentalScene answer={answer} locale="fr" onEdit={() => openProfile("rental_properties")} />
```

**Next:** make the answer part of the contract (each module gives a one-sentence verdict with its tone, tested in all five languages), then give `monthly-structure` and `pay-cycles` a verdict, and turn `what-if` into "the best move", recommendation first. Contributions on these three modules are welcome.

## Answers with pictures

Bazous also answers in sentences (`GET /api/v1/answers`, and the MCP tool `get_household_answers` for Claude and ChatGPT). An answer may carry a `visual` block: the kind of picture, the figures to draw and a caption that says the same answer from another angle. The engine computes everything; the kit draws it.

| `kind` | Question | What the picture shows |
| --- | --- | --- |
| `runway` | What do I owe before payday? | The runway to payday, the bills on the way, what is available against what is due |
| `valley` | How low might I go? | The balance valley, the zone below zero, the low point |
| `shift` | What if I move a payment? | Before / after: the bill moved to payday, both curves replayed by the engine |
| `days` | How long could I last without income? | The days of fixed costs covered, out of the recommended 90 |
| `balance` | What falls due each pay cycle? | What comes in against what goes out, and the gap |
| `countdown` | Is my health insurance premium going up? | The countdown to the deadline, the premium step |
| `horizon` | What will be left? | The curve to the end of the period, the finish line and what it means in days of fixed costs |
| `calendar` | Which big yearly expense is coming soon? | The next 90 days and the yearly bills that fall in them |
| `leak` | Am I paying avoidable fees? | What the fees add up to over 10 years |
| `jar` | Have I set aside enough for my taxes? | Twelve months to fill against the tax bill, and what it means per day |
| `gauge` | Can I still pay into my pillar 3a? | Paid and still possible up to the limit, and the days until 31.12 |
| `deadline` | Does a contract need cancelling soon? | Today, the day the letter must arrive, the renewal |
| `orbit` | How much pressure before payday? (0.7) | The « Nuit » orbit, still: the days to payday circle what you have, one planet a day sized by what falls due |
| `constellation` | Where does my money go each month? (0.7) | The fixed costs as stars, one a category, sized by its share; the three brightest named |
| `river` | Why does my balance go down? (0.7) | The balance down to its low point, the largest outflows as numbered beads (same-day beads stacked) |
| `billmap` | Which bills weigh the most? (0.7) | The bills as a map sized by amount, the heaviest week lit |
| `wall` | What does each month look like? (0.7) | One column a month down to its lowest balance, the tightest month lit |
| `waterfall` | Is my rental property worth it? (0.8) | The year's rent cut into costs, interest and local tax, the net gain left, the cash it costs, the yields |

```tsx
import { AnswerPicture, type Answers } from "@bazous/ui";

function Answer({ answer, locale }: { answer: Answers["answers"][number]; locale: "en" }) {
  return (
    <article>
      <p>{answer.question}</p>
      <AnswerPicture visual={answer.visual} locale={locale} />
      {answer.visual && <p>{answer.visual.caption}</p>}
      <p>{answer.answer}</p>
    </article>
  );
}
```

Without React (a static page, the assistants' card): `import { drawVisual } from "@bazous/ui/answers"` returns an `SVGSVGElement`, or `null` when there is nothing to draw. The picture follows the theme through the `--bz-*` tokens.

The questions without a picture yet ("How much do I have now?", "What next?", "What does a month cost me?", "What if one of the incomes stopped?") are open for contributions: open an issue with your angle. The [matrix](docs/matrix.md) (and its [live version](https://bazousdotcom.github.io/ui/#view=matrix)) shows where each question stands.

## The rules that do not move

1. **No network.** A module makes no request, stores nothing and sets no cookie. It emits an intent (`mark_paid`, `reschedule`, `open`…) that the app executes. A test scans `src/` and fails otherwise.
2. **The engine computes, the kit shows.** Modules select and format figures the server already computed. One deliberate exception: replaying levers, which with no lever reproduces the engine's curve to the cent (tested).
3. **Five languages or nothing.** Every key exists in all five languages; every module renders in all five languages and every test household without a missing key, `NaN` or `undefined`.
4. **Swiss numbers.** `3’420.50` in every language, a true minus sign, short dates `24.09`. Numbers never go through `Intl` (browsers disagree on fr-CH and it-CH).
5. **Invented data only** in this repository.

## Using the kit

```bash
npm install @bazous/ui
```

```tsx
import "@bazous/ui/styles.css";
import { Dashboard, MODULES, type ModuleAction, type Snapshot } from "@bazous/ui";

function Cockpit({ snapshot }: { snapshot: Snapshot }) {
  const onAction = (action: ModuleAction) => {
    // the app calls its API with the user's token, then reloads the snapshot
  };
  return <Dashboard modules={MODULES} snapshot={snapshot} locale="en" theme="dark" onAction={onAction} />;
}
```

Fonts are not bundled: load Playfair Display (500, 600) and Montserrat (400, 500, 600).

## Developing

```bash
npm install
npm run dev        # gallery on http://localhost:5173
npm run check      # types, tests, build
```

Publishing a GitHub release `vX.Y.Z` (matching `package.json`) runs the tests and publishes the package on npm with provenance.

## Translations

Romansh follows Rumantsch Grischun; a review by a native speaker is welcome (label `lang:rm`).

## License

MIT. The kit is free; the Bazous name, its logo and the Bazous Cloud service are not covered by this license.
