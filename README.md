# G1365: Horology Carillon

A 2D browser-based mechanical adventure puzzle game built with HTML5 Canvas, CSS3, and vanilla JavaScript.

## Overview

Explore the brass interior of an antique pocket watch (`Caliber G1365`). Strike tuned carillon bells to ring harmonic chords and unlock acoustic gates, while adapting to **conveyor direction reversals on every 3rd bell strike** and avoiding **slipping mainspring coils**.

## Features

- **Two Progressive Chambers**:
  - **Chamber I (Introductory)**: Single-screen two-node carillon (`C5 → G5`) with dormant mainspring coils.
  - **Chamber II (Advanced — unlocks upon completing Chamber I)**: Multi-node harmonic chord (`C5 → E5 → G5 → B5`), reversing conveyor bridges on every 3rd bell strike, and active slipping mainspring coil hazards with amber warning telegraphs.
- **Escapement-Pallet Carillon & Harmonic Chords**: Distinct Web Audio API synthesized bell tones, chord completion fanfare, dissonant strike feedback, and acoustic gate animations.
- **Every-3rd-Strike Conveyor Reversal**: Every 3rd bell activation immediately reverses adjacent conveyor platforms with visual and audio cues.
- **Complete Game States**: Main Menu, Level Selection (with locked/unlocked progression), Gameplay HUD, Pause Screen, Level Completed, Game Over, and Instant Restart.

## Controls

### Desktop
- **Move**: `WASD` or `Arrow Keys`
- **Strike Bell**: `Space` (when near a bell) or `Mouse Click` on a nearby bell
- **Restart Level**: `R`
- **Pause / Resume**: `ESC`
- **Mute / Unmute Audio**: `M`

### Mobile & Touch Devices
- **Move**: On-screen directional pad (D-pad)
- **Strike Bell**: On-screen `STRIKE` button or tap directly on a nearby bell
- **Orientation**: Supports both portrait and landscape modes across Android Chrome and iPhone Safari

## Running the Game

No backend or build step is required:

1. Open `index.html` directly in any modern desktop browser, **or**
2. Serve the folder with any static HTTP server (e.g., `npx serve .` or `python -m http.server 8080`) and open `http://localhost:8080`.

## Core Mechanics

- **Bell Striking**: Approach a tuned bell and press `Space`, click it, or tap it to play its pitch.
- **Harmonic Chords**: Match the required note sequence shown in the HUD to unlock the acoustic gate.
- **Conveyor Reversal**: Every 3rd valid bell strike reverses the direction of all conveyors immediately.

## Chamber Guide

- **Chamber I — Two-Node Carillon**: Introductory puzzle with `C5 -> G5` chord and dormant coils.
- **Chamber II — Mainspring Escapement**: Advanced puzzle with `C5 -> E5 -> G5 -> B5` chord, reversing conveyors, and active slipping coils.

## Audio Synthesis

All sound effects are synthesized procedurally via the Web Audio API (`SoundEngine` in `script.js`) with no external audio files required.

## Mobile Audio Unlock

On iPhone Safari and Android Chrome, audio unlocks automatically on the first tap, click, or keypress using a silent buffer and `AudioContext.resume()`.

## Progression & Persistence

Chamber unlock progress is saved in `localStorage` under `g1365_horology_unlocked_level`. Chamber II unlocks only after completing Chamber I.

## Browser Compatibility

- **Desktop**: Chrome, Microsoft Edge, Firefox
- **Mobile**: Android Chrome, iPhone Safari (portrait and landscape)

## Accessibility

Includes keyboard `:focus-visible` outlines, explicit button types, ARIA labels on overlays/landmarks, `aria-pressed` mute state, and `prefers-reduced-motion` support.

## Project Structure

- `index.html` — App shell, HUD, overlays, and touch controls
- `style.css` — Pocketwatch theme, responsive breakpoints, and animations
- `script.js` — Audio engine, game loop, collision physics, and Canvas renderer

## Troubleshooting

- **No sound on mobile**: Tap anywhere on the screen or toggle the mute button (`M`).
- **Touch controls missing on desktop**: On-screen controls appear automatically on touch devices and small viewports.

## License

Created for the G1365: Horology Carillon project.
