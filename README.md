# OPJR Architect, LLC website

Marketing site for OPJR Architect, LLC, a Miami, Florida architecture firm led by Orlando Perez Jr. It covers architecture, structural design and MEP for homes, offices and commercial buildings, coordinated in one model. The homepage includes a Three.js studio. A separate portfolio and style guide link directly to project inquiries.

## Firm facts used on the site

These come from public Florida records, checked December 2026:

| Fact | Value | Source |
| --- | --- | --- |
| Legal name | OPJR Architect, LLC (Florida LLC, document L21000006450) | Florida Division of Corporations (Sunbiz) |
| Filed | December 28, 2020 | Sunbiz |
| Principal and qualifying architect | Orlando Perez Jr. | Florida DBPR license relationships |
| Architect license | First licensed in 1992 | Florida DBPR license lookup |
| Main address on license | Miami, FL 33186 (Miami-Dade County) | Florida DBPR |

The site shows the city and ZIP code only, not the street address. The studio email is contact@opjrarchitectllc.com; the site lists no phone numbers. The email appears in the three HTML files and `js/main.js`; update them together.

## Recent work (real projects)

The Permitted work section (`portfolio.html#work`) lists projects from public permit records, checked December 2026:

- **Miami-Dade County** open data, "Building Permits Issued By Miami-Dade County - 2 Previous Years to Present" (ArcGIS table `miamidade_permit_data`, field `ArchitectName`). It covers unincorporated Miami-Dade only, not cities such as Miami, Coral Gables or Hialeah, which keep their own records. Rows listing `OPJR ARCHITECT LLC` (5 projects) and `ORLANDO PEREZ JR` (4 projects; a small warehouse alteration was left out) are shown.
- **Monroe County** permit 05301887: the Revision A site plan for an elevated home in Key Largo was "prepared by Orlando Perez, Jr." (06/25/12), with a certificate of occupancy issued 08/20/2013.

The page leaves out owner names, street addresses and permit values. Six more Miami-Dade permits list the architect as plain `ORLANDO PEREZ`, without "Jr". They are not on the site because they could belong to a different person. Confirm them, and add them to `RECENT` in `js/data.js` if they are the firm's.

## Design studies and project records

- The 20 design studies use AI-generated concept renderings. Their site descriptions, areas, programs and design notes are illustrative. Keep them separate from the documented projects in `RECENT`.
- The first three entries in `js/designs.js` supply the homepage slideshow. Each study has a stable `id` for its portfolio link and a matching WebP file in `images/design/`. The 15 entries with a `style` also supply the style guide.
- The 20 portfolio concepts include 33 illustrative SVG sheets. Open `portfolio.html?design=bay-house#floor-plan` to try the level selector, clickable design notes, zoom and SVG download. The plans are unscaled illustrations and cannot be used for construction or permit applications.
- To add or change a drawing, edit the corresponding design ID in `js/floor-plans.js`. List the sheets in display order with a title and description. Each optional `notes` entry has a short `name`, a `detail` and a point to focus on. Use fractions of the full SVG sheet, measured from its left edge (`x`) and top edge (`y`). Save the matching files in `images/plans/` as `<id>.svg`, `<id>-2.svg` and so on. Use the same 10 by 7 aspect ratio and update the title block on each drawing. The gallery link appears for designs with at least one sheet.
- The interactive buildings and construction sequence are examples. A concept can link to a related 3D example with `model`, the zero-based index of that example in `PROJECTS`.
- The inquiry form includes a chosen design or style. It sends requests straight to contact@opjrarchitectllc.com through `api/contact.js` (see "Contact form email" below). If the mail settings are missing, it prepares an email draft that visitors send from their own email app instead.

## Before publishing

- **Recent work photos:** none could be found online. The county appraiser sites block automated access, and the firm's Facebook and Instagram need a login. Each card works without a photo. To add one, save a photo of that building, about 1200 px wide, as `images/work/<id>.jpg`. Then set `photo` and `photoCredit` on the matching entry in `RECENT` in `js/data.js`. Use only the firm's own photos, with the owner's permission, or the county appraiser's photo of that parcel.
- The Team section reads the profile cards from `data/team.json`. The page labels sample profiles and sample portraits. Review all names and photos before publication. Run `npm run team:check` to list placeholders.

- **Project history:** client references, work from before 2020, and the principal's background.

## Run it

ES modules do not load from `file://`, so serve the folder over http:

```
npm start            # zero-dependency server at http://localhost:5173
```

Any static server works too (VS Code Live Server, `npx serve`, nginx). There is no build step.

## Deploy

