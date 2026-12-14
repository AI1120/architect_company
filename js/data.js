// Project portfolio: homes and offices. Order matters: the site model in explorer.js builds one model per entry, by index.
export const PROJECTS = [
  {
    name: 'Harborview Office',
    short: 'Harborview',
    sector: 'Offices',
    type: 'Five-storey office building',
    year: '2025',
    value: '$84M',
    status: 'Completed',
    building: 'office',
    summary:
      'A five-storey office on the waterfront, with open floor plates around a concrete core. We delivered the architecture, structure and MEP systems under one contract.',
    stats: [['Floor area', '3,000 m²'], ['Storeys', '5'], ['Energy vs code', '−38%']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Cedar Terrace Homes',
    short: 'Cedar Terrace',
    sector: 'Homes',
    type: 'Net-zero housing community',
    year: '2024',
    value: '$31M',
    status: 'Completed',
    building: 'home',
    summary:
      'Fourteen family homes on a west-bank hillside. Each has a timber frame designed for seismic loads, a heat pump and rooftop solar, and produces as much energy as it uses over a year.',
    stats: [['Homes', '14'], ['Typical home', '225 m²'], ['Solar per home', '8.4 kW']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Ridgeline Corporate Campus',
    short: 'Ridgeline Campus',
    sector: 'Offices',
    type: 'Three-building headquarters campus',
    year: '2023',
    value: '$142M',
    status: 'Completed',
    summary:
      'Three six-storey office buildings around a landscaped courtyard, with a shared parking structure and a central plant that heats and cools all three with ground-source heat pumps.',
    stats: [['Floor area', '54,000 m²'], ['Buildings', '3'], ['Parking', '900 spaces']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Southshore Apartments',
    short: 'Southshore',
    sector: 'Homes',
    type: 'Eight-storey mixed-use apartments',
    year: '2025',
    value: '$68M',
    status: 'Completed',
    summary:
      'A 160-unit apartment building over ground-floor shops. Five storeys of light-frame timber sit on a three-storey concrete podium, and every apartment has its own heat pump and balcony.',
    stats: [['Apartments', '160'], ['Storeys', '8'], ['Retail', '1,800 m²']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Aurelia Waterfront Townhomes',
    short: 'Aurelia Townhomes',
    sector: 'Homes',
    type: 'Waterfront townhouses and marina',
    year: '2026',
    value: '$54M',
    status: 'In construction',
    summary:
      'Forty-eight three-storey townhouses on a former container yard, raised above flood level on a piled slab, with roof decks facing the harbor and a 60-berth marina.',
    stats: [['Townhomes', '48'], ['Storeys', '3'], ['Flood freeboard', '1.2 m']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Westvale Timber Office',
    short: 'Westvale Timber',
    sector: 'Offices',
    type: 'Mass-timber office building',
    year: '2024',
    value: '$46M',
    status: 'Completed',
    summary:
      'A four-storey office built from cross-laminated timber floors on glulam columns and beams. The timber is left exposed inside, and the structure stores about 2,400 t of CO₂.',
    stats: [['Floor area', '8,400 m²'], ['Storeys', '4'], ['Carbon stored', '2,400 t']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Kellner Hill Residence',
    short: 'Kellner Hill',
    sector: 'Homes',
    type: 'Custom hillside home',
    year: '2023',
    value: '$6.8M',
    status: 'Completed',
    summary:
      'A family home stepped into a steep site above Kellner Lake, with a 7 m steel cantilever over the slope, a green roof and a ground-source heat pump.',
    stats: [['Floor area', '480 m²'], ['Cantilever', '7 m'], ['Energy use', '28 kWh/m²·yr']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
  {
    name: 'Union Block Retrofit',
    short: 'Union Block',
    sector: 'Offices',
    type: 'Seismic retrofit and office conversion',
    year: '2022',
    value: '$38M',
    status: 'Completed',
    summary:
      'Converted a 1924 brick warehouse into offices. New steel braced frames bring it up to current seismic code, a glass rooftop addition adds a floor, and all-new MEP replaced the original steam heat.',
    stats: [['Originally built', '1924'], ['Floor area', '9,600 m²'], ['Braced frames', '24']],
    scope: ['Architectural', 'Structural', 'MEP'],
  },
];

// Example buildings for the Building design viewer (js/bim.js). Keys match the viewer's layer names.
export const BUILDINGS = {
  home: {
    name: 'Cedar Terrace, Type B home',
    type: 'Two-storey family home',
    facts: [['Floor area', '225 m²'], ['Structure', 'Timber frame + steel'], ['Energy', 'Net zero']],
    arch: {
      text: 'Two stacked volumes: a dark-clad ground floor that opens onto the garden, and a white upper floor that cantilevers 4 m over the terrace. A planted roof covers the single-storey wing.',
      specs: [['Windows', 'Triple glazed, U 0.8 W/m²K'], ['Walls', 'U 0.18 W/m²K'], ['Roof', 'Membrane and green roof']],
    },
    struct: {
      text: 'Platform-framed timber walls at 400 mm centres on a slab-on-grade. Two steel beams run through the upper floor to carry the 4 m cantilever back to the main bearing wall.',
      specs: [['Walls', '38 × 140 mm studs @ 400 mm'], ['Floors', '300 mm I-joists @ 400 mm'], ['Cantilever', '2 × W250×33 steel beams'], ['Lateral', 'Plywood shear walls']],
    },
    mep: {
      text: 'An air-source heat pump with an energy-recovery ventilator handles heating, cooling and fresh air. A heat-pump water heater and an 8.4 kW rooftop array cover the home’s annual energy use.',
      specs: [['Heating and cooling', '10.5 kW heat pump'], ['Ventilation', 'ERV, 75% heat recovery'], ['Hot water', '300 L heat-pump heater'], ['Electrical', '200 A service, 8.4 kW PV, EV charger']],
    },
  },
  office: {
    name: 'Harborview Office',
    type: 'Five-storey office building',
    facts: [['Floor area', '3,000 m²'], ['Storeys', '5'], ['Column grid', '7.25 × 6.33 m']],
    arch: {
      text: 'Open floor plates wrap a central core, so every desk sits within 7 m of a window. A unitised curtain wall with fritted spandrels, a glazed lobby and a roof terrace for staff.',
      specs: [['Floor plate', '600 m²'], ['Floor to floor', '4.0 m'], ['Facade', 'Unitised curtain wall, low-e'], ['Target', 'LEED Gold']],
    },
    struct: {
      text: 'Composite steel floors on a 7.25 × 6.33 m column grid. A reinforced concrete core carries wind and seismic loads, and the frame sits on drilled piles.',
      specs: [['Floors', '140 mm slab on metal deck'], ['Beams', 'W-shapes, 350W steel'], ['Lateral', '300 mm concrete core walls'], ['Live load', '2.4 kPa + 1.0 kPa partitions']],
    },
    mep: {
      text: 'Two rooftop air handlers feed a variable-air-volume loop on every floor through shafts beside the core. The building is fully sprinklered, with electrical and plumbing risers stacked in the core.',
      specs: [['HVAC', 'DOAS + VAV, heat-recovery chiller'], ['Fire protection', 'Wet sprinklers, NFPA 13'], ['Electrical', '1,600 A service, generator, 6.4 kW PV'], ['Plumbing', 'Low-flow fixtures, rainwater reuse']],
    },
  },
};
