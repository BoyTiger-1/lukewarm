# Run

Needs Node 24 or newer.

```
cd ~/Documents/Hackathons/codethecure/app
npm install
npm run build
npm run preview
```

Open http://localhost:5135

`npm run dev` gives live reload on the same port. Stop one before starting the other.

## Tests

```
npm test
```

Browser checks need the preview running in another terminal and a Chromium:

```
npx playwright install chromium
npm run e2e
```

Or point at one you have: `CHROME=/path/to/chrome npm run e2e`. Add `LIVE=1` to also call Open-Meteo.

To test it the way GitHub Pages serves it, from a sub-folder:

```
npm run build
node scripts/serve.mjs 5136
URL=http://127.0.0.1:5136/lukewarm/ npm run e2e
```

## The house

After changing `src/world/rooms.ts` or `src/world/geo.ts`, run `npm run bake` (under a minute), or the light will not fit the shapes; a unit test catches this. `node scripts/posters.mjs` remakes the still pictures and `node scripts/shots.mjs` the ones in `docs/gallery`.

## Models

`npm run evaluate` refits the models and rewrites `src/data/evidence.json` (about 80 seconds).

## Research data

The two Mendeley datasets are not in the repo. `python research/fetch_mendeley.py` explains where they come from; the extracted numbers the models need are in `research/data/`.

## Put it online

`npm run build` makes a static site in `app/dist`. It uses relative paths and hash links, so GitHub Pages, Netlify or any file host works with no settings.
