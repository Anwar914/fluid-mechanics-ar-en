# ميكانيك الموائع · Fluid Mechanics (Arabic / English)

A bilingual fluid-mechanics course: Arabic first, then simple English. It has 11 chapters and 39 lessons, and each lesson has an interactive 3D model that runs on the numbers of its worked example.

**Open the course:** https://anwar-algassab.github.io/fluid-mechanics-ar-en/ (GitHub Pages)

## What each lesson has

- Goals, prerequisites and vocabulary
- The key equations, with diagrams
- A worked example
- Practice questions whose answers stay hidden until you try
- An understanding check

There is also a quiz at the end of each chapter and a timed mock exam at the end of the course.

**3D models (three.js):** 40 machines and rigs, from a tyre gauge to a Laval nozzle, a centrifugal pump and a fluidized bed. A small solver computes every number on screen. You can cut each model open, take it apart, or press **Break it** to see what fails. Assumptions are listed under each model.

**Themes:** light mode and a dark mode. The dark mode is steel-blue "water" with Apple-inspired liquid-glass controls; it is not official Apple styling. Glass follows the recipe in [apple-liquid-glass-ui-skill](https://github.com/ye666636/apple-liquid-glass-ui-skill), with solid fallbacks for reduced transparency and high contrast.

## Source

The lessons follow *M. Taki Al-Kamil, Fluid Mechanics: Arabic–English Bilingual Text, 3rd ed. (2021)* and cite its pages. This course is a study aid; it does not replace the book, and the book itself is not included here.

## Build

```sh
python build.py          # src/lesson-*.html + sims/*/*.html → index.html (one self-contained file)
```

- `src/`: lesson pages and `lessons.json`.
- `sims/<name>/<name>.html`: one 3D model each. They open on their own in a browser; add `?theme=dark` for the dark theme.
- `restyle.py`: the visual layer (light theme, water + glass dark theme).
- `figures/`: isometric figures.
- `teardown-out/`: model posters and the pump page that the build embeds.

`index.html` is the built site. It works offline, apart from three.js and fonts, which it loads from a CDN.
