# Northspan Engineering website

Marketing site for an architecture and engineering firm focused on homes and offices: architecture, structural engineering and MEP, designed in one coordinated model. Built around real-time 3D (three.js).
"Northspan" and all projects, figures and contact details are placeholder content to replace with your own.

## Run it

ES modules do not load from `file://`, so serve the folder over http:

```
npm start            # zero-dependency server at http://localhost:5173
```

Any static server works too (VS Code Live Server, `npx serve`, nginx). There is no build step.

## Deploy

Upload the folder as-is to any static host: Netlify, Vercel, GitHub Pages, S3 + CloudFront or Azure Static Web Apps.
three.js loads from jsDelivr, pinned in `js/lib/three.js`.

## What's on the page

| Section | Sheet | Notes |
| --- | --- | --- |
| Hero | G-001 | Harborview Tower (14-storey office) and four family homes on a waterfront, built on load in four stages: foundations and core, structural steel with a tower crane, MEP rough-in, curtain wall and fit-out. Follows the Day/Night theme. The split compares the complete design model with construction progress. |
| Services | G-002 | Architecture, structural engineering and MEP, each split into homes and offices, plus in-house supporting services. |
| Building design | A-101 | Coordinated 3D model of an example home and office. Switch the architectural, structural and MEP layers on and off, or explode the floors. |
| Projects | A-102 | Site model of a waterfront town with eight home and office projects (office, homes, campus, apartments, townhomes, mass-timber office, hillside residence, seismic retrofit). Click a project to fly to it. |
| Load Lab | S-201 | Floor-beam calculator with LVL, glulam, steel and concrete sections: reactions, bending moment, deflection, L/360 check, section suggestion. |
| Process | G-003 | Brief, schematic design, design development, permit drawings, construction and handover. |
| Firm, Careers, Contact | G-004 to G-006 | About, open roles, inquiry form. |

## Files

```
index.html          page content and copy
css/styles.css      design tokens (night and day themes) and layout
js/main.js          theme, navigation, project list, form; FORM_ENDPOINT lives here
js/hero.js          hero scene: office tower and homes, construction sequence
js/explorer.js      portfolio site model
js/buildings.js     modern building archetypes shared by both 3D scenes
js/bim.js           building design viewer (home and office, by discipline)
js/beam-lab.js      Load Lab calculator and section properties
js/data.js          project portfolio (edit to add your own work)
js/materials.js     procedural textures (concrete, timber, lumber, OSB, paving, asphalt, PV cells…) and reflection environments
js/noise.js         shared math helpers
js/lib/three.js     three.js version pin
server.js           local preview server
```

## Customising

- **Company name and copy:** `index.html`. The logo is the inline SVG in `.brand__mark`.
- **Colours and fonts:** the `:root` tokens at the top of `css/styles.css`. Night is the default theme; the light "concrete" theme follows below it.
- **Projects:** `js/data.js`. The site model builds one model per entry, by index (`models[0]` to `models[7]` in `js/explorer.js`). If you change a project's building type, adjust the matching builder there.
- **Hero buildings:** `buildTower()` and `buildHome()` in `js/hero.js`. Each element is tagged with a floor and a discipline, and the `schedule()` function sets when it appears during the build.
- **Contact form:** set `FORM_ENDPOINT` in `js/main.js` to a Formspree URL, serverless function or CRM webhook. Until it is set, the form validates and tells the visitor that nothing was sent.
- **Load Lab sections:** the `SECTIONS` table in `js/beam-lab.js`.
- **Building examples:** the text and specs in the Building design panel come from `BUILDINGS` in `js/data.js`. The 3D models are built in `buildHome()` and `buildOffice()` in `js/bim.js`; each element is tagged with a floor and a discipline layer.
- **Skyline and districts:** `js/buildings.js` defines the building types (office towers with setbacks, round and tapered glass towers, residential towers with balconies, twin towers, courtyard blocks, terraced housing). The hero mixes them by district in `js/hero.js`; the site model places them in the `zones` list in `js/explorer.js`.

## Accessibility and performance

- Respects `prefers-reduced-motion`: no construction animation, camera drift or traffic.
- Both 3D scenes pause when scrolled off screen or when the tab is hidden. The site model only initialises when it approaches the viewport.
- If WebGL is unavailable, the hero falls back to a static background and the rest of the page works normally.
- Map labels, the split handle and all controls are real buttons with keyboard support.
