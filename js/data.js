// Project types: illustrative homes and offices, not specific client projects.
// Order matters: the site model in explorer.js builds one model per entry, by index.
export const PROJECTS = [
  {
    name: 'Waterfront office building',
    short: 'Office building',
    sector: 'Offices',
    type: 'Mid-rise office',
    meta: '3–6 stories',
    building: 'office',
    summary:
      'A five-story office on the waterfront, with open floor plates around a concrete core, impact-rated glazing, and the ground floor raised above the design flood elevation. Architecture, structure and MEP delivered under one contract.',
    stats: [['Size, sq ft', '20k–60k'], ['Stories', '3–6'], ['Structure', 'Steel or concrete']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Single-family homes',
    short: 'Family homes',
    sector: 'Homes',
    type: 'Custom and spec homes',
    meta: '1–2 stories',
    building: 'home',
    summary:
      'Two-story family homes with concrete-block or wood-frame walls, hurricane straps from roof to foundation, impact windows, and high-efficiency air conditioning sized for South Florida humidity.',
    stats: [['Size, sq ft', '2k–4.5k'], ['Stories', '1–2'], ['Structure', 'CMU or wood frame']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Office campus and parking garage',
    short: 'Office campus',
    sector: 'Offices',
    type: 'Multi-building campus',
    meta: 'Campus and garage',
    summary:
      'Several office buildings around a landscaped courtyard, with a shared parking garage and a central plant that serves every building. Planned in phases, so the first building can open while the next is designed.',
    stats: [['Buildings', '2–4'], ['Stories', '4–6'], ['Parking', 'Structured garage']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Mixed-use apartments',
    short: 'Mixed-use',
    sector: 'Homes',
    type: 'Apartments over retail',
    meta: '5–8 stories',
    summary:
      'Apartments over ground-floor shops, on a concrete podium with parking. Every unit has its own high-efficiency air conditioning and a balcony, and the corridors, stairs and fire protection are laid out for the Florida Fire Prevention Code.',
    stats: [['Units', '40–200'], ['Stories', '5–8'], ['Structure', 'Concrete podium']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Waterfront townhomes',
    short: 'Townhomes',
    sector: 'Homes',
    type: 'Townhomes on a flood-zone site',
    meta: '3 stories',
    summary:
      'Three-story townhomes on a waterfront lot, raised above the design flood elevation on a pile-supported slab, with parking below and roof decks facing the water.',
    stats: [['Stories', '3'], ['Flood design', 'Above DFE'], ['Foundation', 'Piles and grade beams']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Low-rise office building',
    short: 'Low-rise office',
    sector: 'Offices',
    type: 'Two- to four-story office',
    meta: '2–4 stories',
    summary:
      'A four-story office with exposed structure and large windows. The frame can be concrete, steel or mass timber, chosen on cost, schedule and fire rating, with shading and glazing tuned to cut the cooling load.',
    stats: [['Size, sq ft', '10k–40k'], ['Stories', '2–4'], ['Structure', 'Concrete, steel or timber']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Custom residence',
    short: 'Custom residence',
    sector: 'Homes',
    type: 'Architect-designed home',
    meta: 'One of a kind',
    summary:
      'A one-of-a-kind home with a long steel cantilever over the water, a green roof and a pool terrace. Every opening is impact-rated, and the structure is designed for wind uplift and lateral loads from the roof down.',
    stats: [['Size, sq ft', '3.5k–8k'], ['Cantilever', 'Steel beams'], ['Openings', 'Impact-rated']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Renovation and change of use',
    short: 'Renovation',
    sector: 'Offices',
    type: 'Existing building conversion',
    meta: 'Existing building',
    summary:
      'Converting an older masonry building into offices: structural repairs, a rooftop addition, new impact-rated openings, all-new MEP, and accessibility upgrades to current code.',
    stats: [['Starts with', 'Measured drawings'], ['Code path', 'FBC Existing Building'], ['Scope', 'Structure, MEP, access']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
];

// Example buildings for the Building design viewer (js/bim.js). Keys match the viewer's layer names.
export const BUILDINGS = {
  home: {
    name: 'Cantilever house',
    type: 'Two-story family home',
    facts: [['Floor area', '2,400 sq ft'], ['Structure', 'Wood frame + steel'], ['Design wind', '175 mph']],
    arch: {
      text: 'Two stacked volumes: a dark-clad ground floor that opens onto the garden, and a white upper floor that cantilevers 13 ft over the terrace. A planted roof covers the one-story wing, and every window and door is impact-rated.',
      specs: [['Windows', 'Impact-rated, low-e'], ['Walls', 'R-13 insulation, stucco and cladding'], ['Roof', 'Membrane and green roof']],
    },
    struct: {
      text: 'Wood-framed walls with structural sheathing on a slab-on-grade, tied down with continuous straps from the roof to the foundation. Two steel beams run through the upper floor to carry the 13 ft cantilever back to the main bearing wall.',
      specs: [['Walls', '2×6 studs @ 16 in. o.c.'], ['Floors', '11⅞ in. I-joists @ 16 in. o.c.'], ['Cantilever', '2 × W10×22 steel beams'], ['Lateral', 'Plywood shear walls, hold-downs']],
    },
    mep: {
      text: 'A ducted heat pump with a dedicated dehumidifier handles cooling, heating and fresh air. A heat-pump water heater and an 8.4 kW rooftop solar array cut the energy bill, and a transfer switch is ready for a standby generator.',
      specs: [['Cooling and heating', '3-ton variable-speed heat pump'], ['Ventilation', 'ERV and dehumidifier'], ['Hot water', '80 gal heat-pump heater'], ['Electrical', '200 A service, 8.4 kW PV, EV charger']],
    },
  },
  office: {
    name: 'Waterfront office',
    type: 'Five-story office building',
    facts: [['Floor area', '32,000 sq ft'], ['Stories', '5'], ['Column grid', '24 × 21 ft']],
    arch: {
      text: 'Open floor plates wrap a central core, so every desk sits within 23 ft of a window. An impact-rated curtain wall with fritted spandrels, a glazed lobby set above the flood elevation, and a roof terrace for staff.',
      specs: [['Floor plate', '6,450 sq ft'], ['Floor to floor', '13 ft (offices)'], ['Facade', 'Impact-rated curtain wall, low-e'], ['Target', 'LEED Gold']],
    },
    struct: {
      text: 'Composite steel floors on a 24 × 21 ft column grid. A reinforced concrete core carries the hurricane wind loads, and the frame sits on auger-cast piles.',
      specs: [['Floors', '5½ in. slab on metal deck'], ['Beams', 'A992 wide-flange steel'], ['Lateral', '12 in. concrete core walls'], ['Design wind', '175 mph, Risk Category II']],
    },
    mep: {
      text: 'Two rooftop air handlers feed a variable-air-volume loop on every floor through shafts beside the core, and outdoor air is dried before it reaches the offices. The building is fully sprinklered, with electrical and plumbing risers stacked in the core.',
      specs: [['HVAC', 'DOAS + VAV, air-cooled chiller'], ['Fire protection', 'Wet sprinklers, NFPA 13'], ['Electrical', '1,600 A service, generator, PV'], ['Plumbing', 'Low-flow fixtures, rainwater reuse']],
    },
  },
};

// Recent work: real projects from public county permit records, newest permit first.
// Client names, addresses and locations are left out on purpose.
// Photos: only a real photo of the permitted building itself (the firm's own photos, or the county
// property appraiser's photo for that parcel). Save it as images/work/<id>.jpg, about 1200 px wide, then set
//   photo: 'images/work/<id>.jpg', photoCredit: 'Photo: OPJR Architect'
// and optionally `alt`. No owner names, addresses or places in the file name, alt text or credit.
// With photo: null the card shows text only. Never use a listing, Street View or stock image.
export const RECENT = [
  {
    id: 'r2026-home-carport', year: '2026', wide: true, photo: null,
    name: 'New single-family home and carport',
    meta: 'Building permit issued November 2026, electrical and plumbing permits in December.',
    size: 6500, by: 'Architect on permit: Orlando Perez Jr.', status: 'In construction', done: false,
  },
  {
    id: 'r2025-5935', year: '2025', photo: null,
    name: 'New single-family home',
    meta: 'Flat roof, windows and garage door, A/C and ventilation.',
    size: 5935, by: 'Architect on permit: OPJR Architect, LLC', status: 'Completed Apr 2026', done: true,
  },
  {
    id: 'r2025-nextgen', year: '2025', photo: null,
    name: 'Next Generation living unit addition',
    meta: 'Addition to an existing home: tile roof, new windows, A/C, plumbing and electrical.',
    size: 789, by: 'Architect on permit: OPJR Architect, LLC', status: 'Completed Apr 2026', done: true,
  },
  {
    id: 'r2025-2977', year: '2025', photo: null,
    name: 'New single-family home',
    meta: 'Shingle roof, garage door, A/C and ventilation.',
    size: 2977, by: 'Architect on permit: Orlando Perez Jr.', status: 'Completed Oct 2026', done: true,
  },
  {
    id: 'r2024-7030', year: '2024', photo: null,
    name: 'New single-family home',
    meta: 'Tile roof, windows and garage door.',
    size: 7030, by: 'Architect on permit: OPJR Architect, LLC', status: 'Completed Jul 2026', done: true,
  },
  {
    id: 'r2024-3812', year: '2024', photo: null,
    name: 'New single-family home',
    meta: 'Flat roof with waterproofing, windows and doors, garage door, A/C and ventilation.',
    size: 3812, by: 'Architect on permit: OPJR Architect, LLC', status: 'Completed Jul 2025', done: true,
  },
  {
    id: 'r2024-1700', year: '2024', photo: null,
    name: 'New single-family home',
    meta: 'Metal roof, windows, A/C and ventilation.',
    size: 1700, by: 'Architect on permit: OPJR Architect, LLC', status: 'Completed Dec 2024', done: true,
  },
  {
    id: 'r2022-2150', year: '2022', photo: null,
    name: 'New single-family home',
    meta: 'Pitched roof, windows and doors, ducted A/C.',
    size: 2150, by: 'Architect on permit: Orlando Perez Jr.', status: 'Completed May 2023', done: true,
  },
  {
    id: 'r2020-2217', year: '2020', photo: null,
    name: 'New single-family home',
    meta: 'Pitched roof, windows, new A/C and ductwork.',
    size: 2217, by: 'Architect on permit: Orlando Perez Jr.', status: 'Completed Aug 2021', done: true,
  },
  {
    id: 'r2012-elevated', year: '2012', wide: true, photo: null,
    name: 'Elevated home in flood zone AE',
    meta: 'Living floor raised above base flood elevation over an open ground-level breezeway, with a wraparound terrace and a 2,325 sq ft rooftop deck. Storage-only enclosure below the flood level, impact-resistant glass.',
    size: 1507, sizeNote: 'under A/C', by: 'Site plan by Orlando Perez Jr. (Revision A)', status: 'Completed Aug 2013', done: true,
  },
];
