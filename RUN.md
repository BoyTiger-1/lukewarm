# Run

Needs Node 24 or newer.

```
cd ~/Documents/Hackathons/codethecure/app
npm install
npm run build
npm run preview
```

Open http://localhost:5109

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

`npm run evaluate` refits the models and rewrites `src/data/evidence.json` (about 80 seconds).

## Research data

The two Mendeley datasets are not in the repo. `python research/fetch_mendeley.py` explains where they come from; the extracted numbers the models need are in `research/data/`.

## Put it online

`npm run build` makes a static site in `app/dist`. It uses relative paths and hash links, so GitHub Pages, Netlify or any file host works with no settings.
