// One list per design ID. Files are <id>.svg, <id>-2.svg, etc.
// Note positions are fractions of the original drawing width and height.
export const floorPlans = {
  'bay-house': [
    {
      title: "Ground floor",
      description: "From the front door, the view runs through the dining space to the pool. A second entrance keeps grocery bags and wet towels out of the foyer.",
      notes: [
        { name: "Pool access", x: 0.772, y: 0.671,
          detail: "Swimmers can reach the shower from the terrace along the right side of the house." },
        { name: "Grocery route", x: 0.291, y: 0.646,
          detail: "The side door opens into a utility room beside the pantry, a few steps from the island." },
      ],
    },
    {
      title: "Upper floor",
      description: "All four bedrooms face the bay. Timber fins filter the view from the terrace, and the primary suite has its own dressing area and bath.",
      notes: [
        { name: "Private suite", x: 0.258, y: 0.545,
          detail: "The suite door sits at the end of the landing. The dressing room and bath are inside that door." },
        { name: "Linen storage", x: 0.43, y: 0.647,
          detail: "Laundry and linen storage sit beside the stairs so baskets stay close to the bedrooms." },
      ],
    },
  ],
  'office-cover': [
    {
      title: "Ground floor",
      description: "The entrance canopy leads to reception. Visitors can reach the two meeting rooms from the lobby without crossing either tenant workspace.",
      notes: [
        { name: "Visitor route", x: 0.527, y: 0.605,
          detail: "Both conference rooms open toward reception and the lifts, keeping visitors close to the entrance." },
        { name: "Service core", x: 0.494, y: 0.379,
          detail: "The stairs, washrooms and lifts occupy the center, leaving the best daylight for workspaces." },
      ],
    },
    {
      title: "Typical floors 2–5",
      description: "Two teams share the lift lobby. A pair of glazed meeting suites sits between the workstations and the central circulation loop.",
      notes: [
        { name: "Quiet calls", x: 0.348, y: 0.466,
          detail: "Small enclosed rooms along the core take phone calls out of the open work areas." },
        { name: "Adaptable bays", x: 0.694, y: 0.224,
          detail: "The worktables sit between repeating window bays so neighboring desks can become one team space." },
      ],
    },
  ],
  'dining-cover': [
    {
      title: "Dining and service",
      description: "Guests enter beside the host stand. The central aisle passes three arched bays before opening into a planted court.",
      notes: [
        { name: "Kitchen to table", x: 0.499, y: 0.367,
          detail: "The service counter faces the dining aisle. Staff can enter the bar from either end without cutting through a seating bay." },
        { name: "Garden seating", x: 0.86, y: 0.611,
          detail: "The last arch opens to outdoor tables, away from the host stand and the kitchen door." },
      ],
    },
  ],
  'courtyard': [
    {
      title: "House and arcade",
      description: "A covered arcade wraps a planted court. Enclosed halls serve both bedroom wings, so no one needs to cross the garden in the rain.",
      notes: [
        { name: "Two ways home", x: 0.354, y: 0.412,
          detail: "A sliding door near each end of the arcade lets guests choose the shaded garden walk or the indoor hall." },
        { name: "Quiet wing", x: 0.734, y: 0.279,
          detail: "The primary bedroom has a dressing room and private bath away from the kitchen and guest rooms." },
      ],
    },
  ],
  'midcentury': [
    {
      title: "Renovated floor",
      description: "An offset opening in a masonry screen gives the entry a moment of privacy. The kitchen and living room share a long view of the rear garden.",
      notes: [
        { name: "Screened approach", x: 0.405, y: 0.729,
          detail: "A low bench faces a planted bed inside the screen. The opening and front door are offset to break the view from the street." },
        { name: "Private hall", x: 0.592, y: 0.505,
          detail: "An internal door separates the two bedrooms and bath from the dining table and front entry." },
      ],
    },
  ],
  'keys': [
    {
      title: "Ground level",
      description: "Parking, a shaded passage and an outdoor rinse area sit below the raised living floor. A separate walk keeps the stair approach clear of the cars.",
      notes: [
        { name: "Arrival on foot", x: 0.431, y: 0.724,
          detail: "A paved path runs from the garden to the foot of the stair between the parking bays." },
        { name: "After the beach", x: 0.661, y: 0.24,
          detail: "A screened rinse area and gear storage share an edge of the breezeway." },
      ],
    },
    {
      title: "Raised living floor",
      description: "A sheltered stair lands beside the laundry and kitchen. A second set of doors opens the living room to the full width of the porch.",
      notes: [
        { name: "Short grocery trip", x: 0.616, y: 0.549,
          detail: "Turn right from the stair to reach the kitchen. Bags can go straight onto the island." },
        { name: "Porch seating", x: 0.341, y: 0.657,
          detail: "The table sits off the main route between the stair and the wide living room doors." },
      ],
    },
  ],
  'townhomes': [
    {
      title: "Site layout",
      description: "Six homes face a common street. Each home has a planted entrance court and a kitchen opening to its own rear patio.",
      notes: [
        { name: "Street entrances", x: 0.41, y: 0.648,
          detail: "Individual paths lead from the sidewalk to the front doors. Planting separates the paths from the living room windows." },
        { name: "Private patios", x: 0.207, y: 0.217,
          detail: "A low divider at the kitchen end separates adjacent garden tables." },
      ],
    },
    {
      title: "Ground floor · pair",
      description: "Two homes share a thick party wall. Each has a front lounge, a compact central stair and a kitchen opening to its own patio.",
      notes: [
        { name: "Daily arrival", x: 0.419, y: 0.639,
          detail: "A coat cabinet sits just inside each front door, opposite the seating area." },
        { name: "Compact core", x: 0.297, y: 0.433,
          detail: "Stairs run along the shared wall. The powder room sits below the baths on the two upper floors." },
      ],
    },
    {
      title: "Second floor · pair",
      description: "The main bedroom faces the rear garden. At the street, a flexible room opens to a recessed balcony and can serve as a study or second lounge.",
      notes: [
        { name: "Separate addresses", x: 0.342, y: 0.732,
          detail: "The balconies occupy the outer ends of each pair, leaving a solid stretch between them." },
        { name: "Shared landing", x: 0.395, y: 0.447,
          detail: "The bath opens off the landing so the front study can double as a guest room." },
      ],
    },
    {
      title: "Third floor · pair",
      description: "Two bedrooms share a central bath. Built-in storage leaves the front and rear windows clear.",
      notes: [
        { name: "Stacked bathrooms", x: 0.299, y: 0.447,
          detail: "The upper bath sits above the second-floor bath and the ground-floor WC." },
        { name: "Daylight", x: 0.611, y: 0.283,
          detail: "Bedrooms occupy the two outside walls, leaving storage and stairs at the center." },
      ],
    },
  ],
  'kitchen': [
    {
      title: "Kitchen and terrace",
      description: "The island faces the garden. A generous opening at its right end keeps terrace traffic out of the space between the island and the hob.",
      notes: [
        { name: "Cooking zone", x: 0.421, y: 0.585,
          detail: "The sink faces the terrace across the island. The refrigerator sits at the end of the cooking run, within reach of the dining room." },
        { name: "Through route", x: 0.639, y: 0.507,
          detail: "A clear aisle beside the island connects the dining room and terrace without passing behind the stools." },
      ],
    },
  ],
  'oak-porch': [
    {
      title: "Main floor",
      description: "Double doors connect the kitchen to an outdoor table. The porch screen lines the entire approach, with the bedrooms grouped beyond the stair.",
      notes: [
        { name: "Porch dining", x: 0.347, y: 0.614,
          detail: "The kitchen doors swing in clear of the outdoor table. A separate porch gate lines up with the path." },
        { name: "Night hall", x: 0.581, y: 0.332,
          detail: "A shared hall connects both bedrooms to the bathroom without crossing the living room." },
      ],
    },
    {
      title: "Reading loft",
      description: "A compact reading loft overlooks the living room. A desk sits under the high window, with shelves along the low side of the roof.",
      notes: [
        { name: "Light from above", x: 0.525, y: 0.515,
          detail: "The desk faces a high window above the porch roof, away from the open edge." },
        { name: "Open volume", x: 0.283, y: 0.317,
          detail: "The loft stops at the kitchen wall so daylight can reach the living room below." },
      ],
    },
  ],
  'coral-corner': [
    {
      title: "Ground floor",
      description: "A central street entrance serves the stairs, lift and two ground-floor apartments. Bedrooms line the quieter side street.",
      notes: [
        { name: "A clear address", x: 0.49, y: 0.586,
          detail: "A planted approach leads to a shared hall. Both apartments have their own door beyond the lift." },
        { name: "Shared services", x: 0.379, y: 0.534,
          detail: "The kitchens and baths sit next to the core, leaving both curved corners for living spaces." },
      ],
    },
    {
      title: "Typical floors 2–3",
      description: "Two apartments share a naturally lit landing on each upper floor. Both living rooms follow the curve of the original corner glazing.",
      notes: [
        { name: "Quiet bedrooms", x: 0.247, y: 0.288,
          detail: "The bedrooms open off a short hall. Each has a window and a wardrobe against an internal partition." },
        { name: "Curved facade", x: 0.194, y: 0.58,
          detail: "A pair of lounge chairs follows the arc of the glazing and leaves the window edge open." },
      ],
    },
  ],
  'bungalow': [
    {
      title: "Breakfast room addition",
      description: "The existing dining room opens into a new kitchen and a sunny breakfast nook. The laundry has its own door behind the tall pantry wall.",
      notes: [
        { name: "Built-in breakfast bench", x: 0.653, y: 0.33,
          detail: "A corner bench and loose chairs leave the center of the room free for the garden route." },
        { name: "Service wall", x: 0.296, y: 0.498,
          detail: "The washer, dryer and pantry occupy one wall, leaving space for a long window at the breakfast table." },
      ],
    },
  ],
  'island-gallery': [
    {
      title: "Pool level",
      description: "An off-center garden walk leaves the pool on the main axis. The outdoor dining table sits at the kitchen end of the gallery.",
      notes: [
        { name: "From kitchen to table", x: 0.304, y: 0.515,
          detail: "The kitchen opens straight to the outdoor table, with a separate serving route to indoor dining." },
        { name: "Central view", x: 0.609, y: 0.672,
          detail: "The pool lines up with the dining room. A path on its right brings guests to the entrance without crossing the terrace seating." },
      ],
    },
    {
      title: "Upper gallery",
      description: "Four bedrooms have recessed doors onto a reading gallery. An internal landing connects the rooms in bad weather.",
      notes: [
        { name: "Space for a chair", x: 0.771, y: 0.739,
          detail: "Seating stays at the ends of the gallery so bedroom doors open onto a continuous walkway." },
        { name: "Private bathrooms", x: 0.187, y: 0.224,
          detail: "The end bedrooms have their own baths. The middle pair share a bath across the interior landing." },
      ],
    },
  ],
  'meadow': [
    {
      title: "Main house and studio",
      description: "The main gable contains three bedrooms and the vaulted living space. A lower glazed link reaches a guest studio with an independent entrance.",
      notes: [
        { name: "Independent stay", x: 0.806, y: 0.48,
          detail: "Guests can come in from the meadow, use a private bathroom and make breakfast in the kitchenette." },
        { name: "Framed view", x: 0.655, y: 0.434,
          detail: "Dining and seating stay out of the glazed passage so the view runs across both gardens." },
      ],
    },
  ],
  'tile-court': [
    {
      title: "Study and court",
      description: "The study is set back from the route between the original front hall and the garden. The stair faces a tiled court through a glazed landing.",
      notes: [
        { name: "Indoor connection", x: 0.363, y: 0.465,
          detail: "The old hall meets the garden stair at a level landing. The study door sits to one side." },
        { name: "Outdoor work break", x: 0.653, y: 0.66,
          detail: "A second opening connects the desk and reading chair to a small outdoor table." },
      ],
    },
    {
      title: "Guest floor",
      description: "The upper stair landing connects to the existing house. The guest room faces the garden and has a separate dressing area and bath.",
      notes: [
        { name: "Guest privacy", x: 0.502, y: 0.379,
          detail: "A door off the landing closes the bedroom suite from the hall and garden stair." },
        { name: "Garden edge", x: 0.612, y: 0.489,
          detail: "The bed backs onto a solid wall, leaving the long courtyard window unobstructed." },
      ],
    },
  ],
  'prairie': [
    {
      title: "Ground floor",
      description: "A two-sided brick hearth sets the library apart from the living room. A short cross hall leads to the garden wing and its three bedrooms.",
      notes: [
        { name: "A quieter corner", x: 0.177, y: 0.468,
          detail: "Bookcases, two reading chairs and the fireplace make a separate room without closing the route to the garden." },
        { name: "Screened arrival", x: 0.423, y: 0.659,
          detail: "A continuous planter stops at the entrance walk. A coat cupboard and seat are just inside the door." },
      ],
    },
  ],
  'cypress': [
    {
      title: "House and veranda",
      description: "Two slim wings share an enclosed garden. The office has an independent sliding screen and a sheltered route back to the house.",
      notes: [
        { name: "Garden office", x: 0.374, y: 0.237,
          detail: "The veranda runs past the studio door. Work can continue behind a closed screen while others cross the garden." },
        { name: "Bedroom privacy", x: 0.626, y: 0.584,
          detail: "The street entrance faces the dining space. The bedroom doors are around the corner, behind the planted court." },
      ],
    },
  ],
  'live-oak': [
    {
      title: "Ground floor",
      description: "The front hall separates the study and dining room. Behind them the kitchen and family room share a garden view, with a side entrance for groceries.",
      notes: [
        { name: "Formal rooms", x: 0.492, y: 0.522,
          detail: "The front rooms have equal widths. A pocket door closes the study and a wider opening leads to dinner." },
        { name: "Pantry shortcut", x: 0.732, y: 0.387,
          detail: "From the side entrance, turn into the pantry or continue straight to the kitchen without crossing the formal hall." },
      ],
    },
    {
      title: "Upper floor",
      description: "The central stair arrives between two pairs of bedrooms. Private baths serve the garden rooms, with a shared shower near the front bedrooms.",
      notes: [
        { name: "Shared morning routine", x: 0.506, y: 0.426,
          detail: "The front bedrooms share a shower room off the landing. Laundry is across the hall." },
        { name: "Garden suites", x: 0.789, y: 0.43,
          detail: "Each rear bedroom has a bath entered directly from the room, outside the shared corridor." },
      ],
    },
  ],
  'loft': [
    {
      title: "Main floor",
      description: "The mezzanine shelters the kitchen and bathroom. A sliding screen separates the sleeping alcove, while the studio and living areas share the factory windows.",
      notes: [
        { name: "Convertible alcove", x: 0.784, y: 0.295,
          detail: "A broad sliding partition conceals the bed from the dining table when clients visit." },
        { name: "Work and home", x: 0.801, y: 0.654,
          detail: "The workspace is beside the entrance and has a view through the tall windows, clear of the kitchen work triangle." },
      ],
    },
    {
      title: "Library mezzanine",
      description: "The library sits above the kitchen and bathroom. Shelves line the existing masonry wall, and a continuous guard faces the double-height room.",
      notes: [
        { name: "Reading edge", x: 0.282, y: 0.293,
          detail: "Two chairs face the tall window wall across the open space. The table is close to the shelving." },
        { name: "Open volume", x: 0.692, y: 0.405,
          detail: "The mezzanine stops before the steel window bays, preserving the full height of the central room." },
      ],
    },
  ],
  'clinic': [
    {
      title: "Clinic floor",
      description: "The canopy marks the patient entrance. A central staff corridor serves eight exam rooms in pairs, separate from the public waiting area.",
      notes: [
        { name: "Patient route", x: 0.62, y: 0.659,
          detail: "A side passage from reception leads to the exam hall. Waiting seats face planting on either side of the entrance." },
        { name: "Staff route", x: 0.47, y: 0.333,
          detail: "A second door in each exam room opens to the shared clinical work area. Supplies and handwashing are kept close to the exam bays." },
      ],
    },
    {
      title: "Administration",
      description: "The landing opens to a staff suite. Enclosed meeting rooms and private offices ring two work areas with their own break and copy spaces.",
      notes: [
        { name: "Confidential meetings", x: 0.671, y: 0.675,
          detail: "Enclosed rooms face the landing. Visitors can attend a meeting without passing the worktables." },
        { name: "Shared break area", x: 0.598, y: 0.187,
          detail: "The staff kitchen and dining table sit away from the offices, next to the rear windows." },
      ],
    },
  ],
  'lobby': [
    {
      title: "Lobby and garden",
      description: "Reception follows a walnut wall. The center stays open from the entry to the lifts, and two curved seating groups face the garden.",
      notes: [
        { name: "Bags and check-in", x: 0.268, y: 0.329,
          detail: "The luggage room opens behind reception. Bags can move from the desk to storage without crossing the guest queue." },
        { name: "Garden lounge", x: 0.659, y: 0.469,
          detail: "A pair of curved sofas forms smaller conversation areas. The concierge stays near the entrance with a direct view of the lifts." },
      ],
    },
  ],
};

