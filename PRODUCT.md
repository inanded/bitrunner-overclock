# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary Users:** UK Year 7 Computing students (ages 11–12) playing individually on school Windows PCs, Chromebooks, or tablets during a 50-minute lesson.
- **Secondary User:** The Computing teacher projecting levels for classroom demos (`Shift + T` Teacher Controls) and reviewing end-of-lesson Mission Dossiers.

## Product Purpose

Teach and reinforce Year 7 binary concepts through an engaging, non-cheesy 50-minute multi-genre 3D and arcade browser game so students build genuine confidence converting between 4-bit, 8-bit, and larger (10–16-bit) binary and denary numbers while consolidating analogue vs. digital, bits/bytes, place values, and binary data representation (images, RGB colours, ASCII text, and sound).

## Positioning

Unlike flashcard drills or "chocolate-covered broccoli" quizzes, binary *is* the interactive controller across every level — flipping 3D switches fires thrusters, drives crystal drop combos, aims turret patch beams, illuminates RGB orbs, paints bitmap holograms, and plays a live 4-bit synth DAW — set inside a real-time 3D explorable archipelago with zero accounts, zero ads, and full offline single-file portability.

## Operating Context

- Distributed either via live GitHub Pages (`https://inanded.github.io/bitrunner-overclock/`) or as a single 100% offline self-contained HTML file (`BitRunner_Overclock.html`) opened via double-click.
- Classroom constraints: mixed-ability Year 7 students needing both scaffolded Standard HUD (`128..1` helpers + Field Guide) and voluntary Pro Mode (`2×` multiplier, hints off), optional headphones/silent classrooms (1-click Mute + separate Music toggle), and local-only `localStorage` auto-save.

## Capabilities and Constraints

- **Strictly school-appropriate:** Non-violent futuristic cyber-engineering theme (zero weapons/combat), zero gambling/loot boxes (transparent Byte Credit unlocks), school-safe preset Callsign builder (prevents inappropriate free-text usernames), GDPR-safe zero external tracking/logins.
- **Zero external runtime dependencies:** Three.js, 12 Blender 3.6 `.glb` models, 20 Blender WebP UI sprites, and 15 ElevenLabs MP3 audio clips are bundled offline inside a single HTML file (`build.mjs`).
- **Accessibility:** Reduced Motion toggle, colourblind-safe iconography + labels paired with colours, full keyboard (`1–8`, `WASD`, `Space`, `Enter`) + mouse + touch support.

## Brand Commitments

- **Name:** BITRUNNER // OVERCLOCK 3D
- **Tone:** Respectful, energetic junior cyber-engineer adventure — never childish or patronizing.
- **Existing Assets:** 12 Blender 3.6 `.glb` 3D models (`assets/glb/`), 20 studio WebP UI renders (`assets/rendered/`), and 15 ElevenLabs British Educator (*Alice*) voice callouts & sci-fi SFX (`assets/audio/`).

## Evidence on Hand

- Live GitHub Pages deployment: `https://inanded.github.io/bitrunner-overclock/`
- Standalone build: `BitRunner_Overclock.html` (`index.html`), source under `src/` (`styles.css`, `index.template.html`, `js/`).

## Product Principles

1. **Binary Is the Controller:** Every mechanic directly manipulates bits, waves, pixels, RGB bytes, ASCII codes, or larger binary buses.
2. **Scaffolded Flow Before Speed:** Untimed 8-bit mastery precedes timed fluency; mistakes deliver calm, visual diagnostic feedback rather than harsh failure.
3. **Voluntary Mastery Depth:** Developing learners stay supported in Standard HUD while confident learners opt into Pro Mode, S+ medals, 16-bit Gigacore, and Endless Overclock.
4. **Classroom-Proof Simplicity:** Instant load, zero login friction, zero external network calls, 1-click mute, and instant teacher controls (`Shift + T`).

## Accessibility & Inclusion

- High-contrast text and interactive states; never rely on colour alone to convey switch state, signal type, or validity.
- Reduced Motion mode disables camera bobbing, screen shake, and rapid particle effects.
- Clean touch targets and keyboard navigation across both 1366×768 school laptops and tablets.
