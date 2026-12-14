# sharathhnagaraj.github.io

Portfolio of **Sharath H Nagaraj**: process excellence, data and AI.

Live at **https://sharathhnagaraj.github.io/**

## How it works

- **3D scene:** Three.js particles that morph into a new shape for each section (globe, helix, bars, wave, knot, lattice, galaxy, torus), with GSAP scroll animation.
- **Content:** everything on the page renders from [`content.json`](content.json). My AI system, Shary, proposes weekly updates to that file and I approve them before they go live.
- **CV:** [`cv.html`](cv.html) prints a one-page CV from the same content, so the site and the CV never disagree.
- **Analytics:** [`analytics.js`](analytics.js) sends privacy-friendly usage events to PostHog (which sections people read, which CV link they came from). It respects Do Not Track, masks form inputs in recordings, and never sells data.

No build step: plain HTML, CSS and JavaScript. To run it locally:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
