# sharathhnagaraj.github.io

Portfolio of **Sharath H Nagaraj**: process excellence, data and AI.

Live at **https://sharathhnagaraj.github.io/**

## How it works

- **The idea, "Mess to Machine":** the page opens on a swarm of messy particles. The six steps of how I work sit in one panel: tap a step (or let it play once) and the particles become the data for that step: a spaghetti diagram, a waffle chart of the real 32.7% straight-through rate, a fishbone, three option lanes, a decision tree and a clean pipeline.
- **Keywords first, detail on demand** ([`brief.css`](brief.css)): every section shows short keywords and labelled numbers. Tap any card for the full story, tap a number for its detail, or press `D` (**Full detail**) to open everything. Every tool and skill chip asks Shary for the evidence.
- **3D scene:** Three.js particles that morph between shapes, with GSAP scroll animation ([`script.js`](script.js), styles in [`style.css`](style.css) and [`lab.css`](lab.css)).
- **Content:** everything on the page renders from [`content.json`](content.json). Every number is labelled achieved, scale, projected or target. My AI system, Shary, proposes weekly updates to that file and I approve them before they go live.
- **Heads-up display + Shary** ([`helm.js`](helm.js), [`helm.css`](helm.css)): the page boots like a helmet display. Shary, my AI system, waits in the corner until you ask. Ask it anything about my work (press `/`). It answers only from `content.json` and `fit.json`, says so when something isn't in my record, and never guesses. Voice is off until you turn it on, and uses your browser's own speech. What you type never leaves your browser.
- **Inside the helmet** ([`visor.js`](visor.js), [`visor.css`](visor.css), [`core.js`](core.js)): an original visor view. The faceplate closes, Shary's core (a sphere of linked nodes: each node a part of the system, each spark work in flight) assembles in a grid room, then docks into the corner. Readouts curve around the visor edge: a section ladder on the left, telemetry on the right, a heading tape at the bottom. The mouse is your eyes: the display sways as you look around, and Shary reads whatever you rest on. The pointer is your system's own (a drawn one stalls when the page is busy), each panel keeps one frame, and Shary's bubbles and activity lines only appear where they won't cover what you're reading. Say `Shary, show yourself` to see the core full screen.
- **The room behind it:** a deep blue-black space with a grid floor drifting toward you, radar rings with a slow sweep behind the 3D scene, and a dot matrix that moves with the scroll; the light takes each section's colour as you arrive. Cards read as display panels (corner brackets, hairline, a scan line on hover; opened cards turn amber with a fine grid), and sections are numbered and divided by a hairline with a centre mark.
- **Shary at work:** Shary shows what it's doing in a short live feed by the orb (indexing, scanning each section, answering, moving), marks the key thing in each section as you arrive, reads out what you're looking at when your gaze rests on a number or card, and shows how it found each answer (sources and time). Tap its offer, or say *Shary, tour*, and it drives the page for a minute: opens a number's detail, steps through the method, opens the strongest cards, flips X-ray on and off, and ends at Contact. Any key, click or scroll hands control back; *Shary, continue* picks it up.
- **Talk to it (on hold, hidden for visitors; add `?voice=1` to test):** tap the mic (or press `V`) and say *Shary, …*: a question, or a command such as *go to projects*, *scroll down*, *open everything*, *next step*, *stop listening*. Your browser's speech service turns speech into text; the page keeps none of it, analytics get only the intent name, and the mic turns itself off after 90 quiet seconds.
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
