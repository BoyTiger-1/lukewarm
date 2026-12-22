# Lukewarm

Live: https://boytiger-1.github.io/lukewarm/

Everything in your fridge is 39 °F. Only some of it bites.

![Landing page: six fridge objects at one temperature, knitted as six columns of stitches](docs/screens/land0-1440.png)

People on oxaliplatin, a common chemotherapy, can get pins and needles, burning or cramps from touching something cold. The standard advice is to avoid cold. Lukewarm works out which cold things matter today, for this person, and what to change first.

It is a planning aid. It does not diagnose, it has not been tested on patients, and a care team's instructions come first.

## What it does

- Calculates how cold your fingertip gets from each thing you touch: 31 common objects, or your own.
- Keeps a personal cold line that rises after each infusion, peaks near day three and sinks again. Log what stung and what was fine, and the line moves.
- Finds the least-effort set of gloves, sleeves and habits that brings touches back above the line. Rule one out and it searches again.
- Walks your fingers through a trip, minute by minute, for every leaving hour in the forecast.
- Says when a cold drink will be warm enough to try, with a separate line for swallowing.
- Knits the whole course of treatment into a blanket, one block per day.
- Prints a page for the care team, and makes a card for a helper that lives entirely inside its link.

![Today page, bare hands](docs/screens/today-1440.png)

## Run it

```
cd app
npm install
npm run build
npm run preview
```

Open http://localhost:5109 and choose "Try it with a sample person". Node 24 or newer. More in [RUN.md](RUN.md).

## How it works

**Fingertip.** A one-dimensional heat-flow model runs from finger bone through fat, dermis and epidermis, across a contact layer and any glove, into the object. Thin walls with liquid behind them (cans, bottles) are handled separately.

**Finger in cold air.** One heat store with wind, radiation, gloves and blood flow that narrows over time.

**Personal line.** 3,000 candidate histories, reweighted by each entry. The starting shape comes from the N08CB trial. Its width is our judgment.

**Plan.** Choosing changes is a weighted set-cover problem. Lists are short, so branch and bound solves it exactly in the browser. A test compares it with brute force on 200 random homes.

## What we measured

| Part | Checked against | Result |
|---|---|---|
| Fingertip cooling | Published times for materials it was not fitted to (Geng 2006) | 33 of 39 predictions inside the middle half of volunteers. A regression with the same inputs got 15; ignoring material got 12 |
| Finger in 5 °C air | 11 people it was not fitted to (Wang and Hurr 2023) | Average error 1.7 °C |
| Personal line | 300 simulated people | Error falls from 3.6 °C with no entries to 2.0 °C after 15 |
| Warnings on single touches | The same simulated people | After 15 entries: 92% of reactions flagged, 26% of harmless touches flagged. A fixed 22 °C limit: 92% and 46% |
| Day-ahead weather | 14,100 hours at 10 US airports | Average miss 1.8 °C |

Rerun with `npm run evaluate`.

## What we have not shown

Nobody having chemotherapy has used this. The personal line was tested only on people we invented. The lab volunteers were healthy and 18 to 35, touching blocks at 2 °C or colder, so fridge and room temperatures are an extrapolation. Wood is predicted poorly, typically off by a factor of 2.9. Glove, sleeve and drink numbers are calculated, not measured. The app says all of this on its evidence page.

## Privacy

Everything stays in the browser. The only outside request is to Open-Meteo, and only if you add a town; the location is rounded to 0.1 degree, about 10 km.

## Tests

`npm test` runs 21 unit tests. `npm run e2e` runs 23 browser checks against the built app, plus one live weather check with `LIVE=1`.

## Sources and licenses

Code is MIT. Font: Familjen Grotesk, SIL Open Font License.

- Geng and others 2006, Annals of Occupational Hygiene, [doi:10.1093/annhyg/mel030](https://doi.org/10.1093/annhyg/mel030). We use the published numbers from Table 4 and do not redistribute the paper.
- Wang and Hurr 2023, Mendeley Data, CC BY 4.0, [doi:10.17632/r757g64c6b.2](https://doi.org/10.17632/r757g64c6b.2)
- Sudhakaran and Kim 2024, Mendeley Data, CC BY 4.0, [doi:10.17632/ts7g5nsptk.2](https://doi.org/10.17632/ts7g5nsptk.2)
- Pachman and others 2015, Journal of Clinical Oncology, [doi:10.1200/JCO.2014.58.8533](https://doi.org/10.1200/JCO.2014.58.8533)
- Attal and others 2009, Pain, [doi:10.1016/j.pain.2009.03.024](https://doi.org/10.1016/j.pain.2009.03.024)
- OncoLink, Penn Medicine: [oxaliplatin](https://www.oncolink.org/cancer-treatment/oncolink-rx/oxaliplatin-eloxatin-r) and [oxaliplatin neuropathy](https://oncolink.org/print/html/6275)
- Weather by [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Airport readings from the Iowa Environmental Mesonet.
