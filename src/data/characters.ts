import type { Character } from '../types/studio';

export const BROADCAST_STAGE_IMAGE = '/src/assets/images/hfc_broadcast_ring_stage_1796979991657.jpg';

export const initialCharacters: Character[] = [
  // =========================================================================
  // DIVISION 1: GREENBACKS ORIGINALS (All 9 original characters preserved)
  // =========================================================================
  {
    id: 'jonny-potseed',
    name: 'Jonny Potseed',
    subtitle: 'The Cosmic Comic',
    division: 'greenbacks',
    inspiration: 'Legend of Johnny Potseed: Cosmic Comedy Manifesto',
    biography:
      "A wandering mystic of the modern age, Jonny travels the country planting seeds of cosmic consciousness. Born from the earth itself, he represents the purest form of the hippy ideal—peace, love, and really good soil. He's oblivious to the violence of the ring, treating every match as a profound spiritual awakening for his opponent.",
    aesthetic: 'The archetypal hero. A messy, benevolent force of nature molded from earth-toned clay.',
    visualDetails: [
      "Hair: A massive, stylized, moss-green clay afro, embedded with tiny, dried 'hemp seeds.'",
      'Attire: A ragged, burlap-textured poncho that looks like it was molded with thumbprints. Patchwork bellbottoms.',
      'Accessories: He holds a gnarled walking stick topped with a large, glowing, translucent green clay leaf.',
    ],
    finishingMove: {
      name: 'The Enlightenment Slam',
      description:
        "Jonny grabs the opponent, his eyes glow bright green, and he forces them to inhale a cloud of sparkling, rainbow-colored cosmic clay smoke. The opponent's clay model rapidly melts into a puddle of tie-dye goo.",
    },
    musicStyle: 'Groovy 1970s acoustic folk-funk with fuzzy wah-wah guitar, conga drums, and cosmic sitar riffs.',
    stats: { power: 82, grooviness: 98, durability: 84, chaos: 79 },
    defaultPortrait: '/src/assets/images/fighter_jonny_potseed_1796979992486.jpg',
  },
  {
    id: 'dixie-delight',
    name: 'Dixie Delight',
    subtitle: 'The Southern Sunshine',
    division: 'greenbacks',
    inspiration: 'Legend of Johnny Potseed: Cosmic Comedy Manifesto',
    biography:
      "Hailing from the sun-drenched communes of the 1970s South, Dixie is a beacon of relentless, sometimes terrifying, optimism. She believes every conflict can be solved with a smile and a heavily focused beam of pure, concentrated 'good vibes.' Her cheerfulness is her most dangerous weapon.",
    aesthetic: 'Bright, retro, optimistic 1970s. She is molded with smooth, clean clay lines to contrast with the grittier fighters.',
    visualDetails: [
      'Hair: Sunny-yellow clay styled in voluminous, slightly uneven Farrah Fawcett flips.',
      "Attire: A bright, daffodil-yellow leisure suit with subtle 'tooling' marks on the plastic-looking zippers.",
      'Expression: A constant, slightly too-wide clay grin that never changes, even while fighting.',
    ],
    finishingMove: {
      name: 'The Sunshine Scorch',
      description:
        "She smiles intensely, focusing 'love and light.' A beam of focused yellow light (represented by translucent yellow clay rods) blasts from her eyes, baking the opponent into a cracked, brittle, ceramic statue that shatters with a satisfying clay snap.",
    },
    musicStyle: 'Upbeat 1970s Southern disco-boogie with brassy horn stabs, tambourine, and slide guitar.',
    stats: { power: 78, grooviness: 94, durability: 76, chaos: 85 },
  },
  {
    id: 'granny',
    name: 'Granny',
    subtitle: 'The Ganja Matriarch',
    division: 'greenbacks',
    inspiration: 'Legend of Johnny Potseed: Cosmic Comedy Manifesto',
    biography:
      "The undisputed matriarch of the counterculture. She was at Woodstock, she marched on Washington, and she bakes a mean batch of 'special' brownies. Don't let her fragile appearance fool you; she has the grip strength of a silverback gorilla, zero patience for the establishment, and a rolling pin that has seen more combat than a medieval mace.",
    aesthetic: "Decidedly 'Old School.' A sturdy, solid clay build with deep, molded laugh lines and wrinkles.",
    visualDetails: [
      'Hair: Grey clay pulled into a tight bun, skewered by two real wooden toothpicks.',
      "Attire: A cozy, floral-patterned 'knitted' sweater (the texture achieved by pressing actual mesh against the wet clay). A faded apron with a 'Pot o' Gold' patch.",
    ],
    finishingMove: {
      name: 'The Bake-Off',
      description:
        "Granny produces a massive clay rolling pin. She flattens the opponent like a pancake, then quickly folds them into a 'croissant' shape before they harden into a rigid, unusable clay prop.",
    },
    musicStyle: 'Heavy stomp-blues banjo rock with distorted organ chords and thunderous wooden percussion.',
    stats: { power: 91, grooviness: 88, durability: 94, chaos: 81 },
    defaultPortrait: '/src/assets/images/fighter_granny_matriarch_1796979993745.jpg',
  },
  {
    id: 'ganja-girl-weedman',
    name: 'Ganja Girl & Weedman',
    subtitle: 'The Dynamic Duo',
    division: 'greenbacks',
    inspiration: 'Legend of Johnny Potseed: Cosmic Comedy Manifesto',
    biography:
      'A crime-fighting duo born from a haze of comic book nostalgia and potent sativa. They operate on a synchronized wavelength, combining their powers to confuse, disorient, and ultimately hotbox their foes into submission. They speak entirely in 60s comic book catchphrases and stoner logic.',
    aesthetic: "Classic, slightly cheesy comic book heroes. Molded in saturated 'plastic-ine' colors.",
    visualDetails: [
      'Ganja Girl: Dressed in emerald-green clay spandex with a large, embossed gold leaf emblem on the chest. Masked, with two flowing ponytails.',
      'Weedman: A bulkier, more lumbering figure made of deep, forest-green clay, wearing a purple clay cape that shows thumbprint swirls.',
    ],
    finishingMove: {
      name: 'The Hotbox Hustle',
      description:
        "They clap their hands simultaneously, creating a dense, opaque square of grey clay 'smoke' that completely surrounds the opponent. When the smoke clears (is pulled away), only a cartoon skeleton molded from white wire and clay remains.",
    },
    musicStyle: 'Campy 1966 superhero surf-brass TV theme with frantic bongos and fuzz bass.',
    stats: { power: 86, grooviness: 92, durability: 82, chaos: 90 },
  },
  {
    id: 'eddie-green-yeti',
    name: 'Eddie the Green Yeti',
    subtitle: 'The Crypto-Hominid',
    division: 'greenbacks',
    inspiration: 'Legend of Johnny Potseed: Cosmic Comedy Manifesto & The Greenbacks Ecosystem',
    biography:
      "A cryptid rumored to roam the emerald triangle, Eddie is a gentle giant until provoked. He is the protector of the sacred groves, a massive, lumbering force of nature whose very fur seems to be made of potent, sticky buds. He doesn't speak, communicating only through deep, resonant roars and the occasional offering of a giant, clay pinecone.",
    aesthetic: "Raw, unrefined, and massive. The character sheet emphasizes that the fur texture must be achieved by 'scoring' the wet clay with a fork.",
    visualDetails: [
      'Appearance: A huge, hulking bipedal beast.',
      "Texture: His 'fur' is a matted mess of different shades of green, mint, and teal clay. His face is pale, smooth grey clay with tiny, beady red eyes.",
    ],
    finishingMove: {
      name: 'The Abominable Shredder',
      description:
        'Eddie grabs the opponent puppet and twists them like taffy until they pop in two comical halves, exposing coiled copper armature wire and bright rainbow plasticine stuffing inside.',
    },
    musicStyle: 'Stomping sludgy stoner-metal bassline with primal tribal floor toms and cavernous echoes.',
    stats: { power: 98, grooviness: 76, durability: 96, chaos: 92 },
    defaultPortrait: '/src/assets/images/fighter_eddie_yeti_1796979992247.jpg',
  },
  {
    id: 'sean-mcanibis',
    name: "Sean M'Canibis",
    subtitle: 'The Celtic Warrior',
    division: 'greenbacks',
    inspiration: 'Legend of Johnny Potseed: Cosmic Comedy Manifesto',
    biography:
      'An ancient Celtic warrior awakened in the modern era. Sean channels the mystical energies of Agartha, blending ancient druidic magic with a fierce, uncompromising fighting style. He fights not just for victory, but for the spiritual liberation of his opponents, usually by sending them to another dimension.',
    aesthetic: 'Spiraled and legendary. A clay interpretation of a Celtic myth, focusing on intricate detail.',
    visualDetails: [
      'Hair/Beard: Thick, braided orange clay beard, molded to look like a solid mass.',
      "Tattoos: The blue swirls and 'tattoos' on his arms are etched directly into the dried clay body using a fine-point tool.",
      'Attire: A simple brown clay kilt with a gold clay buckle.',
    ],
    finishingMove: {
      name: 'The Agartha Spiral',
      description:
        'He draws a glowing blue spiral on the ground. The opponent is sucked into the spiral (the clay model is physically squished into the center point) and vanishes, leaving only a small puff of blue clay dust.',
    },
    musicStyle: 'Furious Celtic punk-rock bagpipes colliding with driving 90s arena electric guitars and war drums.',
    stats: { power: 90, grooviness: 84, durability: 89, chaos: 87 },
  },
  {
    id: 'jesse-spicoli',
    name: 'Jesse Spicoli',
    subtitle: 'The Timeless Surfer',
    division: 'greenbacks',
    inspiration: 'Legend of Johnny Potseed: Cosmic Comedy Manifesto',
    biography:
      'A surfer who achieved such a profound state of chill that he became untethered from time itself. Jesse flows through combat like water, his movements unpredictable and entirely devoid of urgency. His mere presence is enough to drain the aggression from a room, replacing it with a profound desire for pizza.',
    aesthetic: "Relaxed and slouching. The model sheet details a 'lazy' joint-logic for this character, meaning his limbs should always feel slightly 'loose.'",
    visualDetails: [
      "Hair: Long, messy, 'straw-textured' tan clay, looking unfinished.",
      'Attire: Bright red-and-white checkered slip-on sneakers painted onto chunky clay blocks. A perpetually open plaid shirt.',
    ],
    finishingMove: {
      name: 'The Ultimate Buzzkill',
      description:
        "Spicoli exhales an impossibly massive, grey-brown clay cloud that is hard and rigid. He lazily tips this solid 'smoke' boulder onto the opponent, squashing them flat like a clay coaster.",
    },
    musicStyle: 'Laid-back reverb-drenched California surf guitar with hypnotic reggae offbeat organ.',
    stats: { power: 75, grooviness: 99, durability: 81, chaos: 84 },
  },
  {
    id: 'weather-app-people',
    name: 'The Weather App People',
    subtitle: 'The Council of Chaos',
    division: 'greenbacks',
    inspiration: 'Heroes and Outlaws of the Agartha Weather Network',
    biography:
      'A chaotic collective of meteorological entities. They are the unpredictable forces of nature personified, prone to sudden mood swings that manifest as localized extreme weather events. They fight as a bickering unit, often doing as much damage to each other as they do to their opponent.',
    aesthetic: 'Disembodied and graphic. Floating, stylized clay symbols of weather, each given a grumpy clay face.',
    visualDetails: [
      "The Storm (Leader): A dark grey, bumpy clay thundercloud with tiny, jagged wire 'lightning' bolts jutting out.",
      'The Sun: A perfectly smooth, bright orange disc, looking smug and cracked around the edges.',
      'The Rain: A tear-shaped cluster of blue translucent plasticine beads.',
    ],
    finishingMove: {
      name: 'The Forecast of Doom',
      description:
        "They lock together into a spinning clay weather map vortex and flatten the opponent beneath a colossal, heavy block-letter 'H' (for High Pressure) dropped straight from the studio rafters.",
    },
    musicStyle: 'Manic 1990s local TV weather-channel smooth jazz suddenly interrupted by thunderous synth rock.',
    stats: { power: 84, grooviness: 79, durability: 74, chaos: 98 },
  },
  {
    id: 'petlandia',
    name: 'Petlandia',
    subtitle: 'The Companion Collective',
    division: 'greenbacks',
    inspiration: 'Petlandia / Greenbacks Ecosystem',
    biography:
      'A collective of deceptively adorable animal companions representing the chaotic, untamed spirit of nature. Individually, they are nuisances; together, they are a swirling vortex of claws, teeth, and unpredictable animal fury. They are fiercely loyal to the Hippy Fight Club roster.',
    aesthetic: 'Small, cute, but deceptively vicious clay figurines fighting in synchronized packs.',
    visualDetails: [
      'A small, perpetually nervous pug with bulging clay eyes and a slightly uneven mottled coat.',
      "A fat, scruffy tabby cat with permanent 'scowl' indentations pressed into its face.",
      'A single, hyper-detailed, bright green clay tree frog perched as tactical commander.',
    ],
    finishingMove: {
      name: 'The Pet-Pocalypse',
      description:
        "The pack swarms the opponent in a fast stop-motion tornado of multi-colored clay 'fur' and tiny paws, spinning until only a neat pile of colorful clay crumbs and a squeaky toy remain.",
    },
    musicStyle: 'Hyperactive cartoon-chase ska punk with honking brass, kazoo accents, and rapid snare rolls.',
    stats: { power: 80, grooviness: 91, durability: 78, chaos: 96 },
  },

  // =========================================================================
  // DIVISION 2: HIPPY LEGENDS (Tribute Claymation Icons)
  // =========================================================================
  {
    id: 'jim-morrison',
    name: 'Jim Morrison',
    subtitle: 'The Lizard King',
    division: 'legends',
    inspiration: 'Hippy Fight Club — Dead Legends Main Event Division',
    biography:
      'Summoned straight from a hazy 1968 Sunset Strip soundcheck, the Clay Lizard King prowls the turnbuckles reciting apocalyptic poetry before dropping leather-clad flying elbows. He refuses to acknowledge the referee, insisting the ring ropes are merely doors of perception.',
    aesthetic: 'Brooding, theatrical 1960s acid-rock caricature sculpted in dark glossy clay with dramatic spotlight shadows.',
    visualDetails: [
      'Hair: Wild, unruly dark-brown clay curls coiled like miniature serpents.',
      'Attire: Squeaky matte-black leather-textured clay pants, unbuttoned vintage shirt, and chunky beaded clay necklaces.',
      'Accessories: Grips a bent copper-wire vintage microphone cord used like a grappling lasso.',
    ],
    finishingMove: {
      name: 'Lizard King Flame',
      description:
        'Morrison whispers a dramatic poem into his clay microphone, unleashing a swirling spiral of translucent orange-and-gold plasticine flames that melts his opponent into a bubbling psychedelic lava lamp.',
    },
    musicStyle: 'Hypnotic 1967 psychedelic Vox organ rock with bluesy electric guitar and dramatic arena drums.',
    stats: { power: 89, grooviness: 97, durability: 83, chaos: 93 },
    defaultPortrait: '/src/assets/images/fighter_lizard_king_1796979993232.jpg',
  },
  {
    id: 'janis-joplin',
    name: 'Janis Joplin',
    subtitle: 'The Cosmic Blues Banshee',
    division: 'legends',
    inspiration: 'Hippy Fight Club — Dead Legends Main Event Division',
    biography:
      'Armed with a gravelly vocal blast capable of cracking studio lenses, Janis storms into the ring draped in dozens of clinking clay feather boas and oversized rose-tinted spectacles. One high note sends rival clay puppets vibrating straight off their wire armatures.',
    aesthetic: 'Bohemian maximalism—bright layered clay textures, feather grooves, and oversized sculpted sunglasses.',
    visualDetails: [
      'Hair: Huge, tousled auburn clay mane studded with tiny sculpted beads and miniature colored feathers.',
      'Attire: Layered psychedelic velvet-pressed clay vest, clinking stacks of painted wire bangles, and giant round rose-tinted plastic glasses.',
      'Expression: Wide-open powerhouse singing belt with expressive clay eyebrows.',
    ],
    finishingMove: {
      name: 'Piece of My Clay',
      description:
        'Janis hits a blistering cosmic blues high note; visible concentric rings of neon clay soundwaves blast across the ring, vibrating the opponent into a dozen neatly stacked ceramic coasters.',
    },
    musicStyle: 'Soul-scorching 1969 psychedelic blues-rock with blasting horn section and blistering guitar solo.',
    stats: { power: 88, grooviness: 96, durability: 85, chaos: 89 },
  },
  {
    id: 'jerry-garcia',
    name: 'Jerry Garcia',
    subtitle: 'Captain Trips',
    division: 'legends',
    inspiration: 'Hippy Fight Club — Dead Legends Main Event Division',
    biography:
      'Floating into the arena on a 45-minute guitar solo that puts aggressive heels into a trance, Jerry fights with effortless zen improvisation. Every time an opponent charges, he simply noodles a shimmering clay riff and watches them trip over their own shoelaces.',
    aesthetic: 'Warm, bearded sage molded from soft grey-and-earth plasticine with radiant tie-dye swirled accents.',
    visualDetails: [
      'Hair/Beard: Fluffy sculpted silver-grey beard and tousled hair with fine comb-etched strands.',
      'Attire: Classic rumpled black tee with a hand-marbled tie-dye clay guitar strap and round wire-rimmed glasses.',
      'Accessories: Miniature hand-carved wooden-clay electric guitar with tiny painted tuning pegs.',
    ],
    finishingMove: {
      name: 'The Endless Jam Space-Out',
      description:
        'Jerry launches into an infinitely looping psychedelic clay guitar solo; dancing miniature neon clay bears march out of his amp, lift the dazed rival overhead, and carry them straight into a swirling tie-dye portal.',
    },
    musicStyle: 'Sprawling, joyful 1970s improvisational jam-band guitar groove with bouncing bass and twin drums.',
    stats: { power: 81, grooviness: 99, durability: 88, chaos: 86 },
  },
  {
    id: 'jimi-hendrix',
    name: 'Jimi Hendrix',
    subtitle: 'The Voodoo Strat',
    division: 'legends',
    inspiration: 'Hippy Fight Club — Dead Legends Main Event Division',
    biography:
      'Channeling pure Monterey Pop lightning through a left-handed white clay Stratocaster, Jimi electrifies the entire miniature soundstage. He plays behind his back, with his teeth, and occasionally uses feedback squeals to juggle heavyweight rivals mid-air.',
    aesthetic: 'Electric, flamboyant 1960s military-jacket caricature with vibrant marbled purple-and-gold clay accents.',
    visualDetails: [
      'Hair: Sculpted sculptural afro halo wrapped with a bright crimson-and-gold twisted clay headband.',
      'Attire: Ornate indigo clay hussar jacket embossed with tiny gold wire buttons and flowing fringed sleeves.',
      'Accessories: Upside-down white clay Stratocaster trailing jagged translucent purple clay lightning.',
    ],
    finishingMove: {
      name: 'Purple Haze Feedback Overload',
      description:
        'Jimi cranks a miniature clay Marshall stack to eleven, unleashing a towering cloud of sparkling purple plasticine mist and electric riffs that launches his opponent out through the studio ceiling rafters like a pinball.',
    },
    musicStyle: 'Explosive 1968 fuzz-wah psychedelic rock guitar anthem with thunderous psychedelic drum fills.',
    stats: { power: 93, grooviness: 98, durability: 82, chaos: 94 },
  },

  // =========================================================================
  // DIVISION 3: INFAMOUS RIVALS (Late-90s Claymation Satire Heels)
  // =========================================================================
  {
    id: 'rosie-view-flipper',
    name: "Rosie O'Donnell",
    subtitle: 'The View Table Flipper',
    division: 'rivals',
    inspiration: 'Hippy Fight Club — Infamous Celebrity Heels Division',
    biography:
      'Storming straight off a daytime talk-show studio set with a roaring live-audience applause sign strapped to her back, Rosie interrupts every hippy meditation with deafening hot takes and flying mahogany coffee mugs.',
    aesthetic: 'Chunky, loud daytime-TV satire caricature in sharp blazer clay with exaggerated shouting mouth sculpt.',
    visualDetails: [
      'Hair: Spiky, thumb-pinched brown clay bob with dramatic TV-studio volume.',
      'Attire: Oversized late-90s charcoal pantsuit with a miniature clip-on lapel mic made of silver wire.',
      'Accessories: Carries a heavy miniature talk-show panel table and a stack of cue cards.',
    ],
    finishingMove: {
      name: 'The View Table Flip',
      description:
        'Rosie shouts "CUT TO COMMERCIAL!", flips a colossal clay talk-show desk end-over-end across the ring, and flattens the opponent under a mountain of flying clay coffee mugs and cue cards.',
    },
    musicStyle: 'Brassy, overly loud 1990s daytime talk-show studio band funk with frantic saxophone blasts.',
    stats: { power: 87, grooviness: 52, durability: 88, chaos: 91 },
  },
  {
    id: 'tom-hanks-dad',
    name: 'Tom Hanks',
    subtitle: "America's Clay Dad",
    division: 'rivals',
    inspiration: 'Hippy Fight Club — Infamous Celebrity Heels Division',
    biography:
      'Arriving in a spotless beige cardigan carrying a vintage clay typewriter and a volleyball named Wilson, this suspiciously wholesome Hollywood titan disarms opponents with overly earnest monologues before clobbering them with a shelf of solid-gold clay trophies.',
    aesthetic: 'Polished Hollywood prestige-drama clay caricature with suspiciously clean sculpted jawline and knitted clay sweater.',
    visualDetails: [
      'Hair: Neatly combed warm-brown clay curls with subtle sculpted hairline tooling.',
      'Attire: Preppy cable-knit cream clay sweater over a crisp collared shirt and pressed khakis.',
      'Accessories: A scuffed white clay volleyball with a painted red handprint and a heavy cast-iron clay typewriter.',
    ],
    finishingMove: {
      name: 'The Oscar Shelf Avalanche',
      description:
        'He delivers a heartfelt three-second speech, then tips an entire golden wall of oversized clay award statuettes straight onto the rival, burying them inside a shiny gold clay monument.',
    },
    musicStyle: 'Swelling, overly sentimental 1990s Hollywood orchestral fanfare that suddenly crashes into slapstick timpani.',
    stats: { power: 83, grooviness: 61, durability: 86, chaos: 74 },
  },
  {
    id: 'oprah-car-dropper',
    name: 'Oprah Winfrey',
    subtitle: 'The Car-Dropper Mogul',
    division: 'rivals',
    inspiration: 'Hippy Fight Club — Infamous Celebrity Heels Division',
    biography:
      'Commanding a studio audience of hysterically weeping clay figurines, the daytime empire sovereign turns every match into an aggressive giveaway spectacle. If you look under your turnbuckle, there is a three-ton sculpted hatchback waiting with your name on it.',
    aesthetic: 'Regal, high-gloss broadcast mogul puppet molded in royal purple clay with dramatic sculpted hair.',
    visualDetails: [
      'Hair: Voluminous, glossy dark-brown sculpted clay curls framing bold tortoiseshell plasticine glasses.',
      'Attire: Tailored royal-purple power jacket with shimmering gold clay brooch and handheld broadcast mic.',
      'Accessories: Brandishes a glittering oversized red clay car key fob.',
    ],
    finishingMove: {
      name: 'YOU GET A CAR! Drop',
      description:
        'Oprah points dramatically and booms "AND YOU GET A CAR!"—a comically oversized bright-red plasticine sedan plummets from the studio crane, squashing the opponent into a flat clay pancake with spinning cartoon hubcaps.',
    },
    musicStyle: 'Triumphant gospel-funk television theme brass section with booming arena crowd claps.',
    stats: { power: 92, grooviness: 68, durability: 90, chaos: 89 },
  },
  {
    id: 'hairpiece-mogul',
    name: 'The Donald',
    subtitle: 'The Golden Comb-Over Mogul',
    division: 'rivals',
    inspiration: 'Hippy Fight Club — Infamous World Leaders Satire Division',
    biography:
      'Strutting down a miniature gold-plated escalator into the clay wrestling ring, this tangerine-tinted real-estate showman boasts that his claymation sculpt has the biggest, most tremendous thumbprints in television history—right before his gravity-defying hairpiece detaches and fights on its own.',
    aesthetic: 'Outrageous late-90s political cartoon puppet molded in bright spray-tan orange clay with an impossibly long crimson clay tie.',
    visualDetails: [
      'Hair: A colossal, swirling golden-yellow clay pompadour perched on a visible wire hinge.',
      'Attire: Boxy navy clay suit with an absurdly long, floor-dragging bright-red clay necktie.',
      'Expression: Exaggerated pursed clay lips and frantic pointing thumb gestures.',
    ],
    finishingMove: {
      name: "You're Fired! Gold Tower Slam",
      description:
        'His giant golden clay hairpiece springs off his head like a boomerang, wraps the rival like a burrito, and launches them through a miniature cardboard-and-clay skyscraper marquee.',
    },
    musicStyle: 'Bombastic 1980s casino-lobby brass fanfare colliding with loud game-show buzzer synths.',
    stats: { power: 86, grooviness: 48, durability: 89, chaos: 95 },
  },
  {
    id: 'supreme-rocket-man',
    name: 'Kim Jong Il',
    subtitle: 'The Miniature Cinema Tyrant',
    division: 'rivals',
    inspiration: 'Hippy Fight Club — Infamous World Leaders Satire Division',
    biography:
      'Standing atop stacked 6-inch clay platform shoes and clutching a tiny plastic megaphone, the self-proclaimed greatest film director on Earth insists on re-shooting every punch twenty times. His temper tantrums launch malfunctioning bottle-rocket props all over the soundstage.',
    aesthetic: 'Absurdist miniature dictator caricature molded in olive-drab jumpsuit clay with gigantic oversized aviator sunglasses.',
    visualDetails: [
      'Hair: Towering, gravity-defying jet-black clay bouffant sculpted with sharp comb ridges.',
      'Attire: Monochrome olive-khaki zippered clay jumpsuit, oversized tinted aviator shades, and chunky platform boots.',
      'Accessories: Carries a tiny brass-painted clay megaphone and a sputtering cardboard toy rocket.',
    ],
    finishingMove: {
      name: 'The Bottle-Rocket Backfire',
      description:
        'He straps the opponent onto a giant striped cartoon clay firework that zips wildly in loops around the ring lights before exploding into harmless glittering party streamers and clay confetti.',
    },
    musicStyle: 'Comically pompous marching-band tuba parade theme with squeaky accordion and dramatic gong crashes.',
    stats: { power: 85, grooviness: 44, durability: 79, chaos: 97 },
  },
];
