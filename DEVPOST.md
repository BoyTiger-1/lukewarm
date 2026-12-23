# Devpost fields

**Project name:** Lukewarm

**Tagline (under 200 characters):** Chemo can make cold things hurt. Lukewarm works out which ones will bite today, and the fewest changes that fix it.

**Category:** Patient Experience & Support

**Also enter for:** Best UI Design, Best Project Video

**Built with:** typescript, preact, vite, webgl, glsl, node.js, python, open-meteo, playwright

**Links:** GitHub repo: https://github.com/BoyTiger-1/lukewarm · Live demo: https://boytiger-1.github.io/lukewarm/ · Video: to be added

## Abstract (under 300 words)

Oxaliplatin is a common chemotherapy for colorectal cancer. For days after each infusion, touching or swallowing something cold can cause pins and needles, burning or cramps. In a trial of 346 people, 71% had sensitivity to touching cold in the first cycle, worst around day three. In winter that covers the fridge, the front door, the car and the tap.

Lukewarm starts from one fact: what bites is how fast an object takes heat from a fingertip, not its temperature. A steel shelf and a carton in the same fridge feel completely different. The app calculates fingertip temperature for each thing a person touches, estimates the personal line where reactions begin, and searches for the fewest changes that lift everything back above it. A ten-second check-in moves the line. It says when a cold drink will probably be fine again, never sooner than the care team's own rule. It also plans trips against the forecast and prints tags for the fridge and doors, a page for the care team and a helper card.

We tested the heat model on published lab data for materials it was not fitted to. 33 of 39 predicted cooling times fell inside the middle half of real volunteers; a regression with the same inputs managed 15. In simulated people, 15 log entries caught 92% of reactions with 26% needless warnings, against 46% for a fixed temperature limit.

No patient or clinician has tested it. The personal line has only been checked on simulated people, and the lab volunteers were young and healthy. The app says so and does not diagnose.

It runs in a browser, works offline after the first visit, needs no account and keeps health data on the device. The next step is a small study with an infusion clinic.

## Inspiration

The oxaliplatin sheets patients get say to avoid cold and wear gloves. Good advice, and in January it covers nearly everything you own. We wanted to know which things actually matter.

## What it does

You answer five questions. Lukewarm shows where your cold line sits today and which of your everyday touches fall below it. Then it gives you a short list, such as insulated gloves by the front door, knit gloves by the fridge and lukewarm water before your hands go in. If one doesn't suit you, rule it out and it looks again.

Three parts are there because of what a bad week is like:

- **Check in.** The line only gets personal if logging is quick enough to do on a bad day. One screen shows the things you touch; tap once for fine, twice for prickled, three times for hurt, and save the whole day together.
- **When can I?** The patient sheet we read from [Memorial Sloan Kettering](https://www.mskcc.org/cancer-care/patient-education/medications/adult/oxaliplatin) says to avoid cold food and drinks but gives no number of days. This page gives a likely day, and an earliest and latest one, for a cold drink, ice cream, holding a can or going out without gloves. A care team's own number of days always wins. The days download as a calendar file.
- **Tags for the house.** A reminder on a phone is no use when your hand is already on the fridge. The tags print on one page and hang where the hand goes first, each with the day it can come down. They also tell visitors what to do without naming the illness.

The rest covers going out (minute by minute, for each leaving hour), warming a drink, a blanket that shows the whole treatment, a printable page for the care team, and a card for whoever is helping.

## How we built it

The fingertip model solves heat flow through skin, any glove and the object. We fitted it to published cooling times. The personal line is a Bayesian estimate over 3,000 possible histories, starting from trial results. Picking the changes is a set-cover problem solved exactly in the browser. The cloth is a WebGL shader in which every stitch is colored by a number from the model.

## Challenges

No public dataset records day-by-day cold limits during chemo. We had to test that part on simulated people and say so. Our first version of the learner was also overconfident: its 80% range held the true value only 62 to 73% of the time. We widened it and checked again on new simulated people, and it came out at 78 to 82%.

## What we're proud of

The heat model does well on materials it had never seen. Every page in the app is drawn with the same knit, and the color of each stitch comes from a number. And the evidence page has a section called "Not tested at all".

## What we learned

Wood is hard. Our predictions for it are typically off by a factor of 2.9, and the published wood readings disagree with each other too.

## What's next

A small study with an infusion clinic: do people who use it have fewer reactions, and is the line right? After that, measured glove values in place of calculated ones.

## Suggested gallery images

docs/screens/land0-1440.png, today-1440.png, today-after.png, when-1440.png, checkin-tapped.png, tags-1440.png, out-1440.png, evidence-1440.png, land0-390.png
