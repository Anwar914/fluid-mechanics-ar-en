# Course build plan (living file)

Site: `python build.py` → `index.html` → published at https://claude.ai/artifact/CW42uETZqWKgDfc2176qKB (publish with the Artifact tool, same file path).
Lessons: `src/lesson-<m>-<n>.html`, registered in `src/lessons.json`. Figures: `figures/<name>/build.mjs` (anatomy kit), registered in `FIGURES` in build.py, placed with `<!--FIGURE:name-->`.
Interactive calculators: `<div class="calc" data-spec='{...}'></div>` (see build.py `initCalcs`). Practice `<textarea>`s get ids and saved drafts automatically.
Rules: Arabic first, then simple English; book = Al-Kamil, Fluid Mechanics bilingual, 3rd ed. 2021 (book page = PDF page − 16). No practice answers on the page until the learner has tried.

## Book section → page map (start pages)
1.1 p2 · 1.2 p4 · 1.3 p6 · 1.4 p7 · 1.5 p10 · 1.6 p10 · 1.7 p11 · 1.8 p13 · 1.9 p15
2.1 p26 · 2.2 p27 · 2.3 p27 · 2.4 p29 · 2.5 p30 · 2.6 p31 · 2.7 p32 · 2.8 p35 · 2.9 p36 · 2.10 p43 · 2.11 p47 · 2.12 p49
3.1 p55 · 3.3 p59 · 3.4 p63 · 3.5 p66 · 3.6 p70–74 · 3.7 p75 · 3.8 p76 · 3.10 p91 · 3.11 p96 · 3.12 p101 · 3.13 p102 · 3.14 p104 · 3.15 p111 · 3.16 p121
4.1 p148 · 4.2 p149–155 · 4.3 p160–164 · 4.4 p169–172 · 4.5 p177 · 4.6 p179 · 4.7 p181 · 4.8 p183 · 4.9 p189 · 4.10 p191 · 4.12 p200
5.1 p225 · 5.2 p225–230 · 5.3 p232 · 5.4 p234–236 · 5.5 p241–266 · 5.6 p269 · 5.7 p278 · 5.8 p279 · 5.9 p285 · 5.10 p287
6.1 p298 · 6.2 p298 · 6.3 p305 · 6.4 p306 · 6.5 p318 · 6.6 p319 · 6.7 p322 · 6.8 p329 · 6.9 p332 · 6.10 p341 · 6.11 p350–352
7.1 p367 · 7.3 p372 · 7.4 p378 · 7.5 p381 · 7.6 p387 · 7.7 p394–397
8.1 p405 · 8.4 p414 · 8.5 p415 · 8.6 p433–436 · 8.8 p438–441 · 8.9 p448
9.1 p457 · 9.4 p461 · 9.7 p469
10.1 p475 · 10.2 p475 · 10.3 p477 · 10.4 p480 · 10.5 p484–499 · 10.6 p503 · 10.7 p508 · 10.9 p516–521
11.1 p535 · 11.2 p535 · 11.4 p553 · 11.5 p554 · 11.6 p555 · 11.7 p556 · 11.8 p559 · 11.9 p562 · 11.10 p566–576

## Lessons (status)
- [x] 1.1 Quantities, units & dimensions (figure flow-rig)
- [x] 1.2 Empirical equations & homogeneity (figure weir)
- [x] 1.3 Unit systems: cgs, SI, fps, engineering (gc, prefixes)
- [x] 1.4 Thermal, molar & derived units; converting units
- [x] 1.5 Dimensional analysis (Rayleigh method, book problems 1.4–1.6)
- [x] 2.1 What a fluid is: shear stress, continuum, flow rate & velocity
- [x] 2.2 Density family and viscosity (dynamic, kinematic, temperature)
- [x] 2.3 Surface tension, compressibility, vapour pressure
- [x] 3.1 Pressure, Pascal's law, pressure variation & head, absolute/gauge
- [x] 3.2 Manometers, barometer, Bourdon gauge
- [x] 3.3 Forces on submerged plane & curved surfaces, pressure diagrams
- [x] 3.4 Buoyancy, flotation, stability (metacentre)
- [x] 3.5 Accelerated and rotating fluid masses
- [x] 4.1 Gases: ideal, mixtures, real; energy, first law, enthalpy, entropy
- [x] 4.2 Gas processes: isothermal, isobaric, isochoric, adiabatic/isentropic, polytropic
- [x] 4.3 Streamlines, stream tubes, control volume, continuity
- [x] 4.4 Energy equation and Bernoulli
- [x] 4.5 Momentum equation, Euler equation, applications
- [x] 5.1 Laminar/turbulent, Reynolds number meaning, boundary layer, non-Newtonian
- [x] 5.2 Pressure drop, friction factor, losses in fittings
- [x] 5.3 Pipe sizing, networks, tank drainage time
- [x] 5.4 Velocity profiles, non-circular conduits, water hammer
- [x] 6.1 Pressure waves, Mach number, isothermal gas flow
- [x] 6.2 Isentropic & adiabatic flow, Fanno line, shock waves
- [x] 6.3 Laval nozzles, two-phase flow (Lockhart–Martinelli)
- [x] 7.1 Pitot tube, orifice meter, Venturi meter
- [x] 7.2 Rotameter, open-channel measurement (weirs)
- [x] 7.3 Hot-wire anemometer, magnetic meter, quantity meters
- [x] 8.1 Power, efficiency, NPSH
- [x] 8.2 Centrifugal pumps, curves, series & parallel
- [x] 8.3 Positive-displacement pumps, compressed air, fans, blowers, compressors, vacuum pumps
- [x] 9.1 Darcy's law, porosity, specific surface
- [x] 9.2 Kozeny & Carman, laminar/turbulent beds (Ergun), wall effect
- [x] 10.1 Drag, drag coefficient, cylinders & spheres, Stokes' law
- [x] 10.2 Terminal velocity, Galileo number, non-spherical, accelerated & centrifugal
- [x] 10.3 Fluidization
- [x] 11.1 Differential continuity, Navier–Stokes, Euler
- [x] 11.2 Boundary layer: Blasius, von Kármán
- [x] 11.3 Turbulence: shear stress, mixing length, velocity distributions
- [x] Extra quiz questions per module (55 total) + timed mock exam
