# INKSTORM: The Rhythm of Wind

An interactive vintage scientific manuscript 2D browser game built with HTML5, CSS3, Vanilla JavaScript (ES6+), HTML5 Canvas, Web Audio API, and LocalStorage.

## Overview

In **INKSTORM: The Rhythm of Wind**, you operate a parchment aerometric observatory filled with ink-stroke cup anemometer towers connected to a central barometer pressure vessel. Rotate each tower's intake vane to balance wind-speed readings within target bands, synchronize your adjustments with the rhythmic beat pulse for bonus points and pressure relief, keep the central pressure below the critical **75 kPa** redline, and defend against roving ink spills in the High-Pressure Finale.

## Project Structure

```text
INKSTORM/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── game.js
│   ├── levels.js
│   ├── player.js
│   ├── anemometer.js
│   ├── gauge.js
│   ├── obstacles.js
│   ├── particles.js
│   ├── audio.js
│   ├── controls.js
│   ├── ui.js
│   └── storage.js
└── assets/
    ├── images/
    │   └── crest.svg
    └── sounds/
        └── README.txt
```

## How to Run Locally

No backend, build step, or paid APIs are required.

### Option 1: Open Directly in Browser
1. Navigate to the project folder.
2. Double-click `index.html` (or open it in Chrome, Edge, or Firefox).

### Option 2: Run via a Local Static Server (Recommended)
From the project root directory:
- Using Python:
  ```bash
  python -m http.server 8080
  ```
  Then open `http://localhost:8080` in your browser.
- Or using Node.js:
  ```bash
  npx serve .
  ```

## Controls

### Keyboard
- `1`, `2`, `3`, `4` — Select Wind Tower I–IV
- `A` / `←` — Decrease selected rotor angle (lowers wind speed)
- `D` / `→` — Increase selected rotor angle (raises wind speed)
- `Space` — Apply Rhythm Tune on the beat (`PERFECT` / `GOOD` / `MISS`)
- `P` / `Esc` — Pause or resume
- `R` — Restart current level
- `M` — Toggle sound ON/OFF

### Mouse
- Click any tower on the parchment canvas (or tower chip in the HUD) to select it
- Use the on-screen **−Angle**, **Beat Tune**, and **+Angle** buttons
- Click approaching **Ink Spills** in Level 2 to blot and disperse them
- Click Pause, Restart, and Sound controls in the HUD

## Levels
1. **Chamber I: Controlled Tutorial Room** — 3 towers, calm 78 BPM rhythm, guided 4-step interactive tutorial, 3.0s stability hold.
2. **Chamber II: High-Pressure Finale** — 4 towers, shifting wind gusts, 104 BPM tempo, higher pressure sensitivity, moving ink-spill hazards, 4.0s stability hold.

## Development History

See [PHASES.md](PHASES.md) for the complete 20-phase and 30-commit development breakdown.
