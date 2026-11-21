# Physiowell — Stage 6

This stage separates the exercise catalogue and its illustration-rendering helpers from the main application. The existing interface and workflows are preserved.

## Project structure

```text
physiowell-stage6/
├── index.html
├── original-backup.html
├── css/
│   └── styles.css
└── js/
    ├── storage.js
    ├── utils.js
    ├── charts.js
    ├── exercises.js
    └── app.js
```

## Run locally

1. Open this folder in Visual Studio Code.
2. Open `index.html` with Live Server.
3. Sign in with the demo clinic.
4. Check patient home plans, exercise illustrations, suggested plans, and the exercise library.
5. Also test the dashboard, patient records, SOAP notes, charts, and appointments.

## What changed in Stage 6

- Moved the exercise catalogue (`LIB`), exercise illustration data (`EXV`), and suggested plan templates (`PLANS`) into `js/exercises.js`.
- Moved exercise SVG helper functions (`arrowSVG`, `poseSVG`, `fig1`, and `exFig`) into the same module.
- Exposed the module through `window.PWExercises` and loaded it before `app.js`.
- Kept patient-specific plan rendering and application workflows in `app.js`.
- Preserved the existing CSS, sample data, and original backup.

## Important

The application still uses browser storage and demo authentication. Do not enter real patient information.
