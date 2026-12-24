# Devpost fields

**Project name:** Lukewarm

**Tagline:** After oxaliplatin chemo, cold things can sting. Walk through your home, see what would hurt today, and put a few changes in place.

**Category:** Patient Experience & Support

**Also enter for:** Best UI Design, Best Project Video

**Links:** GitHub repo: https://github.com/BoyTiger-1/lukewarm · Live demo: https://boytiger-1.github.io/lukewarm/ · Video: to be added

## Abstract (under 300 words)

Oxaliplatin is a common chemotherapy for colorectal cancer. For days after each infusion, touching or swallowing something cold can cause pins and needles, burning or cramps. In a trial of 346 people, 71% had sensitivity to touching cold in the first cycle, worst around day three. In winter that covers most of a house.

Lukewarm is a house you walk through, room by room. Frost sits on the things that would sting today. It starts from one fact: what bites is how fast an object takes heat from a fingertip, not its temperature. The app calculates fingertip temperature for each thing, estimates the personal line where reactions begin, and searches for the fewest changes that lift everything back above it. Put one in place and the frost melts. A quick check-in moves the line. It says when a cold drink will probably be fine again, plans trips against the forecast, and prints tags for the house and a page for the care team.

We tested the heat model on published lab data for materials it was not fitted to. 33 of 39 predicted cooling times fell inside the middle half of real volunteers; a regression with the same inputs managed 15. In simulated people, 15 log entries caught 92% of reactions with 26% needless warnings, against 46% for a fixed temperature limit.

No patient or clinician has tested it. The personal line has only been checked on simulated people, and the lab volunteers were young and healthy. The app says so and does not diagnose.

It runs in a browser, works offline after the first visit, needs no account and keeps health data on the device. The next step is a small study with an infusion clinic.

## Inspiration

The oxaliplatin sheets patients get say to avoid cold and wear gloves. Good advice, and in January it covers nearly everything you own. We wanted to know which things actually matter.

## What it does

You open the front door and walk in. There are five places: outside, the hall, the living room, the kitchen and the bathroom. Each thing you touch in a winter day is there, with the temperature your fingertip would fall to. The ones below your line are frosted over.

- **Touch it here first.** Hold the soda can on screen and watch a fingertip cool in real time. Then try it with a glove or a sleeve.
- **Get the house ready.** A short list, such as gloves by the front door and lukewarm water before your hands go in. Put one in place and its frost melts in the room. If one doesn't suit you, rule it out and it looks again.
- **Check in.** The line only gets personal if logging is quick enough to do on a bad day. Tap once for fine, twice for prickled, three times for hurt, and save the day together.
- **When can I?** The patient sheet we read from [Memorial Sloan Kettering](https://www.mskcc.org/cancer-care/patient-education/medications/adult/oxaliplatin) says to avoid cold food and drinks but gives no number of days. This page is a calendar of small doors that open on the days a cold drink or ice cream is probably fine, with an earliest and latest date. A care team's own number of days always wins.
- **Plan a trip.** Follow your fingers minute by minute through scraping the windshield, driving and shopping, for each leaving hour in the forecast.
- **Warm a drink, look back, and hand it on.** Drink warming times; a knitted blanket that shows the whole treatment; printed tags for the fridge and doors that never name the illness; a page for the care team; a card for whoever is helping.

Trouble breathing is a different matter from a sore hand, so "Throat tight?" is on every room's screen and starts with calling for help.

## How we built it

The fingertip model solves heat flow through skin, any glove and the object. We fitted it to published cooling times. The personal line is a Bayesian estimate over 3,000 possible histories, starting from trial results. Picking the changes is a set-cover problem solved exactly in the browser.

The house has no model or image files behind it. Every room is built from code, and a small path tracer we wrote works out how lamplight, firelight and dusk bounce around it. The result is saved as about 750 KB of light, and three.js draws it. One rule holds everywhere: the world is warm, and blue only ever means cold that would hurt.

## Challenges

No public dataset records day-by-day cold limits during chemo. We had to test that part on simulated people and say so. Our first version of the learner was also overconfident: its 80% range held the true value only 62 to 73% of the time. We widened it and checked again on new simulated people, and it came out at 78 to 82%.

The house itself was the other hard part. Our first version was a set of charts that all looked alike. Turning the data into rooms meant deciding what each thing looks like when it would hurt, and when a glove has fixed it.

## What we're proud of

The heat model does well on materials it had never seen. The frost in every room comes from that model, so putting gloves on the hook changes what you see. And the evidence page has a section called "Not tested at all".

## What we learned

Wood is hard. Our predictions for it are typically off by a factor of 2.9, and the published wood readings disagree with each other too.

## What's next

A small study with an infusion clinic: do people who use it have fewer reactions, and is the line right? After that, measured glove values in place of calculated ones.

## Built with

typescript, preact, three.js, webgl, glsl, vite, node.js, python, open-meteo, playwright

---

## Gallery images, in order (not part of the story)

1. docs/gallery/01-porch.png
2. docs/gallery/02-living-room.png
3. docs/gallery/03-kitchen-frost.png
4. docs/gallery/04-kitchen-gloves-on.png
5. docs/gallery/05-touch-a-can.png
6. docs/gallery/06-when-can-i.png
7. docs/gallery/07-plan-a-trip.png
8. docs/gallery/08-get-ready.png
9. docs/gallery/09-treatment-blanket.png
10. docs/gallery/10-how-we-know.png
11. docs/gallery/11-phone-kitchen.png