const icon = path => `<svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
export const planIcon = icon('M3 3h18v18H3z M3 11h6m4 0h8M12 3v5m3 3v5m0 4v1');
const expand = icon('M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6');
const focusIcon = icon('M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z');
const download = icon('M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5');

// The thumbnail, accessible description, download and open viewer share a single selection.
export function mountPlan(section, design, sheets) {
  section.innerHTML = `
    <div class="plan-info">
      <p class="kicker"></p>
      <h2 id="plan-heading">Floor plan</h2>
      <div class="plan-levels" role="group" aria-label="Choose drawing"></div>
      <p class="plan-description" aria-live="polite"></p>
    </div>
    <figure class="plan-sheet">
      <button type="button" class="plan-preview" aria-haspopup="dialog">
        <img width="2000" height="1400" loading="lazy" alt="">
      </button>
      <figcaption><span>Concept only · Not to scale</span>
        <div class="plan-actions">
          <a class="plan-download" download>${download} Download SVG</a>
          <button type="button" class="plan-expand" aria-haspopup="dialog">${expand} Enlarge</button>
        </div>
      </figcaption>
    </figure>
    <div class="plan-notes" role="group" aria-label="Explore the design">
      <p class="credit">Explore the design</p>
      <div class="plan-points"></div>
    </div>
    <dialog class="plan-viewer" aria-labelledby="plan-title">
      <div class="plan-bar">
        <div class="plan-current">
          <strong id="plan-title"></strong>
          <select aria-label="Drawing"></select>
        </div>
        <div class="plan-tools">
          <button type="button" data-less aria-label="Zoom out">${icon('M5 12h14')}</button>
          <button type="button" data-fit aria-label="Fit drawing to screen">Fit</button>
          <button type="button" data-more aria-label="Zoom in">${icon('M5 12h14M12 5v14')}</button>
          <a download aria-label="Download current SVG">${download}</a>
          <button type="button" data-close autofocus aria-label="Close floor plan">${icon('M5 5l14 14M19 5 5 19')}</button>
        </div>
      </div>
      <div class="plan-window" tabindex="0" role="region" aria-label="Drawing. Scroll to move around when zoomed.">
        <div class="plan-canvas">
          <img alt="" draggable="false">
          <span class="plan-locator" aria-hidden="true" hidden></span>
        </div>
      </div>
      <div class="plan-explanation" aria-live="polite" hidden>
        <div><strong></strong><p></p></div>
        <button type="button" class="plan-next" aria-label="Show the next design note">Next note ${icon('M3 12h18m-7-7 7 7-7 7')}</button>
      </div>
    </dialog>`;

  const find = selector => section.querySelector(selector);
  const preview = find('.plan-preview');
  const image = find('.plan-preview img');
  const levels = find('.plan-levels');
  const dialog = find('dialog');
  const select = find('select');
  const stage = find('.plan-window');
  const drawing = find('.plan-window img');
  const notes = find('.plan-points');
  const caption = find('.plan-explanation');
  const marker = find('.plan-locator');
  let current = 0;
  let activeNote = null;
  find('.kicker').textContent = design.title;
  find('#plan-title').textContent = design.title;
  const buttons = sheets.map((sheet, i) => {
    select.add(new Option(sheet.title, i));
    const control = document.createElement(sheets.length > 1 ? 'button' : 'strong');
    control.textContent = sheet.title;
    if (sheets.length > 1) {
      control.type = 'button';
      control.addEventListener('click', () => choose(i));
    }
    levels.append(control);
    return control;
  });
  if (sheets.length === 1) {
    select.hidden = true;
    find('#plan-title').textContent += ' · ' + sheets[0].title;
  }
  select.addEventListener('change', () => choose(select.selectedIndex));

  function choose(index) {
    current = index;
    const sheet = sheets[index];
    const details = sheet.notes || [];
    find('.plan-notes').hidden = !details.length;
    notes.replaceChildren(...details.map((note, position) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-haspopup', 'dialog');
      button.innerHTML = `<span class="plan-number" aria-hidden="true"></span>
        <span><strong></strong><span class="plan-reason"></span></span>${focusIcon}`;
      button.querySelector('.plan-number').textContent = String(position + 1).padStart(2, '0');
      button.querySelector('strong').textContent = note.name;
      button.querySelector('.plan-reason').textContent = note.detail;
      button.addEventListener('click', () => showDrawing(position));
      return button;
    }));
    const file = design.id + (index ? '-' + (index + 1) : '') + '.svg';
    image.src = 'images/plans/' + file;
    image.alt = design.title + ' · ' + sheet.title + '. ' + sheet.description;
    preview.setAttribute('aria-label', 'Enlarge ' + image.alt);
    find('.plan-description').textContent = sheet.description;
    for (const link of section.querySelectorAll('a[download]')) {
      link.href = image.src;
      link.download = file;
    }
    select.selectedIndex = index;
    if (buttons.length > 1) {
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    }
    if (dialog.open) showDrawing();
  }

  // Preserve the center point while zooming. Native overflow supports touch and keyboard panning.
  let zoom = 1;
  const more = find('[data-more]');
  const less = find('[data-less]');
  function scale(value) {
    if (value <= 1) clearNote();
    const x = (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth;
    const y = (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight;
    zoom = Math.max(1, Math.min(value, 5));
    const fit = Math.min(stage.clientWidth, stage.clientHeight * 10 / 7);
    drawing.style.width = Math.floor(fit * zoom) + 'px';
    stage.scrollLeft = stage.scrollWidth * x - stage.clientWidth / 2;
    stage.scrollTop = stage.scrollHeight * y - stage.clientHeight / 2;
    less.disabled = zoom === 1;
    more.disabled = zoom === 5;
    stage.classList.toggle('is-zoomed', zoom > 1);
  }
  function clearNote() {
    activeNote = null;
    marker.hidden = true;
    caption.hidden = true;
  }

  function focusNote(index) {
    const note = sheets[current].notes[index];
    activeNote = index;
    caption.querySelector('strong').textContent = note.name;
    caption.querySelector('p').textContent = note.detail;
    find('.plan-next').hidden = sheets[current].notes.length < 2;
    caption.hidden = false;
    marker.hidden = false;
    marker.style.left = (note.x * 100) + '%';
    marker.style.top = (note.y * 100) + '%';
    // Let the caption take its space before fitting and centering the selected detail.
    scale(stage.clientWidth < 600 ? 4 : 2);
    stage.scrollLeft = drawing.offsetWidth * note.x - stage.clientWidth / 2;
    stage.scrollTop = drawing.offsetHeight * note.y - stage.clientHeight / 2;
  }
  find('.plan-next').addEventListener('click', () => {
    focusNote((activeNote + 1) % sheets[current].notes.length);
  });

  function showDrawing(noteIndex) {
    clearNote();
    drawing.width = 2000;
    drawing.height = 1400;
    drawing.src = image.src;
    drawing.alt = image.alt;
    if (!dialog.open) dialog.showModal();
    if (Number.isInteger(noteIndex)) {
      focusNote(noteIndex);
      return;
    }
    // Start closer on portrait phones. Fit always restores the whole sheet.
    scale(1);
    if (stage.clientWidth < 580 && stage.clientHeight > stage.clientWidth) scale(2);
  }
  preview.addEventListener('click', showDrawing);
  find('.plan-expand').addEventListener('click', showDrawing);
  find('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  more.addEventListener('click', () => scale(zoom + 1));
  less.addEventListener('click', () => scale(zoom - 1));
  find('[data-fit]').addEventListener('click', () => scale(1));
  window.addEventListener('resize', () => {
    if (!dialog.open) return;
    if (activeNote !== null) focusNote(activeNote);
    else scale(zoom);
  });
  stage.addEventListener('pointerdown', event => {
    if (zoom === 1 || event.pointerType !== 'mouse' || event.button !== 0) return;
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (!stage.hasPointerCapture(event.pointerId) || event.pointerType !== 'mouse') return;
    stage.scrollBy(-event.movementX, -event.movementY);
  });
  choose(0);
}
