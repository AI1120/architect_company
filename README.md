# OPJR Architect, LLC website

Marketing site for OPJR Architect, LLC, a Miami, Florida architecture firm led by Orlando Perez Jr. It covers architecture, structural design and MEP for homes, offices and commercial buildings, coordinated in one model. It is built around real-time 3D (three.js).

## Firm facts used on the site

These come from public Florida records, checked December 2026:

| Fact | Value | Source |
| --- | --- | --- |
| Legal name | OPJR Architect, LLC (Florida LLC, document L21000006450) | Florida Division of Corporations (Sunbiz) |
| Filed | December 28, 2020 | Sunbiz |
| Principal and qualifying architect | Orlando Perez Jr. | Florida DBPR license relationships |
| Architect license | First licensed in 1992 | Florida DBPR license lookup |
| Main address on license | Miami, FL 33186 (Miami-Dade County) | Florida DBPR |

The site shows the city and ZIP code only, not the street address. The studio links use contact@opjrarchitectllc.com and +1 (904) 965-3343. Update them together in `index.html`, `data/team.json` and `js/main.js`.

## Recent work (real projects)

The Recent work section (`#work`, sheet A-103) lists projects from public permit records, checked December 2026:

- **Miami-Dade County** open data, "Building Permits Issued By Miami-Dade County - 2 Previous Years to Present" (ArcGIS table `miamidade_permit_data`, field `ArchitectName`). It covers unincorporated Miami-Dade only, not cities such as Miami, Coral Gables or Hialeah, which keep their own records. Rows listing `OPJR ARCHITECT LLC` (5 projects) and `ORLANDO PEREZ JR` (4 projects; a small warehouse alteration was left out) are shown.
- **Monroe County** permit 05301887: the Revision A site plan for an elevated home in Key Largo was "prepared by Orlando Perez, Jr." (06/25/12), with a certificate of occupancy issued 08/20/2013.

The page leaves out owner names, street addresses and permit values. Six more Miami-Dade permits list the architect as plain `ORLANDO PEREZ`, without "Jr". They are not on the site because they could belong to a different person. Confirm them, and add them in `index.html` if they are the firm's.

## What is illustrative

- The 3D hero tower and homes, the two Building design examples, and the eight entries in Project types are representative models. They are not specific client projects, and the page says so.
- The phase durations in the Process section are typical ranges.

To show real work, replace the entries in `js/data.js` with your own projects. Keep eight entries, or change the matching scene file in `js/scenes/`.

## Still to add

- **Form delivery:** set `FORM_ENDPOINT` in `js/main.js` (Formspree, a serverless function or a CRM webhook). Until it is set, the form validates but sends nothing.
- **Recent work photos:** none could be found online. The county appraiser sites block automated access, and the firm's Facebook and Instagram need a login. Each card works without a photo. To add one, save a photo of that building, about 1200 px wide, as `images/work/<id>.jpg`. Then set `photo` and `photoCredit` on the matching entry in `RECENT` in `js/data.js`. Use only the firm's own photos, with the owner's permission, or the county appraiser's photo of that parcel.
- The About section reads the team cards from `data/team.json`. Joshua and Anthony are marked as sample entries. Review all names and photos before publication. Run `npm run team:check` to list placeholders.

- **Project history:** client references, work from before 2020, and the principal's background.

## Run it

ES modules do not load from `file://`, so serve the folder over http:

```
npm start            # zero-dependency server at http://localhost:5173
```

Any static server works too (VS Code Live Server, `npx serve`, nginx). There is no build step.

## Deploy

Upload the folder as-is to any static host: Netlify, Vercel, GitHub Pages, S3 + CloudFront or Azure Static Web Apps.
Three.js r160 is bundled in `js/lib/` with its [MIT license](js/lib/THREE-LICENSE.txt). The models and their textures load locally. No build step or API key is needed.

