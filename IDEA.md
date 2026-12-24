# Idea

## The problem

Oxaliplatin is a common chemotherapy for colorectal cancer. For days after each infusion, cold things sting, tingle or cramp the hands and throat. In the N08CB trial (346 people), 71% had sensitivity to touching cold and 71% had discomfort swallowing cold liquids in the first cycle, and it was worst around day three (Pachman 2015).

The usual advice is "avoid cold" and "wear gloves". That is correct and hard to live by in January. It does not say which things matter, on which day, or when it is safe to stop.

## The idea

What bites is not the temperature of an object. It is how fast the object takes heat out of a fingertip. A steel shelf and a juice carton in the same fridge are both at 4 °C, yet after ten seconds one has pulled the skin to about 13 °C and the other to about 26 °C.

So Lukewarm calculates fingertip temperature for each thing in someone's day, learns the temperature at which that person reacts (their line, which rises and falls through each cycle), and searches for the fewest changes that lift everything back above it.

## What we considered

| Idea | Why it was not chosen |
|---|---|
| Contact physics plus a personal cold line | Chosen |
| Low-immunity days against local flu, RSV and COVID waves | Useful, but public data is weekly and regional, so advice would be the same as "be careful this week" |
| Rebooking radiotherapy around snow days | Clinics would have to adopt it before one patient could benefit, and we had no scheduling data to test on |
| Winter fatigue pacing with daylight and steps | Many trackers exist, and it is hard to show it does anything |
| Taste-change recipe finder | Closer to a recipe collection than a tool, and hard to test |
| Shared ride board for infusion days | A trust and safety problem more than a software one |

## Is it new?

We searched app listings, the web and the literature in December 2026. We found symptom diaries, general chemo trackers, a Raynaud's tracker and printed advice sheets. We did not find a tool that calculates contact temperature for household objects, or that estimates a personal reaction threshold across chemo cycles. A search can miss things, so treat this as "none found".

## Who it helps

First, people on oxaliplatin and those who live with them. The same engine could serve people with Raynaud's or cold allodynia from other causes, though the timing curve would have to change and we have not done that.

## Why it fits the judging

- Pain point: common, winter-specific, and easy for anyone to feel by touching a fridge shelf.
- Execution: a physical model tested on materials it had not seen, a learner, an exact optimizer and a full app, drawn as a house you walk through, that works offline.
- Feasibility: no account, no server, no running cost, no device. It is a static site.
- Category: Patient Experience and Support, winter challenges.
