# 2D- Graphics Game, Neon Runner

A multimedia graphics application — a side-scrolling endless runner built strictly with **HTML5 Canvas, CSS, and vanilla JavaScript**. No libraries, no frameworks.

## How to Play

- **SPACE** — jump over oncoming cars
- **R** — restart after game over
- Mobile: tap the screen to jump

The runner stays fixed on screen while cars move toward it, creating the illusion of forward motion. Speed increases over time.

## Graphics Pipeline

This application demonstrates all three stages of the graphics pipeline. Each stage is commented in `script.js` where it occurs.

| Stage             | Role in this app                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------- |
| **Application**   | Game logic — physics, collision detection, spawning, scoring (`update()`)                            |
| **Geometry**      | Object transforms — `ctx.translate()` and `ctx.rotate()` position every object and animate each limb |
| **Rasterization** | Pixel output — `ctx.fill()`, `ctx.stroke()`, `ctx.arc()` render geometry to the canvas each frame    |

## Objects

The application contains two distinct rendered objects:

1. **Player** — a human silhouette with independently animated arms and legs (upper + lower segments, pivot-based swing)
2. **Car** — a neon obstacle with body, windshield, headlights, and wheels; moves right-to-left to simulate the player running forward

Background buildings are an additional visual layer rendered with the same pipeline stages.

## Files

```
index.html   markup and UI overlays
style.css    layout, HUD, panel styles
script.js    all game logic and canvas rendering
```

## Run

Open `index.html` or
Github pages `https://obonyo1.github.io/2d-graphics/`
directly in a browser — no build step or server needed.