The day and dusk skies use [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) and [Qwantani Dusk 2](https://polyhaven.com/a/qwantani_dusk_2_puresky) from Poly Haven under [CC0](https://polyhaven.com/license). Each WebP stores the upper hemisphere of the source panorama. The shader decodes its linear RGB as `8 * rgb³` before applying exposure.

Both model viewers use the sky for reflections and lighting. WebGL 2 devices supporting multisampled half-float targets add screen-space contact shadows and water reflections. Other WebGL devices use the direct renderer. The **Labels** button shows model callouts. Orbit, zoom, theme, layers and floor separation remain interactive.

## What's on the page

| Section | Sheet | Notes |
| --- | --- | --- |
| Hero | G-001 | An illustrative 14-story office and four family homes on a waterfront, built on load in four stages: foundations and core, structural steel with a tower crane, MEP rough-in, curtain wall and fit-out. Follows the Day/Night theme. The split compares the complete design model with construction progress. Blueprint labels are in feet and inches. |
| At a glance | | Years licensed (computed from 1992), three disciplines, year founded, number of project types. |
| Services | G-002 | Architecture, structural design and MEP, each split into homes and offices/commercial, plus permits, zoning, hurricane and flood work, existing buildings, 3D coordination and construction administration. Written for the Florida Building Code and the High-Velocity Hurricane Zone. |
| Building design | A-101 | Coordinated 3D model of an example home and office, each on a full-scale South Florida lot with the same sky and lighting as Project types. Switch the architectural, structural and MEP layers on and off, or explode the floors. Specs are in US units. |
| Project types | A-102 | Eight illustrative building types, each a full-scale 3D model on its own South Florida site with landscaping, cars and water. Light theme shows midday, dark theme shows dusk with lit windows. Drag to orbit, ctrl+wheel or the buttons to zoom. |
| Recent work | A-103 | Real projects from Miami-Dade and Monroe County permit records: type, area, size, finishes and status. No owner names or addresses. |
| Load Lab | S-201 | Floor-beam calculator in US units (ft, kips, in, kip-ft) with LVL, glulam, steel and concrete sections: reactions, Mu against φMn, deflection, L/360 check, section suggestion. |
| Process | G-003 | Brief, schematic design, design development, permit drawings, construction and handover. |
| About, Contact | G-004, G-005 | Firm and principal, credentials, team cards, inquiry form, clickable email address and phone number. |

## Files

```
index.html          page content and copy
css/styles.css      design tokens (night and day themes) and layout
js/main.js          theme, navigation, project list, form; FORM_ENDPOINT lives here
js/hero.js          hero scene: office tower and homes, construction sequence
js/explorer.js      Project types viewer: renderer, sky, sun and shadows, day/dusk looks, camera
js/scene-kit.js     shared materials, procedural textures and site parts (walls, windows,
                    curtain wall, roofs, palms, trees, cars, roads, docks, water)
js/scenes/*.js      one builder per project type (office, homes, campus, mixed, townhomes,
                    lowrise, residence, renovation), in the order of PROJECTS in js/data.js
js/sky.js           sky shader and the midday / dusk lighting shared by both viewers
images/sky/*.webp   day and dusk panoramas for the interactive models
js/glazing.js       interior mapping for project types and clear glazing for coordinated models
js/model-renderer.js  rendering, contact shading, reflections and resolution limits
js/buildings.js     modern building archetypes used by the hero scene
js/bim-viewer.js    Building design viewer: layers, explode, callouts, camera, materials
js/bim/home.js      Building design example 1: two-story home with a steel cantilever
js/bim/office.js    Building design example 2: five-story waterfront office
js/bim.js           coordinated-model kit (floor + discipline per element), wall, framing and
                    steel helpers, furniture; used by js/bim/ and the hero scene
js/beam-lab.js      Load Lab calculator and section properties (US units)
js/data.js          project types, example buildings and Recent work (edit to add your own work)
js/team.js          builds the About team cards from data/team.json
data/team.json      team members: name, role, responsibility, photo, details, contact links
images/team/        team photos
scripts/check-team.mjs  checks data/team.json and the photos: npm run team:check
js/materials.js     procedural textures and reflection environments
js/noise.js         shared math helpers
js/lib/three.js     three.js version pin
server.js           local preview server
```

## Customising

- **Company name and copy:** `index.html`. The logo is the inline SVG in `.brand__mark` (a gable frame, a structural grid and a yellow ground line), repeated in the favicon data URI in `<head>`.
- **Colours and fonts:** the `:root` tokens at the top of `css/styles.css`. Night is the default theme; the light "concrete" theme follows below it.
- **Project types:** the text is in `PROJECTS` in `js/data.js`. The 3D model for entry *n* comes from the *n*th scene in `BUILDERS` in `js/explorer.js`, one file per scene in `js/scenes/`. Each scene builds its building with the `Kit` helpers from `js/scene-kit.js` in real metres, and returns its default camera view. Lighting for each theme is in `LOOKS` in `js/sky.js`.
- **Recent work:** the `RECENT` list in `js/data.js`, newest first. Add `photo` and `photoCredit` to show a photo on a card.
- **Hero buildings:** `buildTower()` and `buildHome()` in `js/hero.js`. Each element is tagged with a floor and a discipline, and the `schedule()` function sets when it appears during the build.
- **Load Lab sections:** the `SECTIONS` table in `js/beam-lab.js` (E in ksi, I in in⁴, φMn in kip-ft).
- **Building examples:** the text and specs in the Building design panel come from `BUILDINGS` in `js/data.js`. The 3D models are `js/bim/home.js` and `js/bim/office.js`. Each element is tagged with a floor (for Explode floors) and a discipline (architectural, structural, MEP, or site). The lot around each building uses the same landscape kit as Project types (`js/scene-kit.js`). Materials are in `createBimMaterials()` in `js/bim-viewer.js`.

## Updating the team

The team cards on the About section are built from `data/team.json`, with photos in `images/team/`. You don't edit the HTML. The page shows 2 to 10 people, in the order they are listed, and picks a column layout that gives even rows for that number.

**Add a person**

1. Save their photo in `images/team/`, named like `first-last.jpg` (lowercase, no spaces). Use a square photo, at least 480 x 480 px and under 300 KB. JPG, PNG, WebP and AVIF all work.
2. Open `data/team.json` and copy one entry inside `"members": [ ... ]`, from `{` to `}`. Put a comma between entries, but not after the last one.
3. Fill in the fields:

| Field | Required | What it is |
|---|---|---|
| `name` | yes, for a named person | Full name as it should appear. Leave it empty (`""`) for a role whose person is not named yet; the card then shows "Name to come". |
| `role` | yes | Job title, e.g. `"Project architect"`. |
| `responsibility` | yes | One sentence on what this person is responsible for, e.g. `"Prepares permit drawing sets and tracks plan review comments to approval."` Under 220 characters reads best. |
| `photo` | no | Path to the photo, e.g. `"images/team/jane-doe.jpg"`. Leave it empty to show the person's initials instead. |
| `details` | no | Up to 4 short facts, e.g. `["Structural engineering", "15 years in practice"]`. |
| `email`, `phone`, `linkedin` | no | The full address and number appear as clickable links. LinkedIn must be a full `https://` link. |
| `photoPosition` | no | Moves the crop if a face is cut off, e.g. `"center 20%"` (lower % shows more of the top). |
| `initials` | no | Overrides the automatic initials (first and last name; "Jr." and middle initials are skipped). |
| `hidden` | no | `true` keeps the entry in the file but off the page. |
| `_anything` | no | Any field starting with `_` is a private note (the file uses `_source` for where a fact came from). It is never shown. |
| `_sample`, `_samplePhoto` | no | Mark a made-up sample person, or a real person whose photo is still a sample illustration. They show normally on the page; `npm run team:check` warns about each one until you remove the marker. |

Example:

```json
{
  "name": "Jane Doe",
  "role": "Project architect",
  "responsibility": "Runs design development and construction documents for residential projects.",
  "photo": "images/team/jane-doe.jpg",
  "details": ["Florida architect"],
  "email": "jane@example.com",
  "phone": "",
  "linkedin": ""
}
```

**Swap a sample photo for a real one:** save the real photo over the sample file, keeping the same name (for example `images/team/orlando-perez-jr.jpg`), then delete that person's `_samplePhoto` line. No other change is needed.

**Replace a sample person:** change the name, role, responsibility and details, save their photo over the sample file (or under a new name and update `photo`), and delete the `_sample` line.

**Remove a person:** delete their entry, or set `"hidden": true`. Delete their photo from `images/team/` too.

**Check before publishing:** run `npm run team:check`. It reports JSON mistakes with the line number, a missing role or responsibility, misspelled field names, team sizes outside 2 to 10, and photos that are missing, too small, too large, not square, or whose name differs in upper or lower case from the JSON (Windows ignores case, most web hosts don't). It also lists photos in `images/team/` that nobody uses.

On the page, a photo that fails to load falls back to the person's initials. If `data/team.json` can't be read, the team block is hidden and the browser console says why.

## Accessibility and performance

- Respects `prefers-reduced-motion`: no construction animation, camera drift or traffic.
- Both 3D scenes pause when scrolled off screen or when the tab is hidden. The Project types viewer only initialises when it approaches the viewport, and builds each scene the first time it is picked.
- If WebGL is unavailable, the hero uses a static background. The two viewers load still renders from `images/models/` only as needed. Building selection and theme changes remain available. Refresh the two renders for a building when you change its design.
- Map labels, the split handle and all controls are real buttons with keyboard support.