The live site runs on Vercel. The pages are static files; `api/contact.js` runs as a Vercel serverless function for the contact form, and Vercel installs its one dependency (`nodemailer`) from `package.json` on each deploy. On any other static host the pages work the same, and the form falls back to email drafts.
Three.js r160 is bundled in `js/lib/` with its [MIT license](js/lib/THREE-LICENSE.txt). The models and their textures load locally. No build step or API key is needed.

The day and dusk skies use [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) and [Qwantani Dusk 2](https://polyhaven.com/a/qwantani_dusk_2_puresky) from Poly Haven under [CC0](https://polyhaven.com/license). Each WebP stores the upper hemisphere of the source panorama. The shader decodes its linear RGB as `8 * rgb³` before applying exposure.

Both model viewers use the sky for reflections and lighting. WebGL 2 devices supporting multisampled half-float targets add screen-space contact shadows and water reflections. Other WebGL devices use the direct renderer. The **Labels** button shows model callouts. Orbit, zoom, theme, layers and floor separation remain interactive.

## Contact form email

The Send request button posts the form to `/api/contact` (`api/contact.js`). That function signs in to the studio's Zoho mailbox and emails the request to contact@opjrarchitectllc.com. The subject includes the reference number, project type and name, and Reply goes straight to the visitor. The mailbox password lives only in Vercel's settings, never in the code.

**One-time setup**

1. **Create a Zoho app password.** Sign in at accounts.zoho.com, open Security > App Passwords, create one named "Website", and copy it. Sending through Zoho's SMTP server needs a Zoho Mail plan that includes IMAP/SMTP access; the Forever Free plan may not. If two-factor sign-in is off, the normal mailbox password works too, but an app password is safer and can be revoked on its own.
2. **Add it to Vercel.** In Vercel, open the project > Settings > Environment Variables and add, for Production (and Preview if you like):
   - `SMTP_USER` = `contact@opjrarchitectllc.com`
   - `SMTP_PASS` = the app password
3. **Redeploy.** Settings only apply to new deployments: push a commit, or use Deployments > ... > Redeploy.
4. **Test.** Send a request from the live site. It should arrive in the contact@ inbox within a minute. If it doesn't, open the project's Logs in Vercel: a failed send is logged as `contact: send failed` with Zoho's reason (for example `EAUTH` for a wrong password).

Optional settings: `CONTACT_TO` delivers to a different address. `SMTP_HOST` defaults to `smtppro.zoho.com`, Zoho's server for domain mailboxes in the US data centre; use `smtppro.zoho.eu` or `smtppro.zoho.in` if the account is hosted there. `SMTP_PORT` defaults to 465 (SSL); 587 uses STARTTLS.

Until `SMTP_USER` and `SMTP_PASS` are set, the function answers "not configured", and the page hands the visitor an email draft instead, so no request is lost. The form also has a hidden anti-spam field, and the function only accepts posts from the site itself (opjrarchitectllc.com, Vercel previews and localhost).

**Test locally:** run `npm install` once, then start the preview server with the same settings, for example in PowerShell: `$env:SMTP_USER='contact@opjrarchitectllc.com'; $env:SMTP_PASS='app-password'; npm start`. The local server runs the same function at `/api/contact`.

## Pages and links

| Location | Contents |
| --- | --- |
| `index.html` | Featured concepts, services, typical drawing sets, six design phases, interactive studio, team, FAQ and contact form |
| `portfolio.html` | Filterable gallery, individual concept pages such as `?design=bay-house`, and permit records at `#work` |
| `styles.html` | 15 residential styles, materials, questions to ask and a comparison table |
| `index.html#team` | The team directory loads 2–10 visible members from `data/team.json` in file order. |
| `index.html#buildings` | Interactive home and office with architectural, structural and MEP layers |
| `index.html#projects` | Eight rotatable buildings with a thumbnail selector, visible on the homepage. Use `index.html?model=4#projects` to open the townhomes directly. |
| `index.html#construction` | Waterfront development sequence with a draggable design comparison |
| `index.html#load-lab` | Educational beam calculator with adjustable loads and spans |

## Files

```
index.html          homepage and 3D studio
portfolio.html      design studies and permitted work
styles.html         residential style guide
js/site.js          shared navigation and day/night theme
js/designs.js       concept descriptions, style details and card markup
js/collection.js    portfolio filters, detail pages, work records and style comparison
js/floor-plans.js   floor plan descriptions, level selector and zoom viewer
images/plans/       concept floor plans in SVG format
images/design/      concept renderings and model illustration
fonts/              Cormorant Garamond subsets and SIL Open Font License
css/studio.css      shared typography, layout, page components and responsive rules
css/styles.css      design tokens (night and day themes) and layout
js/main.js          homepage, 3D controls and inquiry form including FORM_ENDPOINT
api/contact.js      Vercel function: emails contact-form requests to the studio through Zoho Mail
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
js/team.js          builds the Team section from data/team.json
data/team.json      team members: name, role, responsibility, photo, details, contact links
images/team/        team photos
scripts/check-team.mjs  validates the team and supports local profile entry
js/materials.js     procedural textures and reflection environments
js/noise.js         shared math helpers
js/lib/three.js     three.js version pin
server.js           local preview server
```

## Customising

- Edit the shared navigation and footer in all three HTML files. The logo and compact mark come from `images/opjr-logo.svg`, with `images/opjr-favicon.svg` as the tab icon.
- Use `css/studio.css` to customize colors, fonts and responsive layouts. The theme defaults to the visitor's system preference and remembers their choice.
- **Project types:** the text is in `PROJECTS` in `js/data.js`. The 3D model for entry *n* comes from the *n*th scene in `BUILDERS` in `js/explorer.js`, one file per scene in `js/scenes/`. Each scene builds its building with the `Kit` helpers from `js/scene-kit.js` in real metres, and returns its default camera view. Lighting for each theme is in `LOOKS` in `js/sky.js`.
- **Recent work:** the `RECENT` list in `js/data.js`, newest first. Add `photo` and `photoCredit` to show a photo on a card.
- **Construction sequence:** `buildTower()` and `buildHome()` in `js/hero.js`. Each element is tagged with a floor and a discipline, and the `schedule()` function sets when it appears during the build.
- **Load Lab sections:** the `SECTIONS` table in `js/beam-lab.js` (E in ksi, I in in⁴, φMn in kip-ft).
- **Building examples:** the text and specs in the Building design panel come from `BUILDINGS` in `js/data.js`. The 3D models are `js/bim/home.js` and `js/bim/office.js`. Each element is tagged with a floor (for Explode floors) and a discipline (architectural, structural, MEP, or site). The lot around each building uses the same landscape kit as Project types (`js/scene-kit.js`). Materials are in `createBimMaterials()` in `js/bim-viewer.js`.

## Updating the team

The Team link on every page opens `index.html#team`. Edit `data/team.json` to manage **2 to 10 visible members**. The layout adapts to the screen width and the number of people. The order of the `members` array controls the display order. Sample profiles count toward the limit. Set `"hidden": true` to hide an entry and exclude it from the count.

### Add a member from the terminal

1. If you have a portrait, save it in `images/team/`. A square photo at least 480 pixels wide works well. Use JPG, PNG, WebP or AVIF.
2. From the project folder, run `npm run team:add`. Enter the name, role and responsibility. For the photo, enter just the filename, including the extension and matching its capitalization. Press Enter to skip optional fields.
3. The command checks the whole roster before saving. If any required information is missing, a photo path is wrong or the team is already full, the original file stays unchanged.
4. Refresh the local site to see the new member. To update a hosted site, deploy the changed `data/team.json` and any new photos.

### Edit the JSON directly

Add an object like the example below inside the `members` array. Separate objects with commas. When adapting a sample profile, replace its information and remove its `_sample` field. A new entry needs no special visibility flag. Do not include confidential information in this file. Browsers can download the entire JSON file, including any hidden entries.

After editing, run `npm run team:check`. If the list exceeds the limit, the page displays the first 10 eligible entries in file order. The check flags lists with fewer than 2 or more than 10 visible profiles.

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
| `_source` | no | Optional public reference. This field is omitted from the card. |
| `_sample`, `_samplePhoto` | no | The page shows “Sample profile” for `_sample` and “Sample photo” for `_samplePhoto`. Both flags leave the card visible. Run `npm run team:check` to list the markers. |

### Example member

```json
{
  "name": "Jane Doe",
  "role": "Project coordinator",
  "responsibility": "Coordinates project drawings and tracks review comments."
}
```

Save the approved portrait in `images/team/`, set the person’s `photo` to its exact path, and remove that person’s `_samplePhoto` line. Keep the original extension when replacing a file in place.

Move an entry within the array to reorder the cards. To hide a person, add `"hidden": true` to the entry. To remove the person from the published files, delete the entry and any images that are no longer needed.

Visitors can click a photo to enlarge it and press Escape to close it. On the page, a photo that fails to load falls back to the person's initials. If `data/team.json` can't be read, the Team section shows a contact link and the console reports the error.

## Accessibility and performance

- Respects `prefers-reduced-motion`: no construction animation, camera drift or traffic.
- Both 3D scenes pause when scrolled off screen or when the tab is hidden. The Project types viewer only initialises when it approaches the viewport, and builds each scene the first time it is picked.
- If WebGL is unavailable, the hero uses a static background. The two viewers load still renders from `images/models/` only as needed. Building selection and theme changes remain available. Refresh the two renders for a building when you change its design.
- Map labels, the split handle and all controls are real buttons with keyboard support.
