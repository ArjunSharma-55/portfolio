# Arjun Sharma — Portfolio

A premium, interactive developer portfolio built with plain HTML5, CSS3 and vanilla JavaScript. No frameworks, no npm, no backend — just open `index.html`.

## Structure

```
portfolio/
├── index.html
├── css/style.css
├── js/script.js
├── assets/
│   ├── images/og.svg
│   ├── icons/favicon.svg
│   └── resume.pdf
└── README.md
```

## Run locally

Double-click `index.html`, or serve the folder with any static server (for example `python3 -m http.server`).

## Deploy to GitHub Pages

1. Create a new repository on GitHub (for example `portfolio`, or `ArjunSharma-55.github.io` for a root URL).
2. Upload all files from this folder to the repository root (keep `index.html` at the top level).
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then **Save**.
5. After a minute your site is live at `https://<username>.github.io/<repo>/`.

Optional: update `og:image` in `index.html` to the full deployed URL so social previews work everywhere.

## Content notes

- All content comes from the resume and the profile/project links supplied by the owner.
- Backend skills are not listed because the resume does not mention any.
- UI/UX Vault Pro is listed from the resume; no demo or repository link was supplied, so none is shown.
- There is no contact form because there is no backend; the contact button opens the visitor's email app.
- Features: loader, custom cursor (desktop), magnetic buttons, tilt cards, project dialogs, scroll reveals, interactive canvas background, mobile menu, keyboard focus styles, and `prefers-reduced-motion` support.

## Digital Universe (3D world)

An optional explorable world of five floating islands (Profile, Projects, Skills, Achievements, Contact), opened from the "Explore my world" section.

- Files: `css/world.css` (every rule scoped to `.w3d` / `.w3d-launch`) and `js/world.js`. `js/script.js` only gained one line that shares your data with the world.
- Three.js r128 is loaded from the cdnjs CDN **only when a visitor enters the world**, so the normal portfolio stays light. The world needs internet access and WebGL; without them a fallback message links back to the normal sections.
- Controls: WASD/arrows, drag to look, wheel to zoom, Space to jump, F to fly, E or click to interact, 1-5 to teleport, R to reset the camera. Touch devices get a joystick, jump and fly buttons.
- Settings: Low/Medium/High graphics (Low is the default on phones and reduced-motion), time of day (auto/day/night), fly mode, reset exploration.
- Ambient sound is optional: add a file at `assets/audio/ambient.mp3` and the sound toggle becomes available. Without it the toggle stays disabled and says why.
- Project Island shows the five projects that have both a live demo and a repository. UI/UX Vault Pro (resume only, no links) stays in the regular Projects section.
- Coding Profiles on Achievement Island link to your real GitHub and LeetCode profiles. No statistics are embedded because none were supplied or verified.
- The world overlay sits below your existing custom cursor, which is untouched.
- Local testing: serve the folder with `python3 -m http.server` (opening `index.html` directly also works).
