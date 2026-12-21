// Illustrated proposals are kept separate from the permit records in data.js.
export const designs = [
  {
    id: 'bay-house', title: 'Bayside House', category: 'Residential', type: 'home', model: 6,
    area: '3,640 sq ft', site: 'A bayfront garden', program: 'Four bedrooms, open living space and a pool terrace', drawing: 'Sliding door and pool terrace section',
    alt: 'A pool and garden beside a two-story house with timber screens at dusk',
    brief: 'Open a family home to the water while keeping its most private rooms out of sight from the terrace.',
    plan: 'The kitchen and living room share a long opening onto a covered terrace. Upstairs, the bedrooms sit behind a screen that frames views through the palms. A deep overhang shades the ground floor and gives the family a sheltered place to eat.',
    detail: 'Set the sliding door tracks, terrace drainage and interior finish levels together in a single section. That detail makes the threshold easy to cross and gives water a route away from the room.',
    materials: ['Pale concrete', 'Vertical timber fins', 'Bronze window frames'],
    style: 'Tropical modern', focus: 'Shade and privacy', feature: 'Deep cantilevers', ideal: 'An open living area looking out to a pool or garden.', question: 'Which rooms need privacy when the terrace is in use?'
  },
  {
    id: 'office-cover', title: 'Grove Offices', category: 'Commercial', type: 'office', model: 0, second: 'office',
    area: '31,500 sq ft', site: 'A commercial corner lot', program: 'Five office floors, a shared lobby and flexible tenant suites', drawing: 'Facade module and ceiling grid',
    alt: 'A glazed office building with tall stone fins on a palm-lined street',
    brief: 'Give a corner office building a recognizable entrance while keeping the upper floors flexible for different tenants.',
    plan: 'A recessed lobby and a broad canopy make the front door easy to find. Above it, the facade follows a repeating module so partitions can move without cutting across the middle of a window. A compact service core leaves the corners open.',
    detail: 'Test the depth of the fins against the sun on each elevation, and compare their spacing with the ceiling grid and perimeter air supply before setting the facade module.',
    materials: ['Limestone', 'Bronze aluminum', 'Clear glazing']
  },
  {
    id: 'dining-cover', title: 'Arches Dining Room', category: 'Interiors', type: 'buildout', second: 'dining',
    area: '2,650 sq ft', site: 'A restaurant facing a garden court', program: 'Dining room, service bar, banquettes and a kitchen pass', drawing: 'Seating and reflected ceiling plans',
    alt: 'An oak bar and dining tables in a sequence of warm plaster arches',
    brief: 'Create an intimate dining room that gives the service team a clear path between tables, kitchen and bar.',
    plan: 'A sequence of arches divides the long room into smaller dining areas. The banquette holds one edge and a central aisle serves the tables. The courtyard draws daylight into the back of the space.',
    detail: 'Overlay seating, lighting, diffusers and sprinkler locations on the same ceiling plan. Check the bar equipment against the plumbing and power layouts before the millwork is drawn.',
    materials: ['Clay plaster', 'Fluted oak', 'Travertine']
  },
  {
    id: 'courtyard', title: 'Garden Court', category: 'Residential', type: 'home', model: 1,
    area: '3,250 sq ft', site: 'A compact city lot', program: 'Three bedrooms, a shaded arcade and a planted court', drawing: 'Courtyard grading and roof drainage plan',
    alt: 'Sunlit courtyard and colonnade with a tiled roof and flowering vines',
    brief: 'Give a street-facing home an outdoor room that feels private without relying on a tall perimeter wall.',
    plan: 'The house turns inward to a planted court. A covered walk connects the kitchen to the guest rooms and gives the owner a choice of shaded or open-air routes. The street facade stays quiet.',
    detail: 'Study where roof valleys drain in relation to the courtyard paving. Keep the walking route clear of downspouts and reserve space for planting beside the arcade.',
    materials: ['Cream stucco', 'Barrel tile', 'Limestone'],
    style: 'Mediterranean', focus: 'A private garden', feature: 'Arched loggias', ideal: 'Rooms gathered around a sheltered outdoor dining space.', question: 'How much of the garden should be visible from the street?'
  },
  {
    id: 'midcentury', title: 'Screen House', category: 'Renovation', type: 'addition', model: 1,
    area: '1,890 sq ft', site: 'An existing single-story house', program: 'Entrance court, updated living area and kitchen', drawing: 'Existing and proposed framing sections',
    alt: 'A low midcentury home with a breezeblock wall and timber entry door',
    brief: 'Update the entrance and living spaces of a low, single-story home while keeping its original proportions.',
    plan: 'A perforated masonry screen creates a small arrival court beside the front door. Inside, fewer partitions let the living room borrow daylight from the garden. New cabinets and window heads line up with the existing roof edge.',
    detail: 'Document the roof framing and bearing lines before widening an opening. Compare the depth needed for reinforcement with the existing ceiling height and air ducts.',
    materials: ['Breeze block', 'Teak', 'Terrazzo'],
    style: 'Midcentury', focus: 'Preserving character', feature: 'Low rooflines', ideal: 'A light, single-level plan that builds on an existing home.', question: 'Which original features are worth keeping or restoring?'
  },
  {
    id: 'keys', title: 'Porch House', category: 'Residential', type: 'home', model: 1,
    area: '2,280 sq ft', site: 'A coastal site', program: 'Three bedrooms, a raised porch and covered parking', drawing: 'Entry stair and elevated floor section',
    alt: 'Raised coastal home with stairs, white railings and a broad porch',
    brief: 'Make the entrance and daily routines feel natural in a coastal home with an elevated living floor.',
    plan: 'The stair lands on a covered porch that wraps the main living rooms. A shaded breezeway stays open at ground level. The upper plan groups kitchen and laundry near the service route to simplify carrying groceries and equipment.',
    detail: 'Begin with a survey and site-specific elevation information. Locate the stair landings, equipment platforms and utility risers in section before finalizing the exterior.',
    materials: ['Painted siding', 'Metal roofing', 'Timber decking'],
    style: 'Coastal', focus: 'Elevated living', feature: 'Wraparound porches', ideal: 'A raised floor with outdoor living on the same level.', question: 'How will you move from parking to the living floor every day?'
  },
  {
    id: 'townhomes', title: 'Palm Row', category: 'Multifamily', type: 'multifamily', model: 4,
    area: '10,800 sq ft total', site: 'A narrow urban block', program: 'Six attached homes with individual entry courts and balconies', drawing: 'Party wall and utility shaft plans',
    alt: 'Contemporary townhomes with individual balconies and shaded entries',
    brief: 'Give a row of attached homes distinct front doors and usable private outdoor space within a compact footprint.',
    plan: 'Recessed entries break down the long facade. Stairs and service rooms line the shared walls, keeping windows and balconies free for living spaces. Offsetting balcony openings limits direct views between neighbors.',
    detail: 'Compare the unit plans floor by floor. Align shafts, separate party walls from plumbing runs and plan how each resident reaches the street.',
    materials: ['Sand stucco', 'Metal railings', 'Timber soffits'],
    style: 'Contemporary', focus: 'Compact lots', feature: 'Recessed balconies', ideal: 'A narrow site where daylight and privacy both matter.', question: 'Where would a small, private terrace be most useful?'
  },
  {
    id: 'kitchen', title: 'The Garden Kitchen', category: 'Interiors', type: 'addition',
    area: '380 sq ft', site: 'A garden-facing renovation', program: 'Kitchen island, pantry wall and terrace opening', drawing: 'Island services and opening elevation',
    alt: 'Oak kitchen, stone island and wide opening to a tropical garden',
    brief: 'Connect an existing kitchen to the garden while preserving storage, work surfaces and a comfortable path through the room.',
    plan: 'Tall units sit along one side so the island faces the terrace. The opening frames a view of planting from the breakfast counter. A clear route past the stools keeps people out of the main cooking zone.',
    detail: 'Confirm the bearing wall, hood exhaust route, outlet positions and garden threshold before fixing the cabinet and appliance dimensions.',
    materials: ['Oak veneer', 'Honed stone', 'Terrazzo']
  },
  {
    id: 'oak-porch', title: 'Longleaf Cottage', category: 'Residential', type: 'home', model: 1,
    alt: 'White cottage under live oaks with a silver roof, high windows and a screened front porch',
    area: '1,620 sq ft', site: 'Pine flatwoods', program: 'Two bedrooms, a reading loft and a screened porch',
    brief: 'Make the front porch the room everyone reaches for at the end of a hot day.',
    plan: 'A path between the oaks leads directly to a screened porch. A pair of doors connects the outdoor table to the kitchen. Bedrooms sit at the quieter end of the house, with a compact loft overlooking the living room.',
    detail: 'A row of high windows brings daylight over the deep porch roof. A section through the eave shows the opening handles, the screen head and the path of rainwater between the two roofs.',
    drawing: 'Porch and clerestory section',
    materials: ['Painted lap siding', 'Standing-seam metal', 'Screen mesh'],
    style: 'Florida vernacular', focus: 'Living outdoors', feature: 'Screened porches',
    ideal: 'Deep porches turn the edge of a compact house into usable living space. High windows carry daylight past the shaded roofline.',
    question: 'Would you use the porch more for meals, reading or welcoming neighbors?'
  },
  {
    id: 'coral-corner', title: 'Coral Corner', category: 'Multifamily', type: 'multifamily', model: 3,
    alt: 'Ivory Art Deco apartment building with curved corners, teal sunshades and coral entrance fins',
    area: '9,600 sq ft', site: 'A beach district corner', program: 'Six apartments over three floors and a shared entrance hall',
    brief: 'Repair a distinctive corner facade while giving the apartments brighter living rooms and more storage.',
    plan: 'Each pair of apartments shares a landing. Living rooms follow the curve of the corner windows. Kitchens and bathrooms line the center of the plan so the bedrooms can face the quieter side street.',
    detail: 'Survey the existing window openings bay by bay. A full-size corner detail compares frame widths, the return of the projecting sunshade and the original bands of colored stucco.',
    drawing: 'Corner window and sunshade elevation',
    materials: ['Ivory stucco', 'Colored concrete', 'Metal window frames'],
    style: 'Art Deco', focus: 'A distinctive entrance', feature: 'Stepped forms and curved corners',
    ideal: 'Strong horizontal bands frame the windows. A contrasting vertical element draws the eye to the entrance and gives a compact street facade a clear center.',
    question: 'Which original details should stand out when someone approaches from the corner?'
  },
  {
    id: 'bungalow', title: 'Fern Street Bungalow', category: 'Renovation', type: 'addition', model: 1,
    alt: 'Sage green bungalow with a low gable, exposed rafters and stone porch piers',
    area: '460 sq ft addition', site: 'A tree-lined neighborhood lot', program: 'Expanded kitchen, breakfast alcove and laundry room',
    brief: 'Give a small bungalow a generous family kitchen without changing the view from the street.',
    plan: 'A short addition extends the dining room toward the garden. A new breakfast bench occupies the sunny corner while laundry and pantry cabinets fit along the existing service wall. The front parlor and porch stay intact.',
    detail: 'Measure the old floor levels before fixing the new sill heights. A roof study keeps the addition below the original ridge and shows where new rafters meet the existing eave.',
    drawing: 'Existing and proposed roof plans',
    materials: ['Painted wood siding', 'Fieldstone', 'White oak'],
    style: 'Craftsman', focus: 'Small-scale additions', feature: 'Low gables and tapered posts',
    ideal: 'The porch sets the scale for the rest of the house. Deep trim, exposed rafter tails and built-in furniture make small rooms feel carefully finished.',
    question: 'Which built-ins or pieces of woodwork would you like to keep?'
  },
  {
    id: 'island-gallery', title: 'Palm Gallery House', category: 'Residential', type: 'home', model: 6,
    alt: 'Two-story garden house with sage shutters, white gallery columns and a narrow pool',
    area: '3,850 sq ft', site: 'A deep garden lot', program: 'Four bedrooms, two shaded galleries and a pool terrace',
    brief: 'Keep a pool terrace active throughout the day while giving upstairs bedrooms a private outdoor retreat.',
    plan: 'Living and dining rooms open along the ground-floor gallery. The kitchen sits at the end nearest the outdoor table. Upstairs, bedroom doors are set back from the railing so the gallery doubles as a quiet reading porch.',
    detail: 'Draw the upper gallery edge in section to coordinate the door sill, waterproofing, railing anchors and rainwater outlet above the lower seating area.',
    drawing: 'Stacked gallery and balcony edge section',
    materials: ['Lime stucco', 'Louvered shutters', 'Coral stone paving'],
    style: 'British West Indies', focus: 'Shaded upper floors', feature: 'Stacked verandas',
    ideal: 'A broad hipped roof shelters outdoor galleries on two floors. Slender posts keep garden views open, while shutters filter direct light near bedrooms.',
    question: 'Which bedrooms should share a balcony, and which should have a private one?'
  },
  {
    id: 'meadow', title: 'Meadow Link House', category: 'Residential', type: 'home', model: 6,
    alt: 'Two white gabled wings joined by a lower glazed passage beside meadow grass',
    area: '2,760 sq ft', site: 'Open pasture at the edge of town', program: 'Three bedrooms, a vaulted great room and a guest studio',
    brief: 'Create a gathering space for a large family and a separate place for guests to work or sleep.',
    plan: 'A double-height living room anchors the larger gable. The smaller wing contains a guest studio with its own garden door. A glazed passage links the two and gives visitors a sheltered view across the meadow.',
    detail: 'The passage has a lower roof than either gable. A connection detail reserves space for flashing, a gutter and a clear route for runoff away from the doors.',
    drawing: 'Glazed link and roof junction',
    materials: ['Board-and-batten siding', 'Charcoal metal roof', 'Exposed timber'],
    style: 'Modern farmhouse', focus: 'Independent guest space', feature: 'Connected gabled wings',
    ideal: 'Simple roof shapes give each wing a distinct purpose. A lower link can separate noisy shared rooms from bedrooms without a long interior corridor.',
    question: 'Would the second wing work best as a guest suite, a workshop or an office?'
  },
  {
    id: 'tile-court', title: 'Azulejo House', category: 'Renovation', type: 'addition', model: 1,
    alt: 'Cream plaster entrance with an arched timber door, patterned tile steps and an iron balcony',
    area: '720 sq ft addition', site: 'An established walled garden', program: 'Guest suite, study and garden stair',
    brief: 'Add a guest suite to a courtyard home while keeping its original arched doorway as the main entrance.',
    plan: 'A side wing follows the edge of the garden. A new study borrows light from the courtyard, and the guest room above looks back across the clay roofs. The existing front hall connects both levels.',
    detail: 'A measured elevation records arch profiles, tile courses and balcony heights. The new windows pick up the existing sill line while a shallow recess marks the junction between old and new.',
    drawing: 'Courtyard elevation and opening schedule',
    materials: ['Hand-troweled plaster', 'Clay roof tile', 'Forged iron'],
    style: 'Spanish Colonial Revival', focus: 'Historic character', feature: 'Recessed arches and tilework',
    ideal: 'Deep openings cast strong shadows across smooth plaster walls. Decorative tile and ironwork can concentrate detail at a doorway, stair or balcony.',
    question: 'Is there an existing arch, tile pattern or courtyard wall that should guide the addition?'
  },
  {
    id: 'prairie', title: 'Hearth House', category: 'Residential', type: 'home', model: 6,
    alt: 'Single-story brick house with broad roof overhangs and continuous bands of windows',
    area: '3,120 sq ft', site: 'A wide lot under mature oaks', program: 'Three bedrooms, a library and a garden room',
    brief: 'Give a single-story home a long view through the trees while keeping the street side private.',
    plan: 'A central brick hearth divides the library from the living room without closing either off. Bedrooms extend along a low garden wing. A continuous planter screens the entry walk from the front windows.',
    detail: 'A section through the roof edge tests how far the eaves can project while keeping the ceiling line clear of framing and allowing light into the library.',
    drawing: 'Deep eave and ribbon window section',
    materials: ['Buff brick', 'Limestone bands', 'Cedar soffits'],
    style: 'Prairie', focus: 'One-level living', feature: 'Horizontal rooflines',
    ideal: 'Low, broad roofs and long banks of windows follow the landscape. Shared rooms flow around a central hearth rather than a corridor.',
    question: 'Which view would you like to follow from one room to the next?'
  },
  {
    id: 'cypress', title: 'Cypress Court', category: 'Residential', type: 'home', model: 6,
    alt: 'Cypress screens and sliding glass walls facing a sheltered garden with limestone boulders',
    area: '2,140 sq ft', site: 'A narrow infill lot', program: 'Two bedrooms, a garden workspace and a covered veranda',
    brief: 'Bring a quiet garden into view from nearly every room on a site enclosed by neighbors.',
    plan: 'Two narrow wings face an inner garden. A timber veranda links the living room to a small workspace. Sliding panels close the office during meetings while leaving a clear walking route to the bedroom wing.',
    detail: 'A large-scale sill detail aligns the sliding glass track with the veranda. A removable decking strip gives access to the drainage channel and keeps regular maintenance simple.',
    drawing: 'Sliding panel and veranda threshold',
    materials: ['Cypress battens', 'Dark metal trim', 'Limestone'],
    style: 'Japanese modern', focus: 'Quiet internal views', feature: 'Sliding screens and verandas',
    ideal: 'Simple timber frames divide the view into smaller scenes. A continuous covered edge lets indoor rooms look into the same garden from different angles.',
    question: 'Where would a view of one carefully framed tree make the biggest difference to your day?'
  },
  {
    id: 'live-oak', title: 'Live Oak House', category: 'Residential', type: 'home', model: 1,
    alt: 'Symmetrical brick house with a white portico and sash windows framed by live oaks',
    area: '4,260 sq ft', site: 'A shaded lot with a long approach', program: 'Four bedrooms, formal dining, a study and a rear family room',
    brief: 'Give formal rooms a clear place near the front door while keeping family life centered on the back garden.',
    plan: 'A stair hall separates a study and dining room of equal width. At the back, the hall opens to a kitchen and family room across the full width of the house. A side passage connects the driveway to the pantry.',
    detail: 'Align the upper and lower windows on a measured facade grid, then test the stair landing and cabinetry against that grid from inside the house.',
    drawing: 'Front elevation and stair section',
    materials: ['Handmade brick', 'Painted millwork', 'Stone lintels'],
    style: 'Georgian Revival', focus: 'Formal entertaining', feature: 'Symmetrical window bays',
    ideal: 'A central entrance and evenly spaced windows establish an orderly front elevation. The rear rooms can open up to a more informal garden plan.',
    question: 'Which rooms should visitors reach without passing through family spaces?'
  },
  {
    id: 'loft', title: 'Foundry Loft', category: 'Renovation', type: 'buildout', model: 7,
    alt: 'Loft with exposed steel trusses, brick walls, tall factory windows and an oak mezzanine',
    area: '2,340 sq ft', site: 'A warehouse conversion', program: 'Live-work loft, kitchen and a mezzanine library',
    brief: 'Turn a former workshop into a home while keeping the full height and rhythm of the old roof visible.',
    plan: 'A freestanding mezzanine occupies the solid wall opposite the windows. The kitchen and storage fit underneath. Living and dining areas share the tall space beside the original factory glazing.',
    detail: 'Plot the existing truss seats and slab levels before placing new columns. Route ducts along the service wall to keep the open bays clear and show the stair headroom in section.',
    drawing: 'Mezzanine section and service routes',
    materials: ['Reclaimed brick', 'Blackened steel', 'Polished concrete'],
    style: 'Industrial loft', focus: 'Adapting an existing shell', feature: 'Exposed trusses and tall windows',
    ideal: 'A mezzanine or freestanding room creates smaller areas inside a tall open shell. The original columns and roof trusses remain visible from the main living space.',
    question: 'Which parts of the original building would you want to see every day?'
  },
  {
    id: 'clinic', title: 'Palm Avenue Clinic', category: 'Commercial', type: 'office', model: 5,
    alt: 'Two-story clinic with rounded concrete fins and a timber-lined drop-off canopy',
    area: '14,800 sq ft', site: 'A neighborhood corner on a busy avenue', program: 'Eight exam rooms, a consultation suite and staff offices',
    brief: 'Make the route from the drop-off to reception clear to a first-time visitor, even in heavy rain.',
    plan: 'A long canopy leads to a glazed entrance facing reception. Waiting areas look into a planted strip. Exam rooms are grouped in pairs around a staff corridor, with administration and meeting rooms upstairs.',
    detail: 'A plan of the arrival area overlays the covered path, door swings, passenger unloading space and planting. A separate ceiling study coordinates room lighting, supply air and access panels.',
    drawing: 'Drop-off plan and canopy section',
    materials: ['Precast concrete fins', 'Bronze frames', 'Wood soffits']
  },
  {
    id: 'lobby', title: 'Solana Lobby', category: 'Interiors', type: 'buildout',
    alt: 'Sunlit hotel lobby with a fluted limestone desk, brass pendants and a garden lounge',
    area: '2,850 sq ft', site: 'A garden hotel ground floor', program: 'Reception, concierge station, luggage room and lounge',
    brief: 'Let arriving guests see the garden from the entrance and keep luggage traffic away from the lounge.',
    plan: 'A long reception desk sits along the walnut wall, leaving an open path to the elevators. The luggage room has a door behind the desk. Curved seats form smaller groups along the garden windows.',
    detail: 'A full-height section sets the desk height, pendant positions and sightlines to the garden. The reflected ceiling plan keeps supply air away from seated guests and reserves space for the lighting tracks.',
    drawing: 'Reception millwork and lighting plan',
    materials: ['Fluted limestone', 'Walnut panels', 'Brushed brass']
  }
];

export const imageURL = id => 'images/design/' + id + '.webp';
export const designURL = item => 'portfolio.html?design=' + item.id;
export const diagonal = '<svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg>';
export const card = item => `
  <a class="design-card" href="${designURL(item)}">
    <div><img src="${imageURL(item.id)}" alt="${item.alt}" loading="lazy" width="758" height="502"></div>
    <p>${item.category} · ${item.area}</p><h3>${item.title} ${diagonal}</h3>
  </a>`;
