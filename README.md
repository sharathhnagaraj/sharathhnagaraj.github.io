# sharathhnagaraj.github.io

Portfolio of **Sharath H Nagaraj**: process excellence, data and AI.

Live at **https://sharathhnagaraj.github.io/**

## How it works

- **The idea, "Mess to Machine":** the page opens on a swarm of messy particles. The six steps of how I work sit in one panel: tap a step (or let it play once) and the particles become the data for that step: a spaghetti diagram, a waffle chart of the real 32.7% straight-through rate, a fishbone, three option lanes, a decision tree and a clean pipeline.
- **Keywords first, detail on demand** ([`brief.css`](brief.css)): every section shows short keywords and labelled numbers. Tap any card for the full story, tap a number for its detail, or press `D` (**Full detail**) to open everything. Every tool and skill chip asks Shary for the evidence.
- **3D scene:** Three.js particles that morph between shapes, with GSAP scroll animation ([`script.js`](script.js), styles in [`style.css`](style.css) and [`lab.css`](lab.css)).
- **Content:** everything on the page renders from [`content.json`](content.json). Every number is labelled achieved, scale, projected or target. My AI system, Shary, proposes weekly updates to that file and I approve them before they go live.
- **Heads-up display + Shary** ([`helm.js`](helm.js), [`helm.css`](helm.css)): the page boots like a helmet display and locks onto each section as you scroll. Shary, my AI system, waits in the corner until you ask. Ask it anything about my work (press `/`). It answers only from `content.json` and `fit.json`, says so when something isn't in my record, and never guesses. Voice is off until you turn it on, and uses your browser's own speech. What you type never leaves your browser.
- **X-ray mode** ([`xray.js`](xray.js), press `X`): shows how each block is built, where its text comes from and which analytics event it fires.
- **Agents** ([`agents.js`](agents.js), [`kingdom.json`](kingdom.json)): a public snapshot of the agents that run my work. Names, titles and one-line roles only.
- **Your visit as a process** ([`visit-map.js`](visit-map.js)): your own visit, drawn as a process map with cycle time and rework loops. It stays in your browser.
- **Fit check** ([`fit-check.js`](fit-check.js), [`fit.json`](fit.json)): visitors who arrive from a link in my CV can paste a job description and see which asks I have evidence for, and which I don't. It runs entirely in the browser.
- **CV:** [`cv.html`](cv.html) prints a one-page CV from the same content, so the site and the CV never disagree.
- **Analytics:** [`analytics.js`](analytics.js) sends privacy-friendly usage events to PostHog (which sections people read, which CV link they came from). It respects Do Not Track, masks form inputs in recordings, and never sells data.

No build step: plain HTML, CSS and JavaScript. To run it locally:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
