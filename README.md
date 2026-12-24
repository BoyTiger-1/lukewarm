# Lukewarm

Live: https://boytiger-1.github.io/lukewarm/

After chemo, a door handle can sting.

![A red house at dusk in the snow, with a round button that says: hold the door handle](docs/gallery/01-porch.png)

People on oxaliplatin, a common chemotherapy, can get pins and needles, burning or cramps from touching or swallowing something cold. The standard advice is to avoid cold. In January that covers most of a house. Lukewarm is that house: you walk through it room by room, and frost sits on the things that would sting today, for this person.

It is a planning aid. It does not diagnose, it has not been tested on patients, and a care team's instructions come first.

## What it does

- **Rooms.** Outside, hall, living room, kitchen and bathroom, drawn in 3D. Every label is the temperature a fingertip falls to, not the temperature of the thing. Below your line it turns blue and the thing frosts over.
- **Touch.** Hold any of 31 common things, or one you describe, and watch a fingertip cool in real time, bare or covered.
- **Get ready.** The least-effort set of gloves, sleeves and habits that keeps touches above the line. Put one in place and its frost melts in the room. Rule one out and it searches again. There is a short bag list for infusion day.
- **Check in.** Tap things once for fine, twice for prickled, three times for hurt. Your line moves and says by how much.
- **When can I?** Fourteen small doors, one a day. A door opens when a cold drink, ice cream or six other wishes are probably fine again, never sooner than the number of days a care team gave. The dates go into any calendar as a file.
- **Warm a drink.** How long to wait, or how much hot water to stir in, with a separate line for swallowing.
- **Plan a trip.** A finger followed minute by minute for every leaving hour in the forecast.
- **My treatment.** The blanket on the armchair, one knitted square a day.
- **On paper.** Tags for the fridge, doors and taps that never name the illness, a page for the care team with your questions on it, and a helper card that lives inside its own link.

Everything saves as you go. Changes and deletions can be undone, `/` finds any thing or page, and the arrow keys walk between rooms.

![The kitchen: frost on the cans, jars and frozen food, with two switches for the changes that would clear it](docs/gallery/03-kitchen-frost.png)

![Holding a soda can: the fingertip is at 61 degrees and below the line](docs/gallery/05-touch-a-can.png)

![When can I: an advent calendar of fourteen doors](docs/gallery/06-when-can-i.png)

## Run it

```
cd app
npm install
npm run build
npm run preview
```

Open http://localhost:5135 and choose "Come in and look around". Node 24 or newer. More in [RUN.md](RUN.md).

## How it works

**The house.** There are no image or model files. Each room is built from code, and its light is worked out ahead of time by a small path tracer in this repository (`npm run bake`) that follows light from the lamps, fire and windows through two bounces. The browser draws the result with three.js. If a browser has no WebGL, each room is a picture with a list, and everything still works.

**Fingertip.** A one-dimensional heat-flow model runs from finger bone through fat, dermis and epidermis, across a contact layer and any glove, into the object. Thin walls with liquid behind them (cans, bottles) are handled separately.

**Finger in cold air.** One heat store with wind, radiation, gloves and blood flow that narrows over time.

**Personal line.** 3,000 candidate histories, reweighted by each entry. The starting shape comes from the N08CB trial. Its width is our judgment.

**When can I.** For each wish the app looks for the first day, from day three on, when the estimated chance of a reaction is under 20% or within 8 points of that person's own usual, and stays there. The earliest and latest days are the 10th and 90th percentiles of the candidate histories. The two thresholds and the starting guess for swallowing are our judgment.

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

Nobody having chemotherapy has used this. The personal line was tested only on people we invented. The lab volunteers were healthy and 18 to 35, touching blocks at 2 °C or colder, so fridge and room temperatures are an extrapolation. Wood is predicted poorly, typically off by a factor of 2.9. Glove, sleeve and drink numbers are calculated, not measured. The dates on "When can I?" and on the tags inherit all of that, and the swallowing line behind the cold drink dates has never been evaluated, not even on simulated people. The app says so on its evidence page and next to the dates.

## Privacy

Everything stays in the browser. The only outside request is to Open-Meteo, and only if you add a town; the location is rounded to 0.1 degree, about 10 km.

## Tests

`npm test` runs 36 unit tests. `npm run e2e` runs 41 browser checks against the built app, including layout checks at seven screen sizes, plus one live weather check with `LIVE=1`.

## More

[Product](docs/PRODUCT.md), [who would pay](docs/BUSINESS.md), [the first minute](docs/FIRST_RUN.md), [the idea](IDEA.md).

## Sources and licenses

Code is MIT. Fonts: Young Serif and Figtree, SIL Open Font License. three.js and Preact, MIT.

- Geng and others 2006, Annals of Occupational Hygiene, [doi:10.1093/annhyg/mel030](https://doi.org/10.1093/annhyg/mel030). We use the published numbers from Table 4 and do not redistribute the paper.
- Wang and Hurr 2023, Mendeley Data, CC BY 4.0, [doi:10.17632/r757g64c6b.2](https://doi.org/10.17632/r757g64c6b.2)
- Sudhakaran and Kim 2024, Mendeley Data, CC BY 4.0, [doi:10.17632/ts7g5nsptk.2](https://doi.org/10.17632/ts7g5nsptk.2)
- Pachman and others 2015, Journal of Clinical Oncology, [doi:10.1200/JCO.2014.58.8533](https://doi.org/10.1200/JCO.2014.58.8533)
- Attal and others 2009, Pain, [doi:10.1016/j.pain.2009.03.024](https://doi.org/10.1016/j.pain.2009.03.024)
- Memorial Sloan Kettering patient sheet, [oxaliplatin](https://www.mskcc.org/cancer-care/patient-education/medications/adult/oxaliplatin)
- OncoLink, Penn Medicine: [oxaliplatin](https://www.oncolink.org/cancer-treatment/oncolink-rx/oxaliplatin-eloxatin-r) and [oxaliplatin neuropathy](https://oncolink.org/print/html/6275)
- Weather by [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Airport readings from the Iowa Environmental Mesonet.
