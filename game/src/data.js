// Fife & Powder — game data, Variant A "the planned battle". Data only, no logic.
// Three troop types in a who-beats-whom cycle (Infantry > Cavalry > Cannons > Infantry). Gates add
// soldiers of one type. Every soldier is one mark on screen and one unit in the battle.
// Gate values are small so armies stay drawable: Infantry +3..+6, Cavalry +2..+4, Cannons +1..+3.
// Enemies are mixed and FIXED per street: three columns (left, centre, right), each one type and a count
// (null = no column there). They never scale with the player's army.
var FP_DATA = {
  types: [
    { id: 'inf', name: 'Infantry', beats: 'cav' },
    { id: 'cav', name: 'Cavalry', beats: 'art' },
    { id: 'art', name: 'Cannons', beats: 'inf' }
  ],

  startArmy: { inf: 6, cav: 0, art: 0 },

  // Starter cards are the small gates every run begins with. Draft cards (draft: true) are bigger and are the only
  // cards the draft offers, so a pick always changes the army you arrive with. A drafted gate wears a star.
  cards: [
    // ---- starter: infantry, cavalry, cannons (small) ----
    { id: 'muster-ground', name: 'Muster Ground', unit: 'inf', value: 3, icon: 'infantry',
      label: '+3', text: 'Townsmen fall in to drill' },
    { id: 'tavern-recruiting', name: 'Tavern Recruiting', unit: 'inf', value: 4, icon: 'infantry',
      label: '+4', text: 'Recruits sign up over cider' },
    { id: 'saddlers-shop', name: "Saddler's Shop", unit: 'cav', value: 2, icon: 'cavalry',
      label: '+2', text: 'Saddles fitted for new riders' },
    { id: 'livery-stable', name: 'Livery Stable', unit: 'cav', value: 3, icon: 'cavalry',
      label: '+3', text: 'Fresh mounts from the stable' },
    { id: 'wheelwright', name: 'Wheelwright', unit: 'art', value: 1, icon: 'cannon',
      label: '+1', text: 'Gun carriages on new wheels' },
    { id: 'foundry', name: 'Foundry', unit: 'art', value: 2, icon: 'cannon',
      label: '+2', text: 'Guns cast and hauled out' },
    // ---- draft cards: Williamsburg buildings (bigger) ----
    { id: 'printing-office', name: 'Printing Office', unit: 'inf', value: 6, icon: 'infantry', draft: true,
      label: '+6', text: 'Broadsides call men to arms' },
    { id: 'raleigh-tavern', name: 'Raleigh Tavern', unit: 'inf', value: 7, icon: 'infantry', draft: true,
      label: '+7', text: 'Patriots gather at the tavern' },
    { id: 'horse-fair', name: 'Horse Fair', unit: 'cav', value: 4, icon: 'cavalry', draft: true,
      label: '+4', text: 'Riders in from the county' },
    { id: 'palace-stables', name: 'Palace Stables', unit: 'cav', value: 5, icon: 'cavalry', draft: true,
      label: '+5', text: "The Governor's own mounts" },
    { id: 'powder-magazine', name: 'Powder Magazine', unit: 'art', value: 3, icon: 'cannon', draft: true,
      label: '+3', text: 'Powder and shot stored' },
    { id: 'public-armoury', name: 'Public Armoury', unit: 'art', value: 3, icon: 'cannon', draft: true,
      label: '+3', text: 'Smiths mend muskets and guns' },
    // ---- campaign cards (set = the campaign that uses them, or the gate kind they belong to). Williamsburg never
    // sees them: its draft pool is the draft cards with no set, as before. kind: trade | risk | mult (FP_LOGIC.gateResult)
    // Boston: militia, mostly Infantry; Knox's guns come by trading men for Cannons
    { id: 'bos-minutemen', set: 'boston', name: 'Minute Men', unit: 'inf', value: 4, text: 'Farmers turn out at the alarm' },
    { id: 'bos-meeting', set: 'boston', name: 'Meeting House', unit: 'inf', value: 5, text: 'The town votes to muster' },
    { id: 'bos-post', set: 'boston', name: 'Post Riders', unit: 'cav', value: 2, text: 'Riders carry the alarm' },
    { id: 'bos-forge', set: 'boston', name: 'Village Forge', unit: 'art', value: 1, text: 'A light gun mended' },
    { id: 'bos-knox', set: 'boston', name: "Knox's Guns", kind: 'trade', from: 'inf', pay: 2, unit: 'art', value: 2, text: 'Men haul guns over the snow' },
    { id: 'bos-horse', set: 'boston', name: 'Horse Traders', kind: 'trade', from: 'inf', pay: 3, unit: 'cav', value: 3, text: 'Men swap muskets for mounts' },
    { id: 'bos-green-dragon', set: 'boston', name: 'Green Dragon Tavern', unit: 'inf', value: 6, draft: true, text: 'Sons of Liberty sign on' },
    { id: 'bos-faneuil', set: 'boston', name: 'Faneuil Hall', unit: 'inf', value: 7, draft: true, text: 'The town meeting raises men' },
    { id: 'bos-stables', set: 'boston', name: 'Cambridge Stables', unit: 'cav', value: 4, draft: true, text: 'Horses for the camp' },
    { id: 'bos-ticonderoga', set: 'boston', name: 'Ticonderoga Guns', unit: 'art', value: 3, draft: true, text: 'Guns hauled from the lake' },
    // Trenton and Princeton: a small mixed force; risk gates (a gamble on the ice and in the dark)
    { id: 'tre-ferry', set: 'trenton', name: 'Ferry Landing', unit: 'inf', value: 3, text: 'Men step off the boats' },
    { id: 'tre-boats', set: 'trenton', name: 'Durham Boats', unit: 'inf', value: 4, text: 'Another boat across' },
    { id: 'tre-light-horse', set: 'trenton', name: 'Light Horse', unit: 'cav', value: 2, text: 'A troop of horse' },
    { id: 'tre-battery', set: 'trenton', name: 'Field Battery', unit: 'art', value: 1, text: 'A gun dragged up the bank' },
    { id: 'tre-ice', set: 'trenton', name: 'Ice on the River', kind: 'risk', odds: [2, 3], unit: 'inf', value: 7, lose: 2, text: 'More cross, if the ice holds' },
    { id: 'tre-patrol', set: 'trenton', name: 'Night Patrol', kind: 'risk', odds: [2, 3], unit: 'cav', value: 5, lose: 1, text: 'Riders sent ahead in the dark' },
    { id: 'tre-guns-ice', set: 'trenton', name: 'Guns on the Ice', kind: 'risk', odds: [2, 3], unit: 'art', value: 3, lose: 1, text: 'Will the boats bear the guns?' },
    { id: 'tre-continentals', set: 'trenton', name: 'Continental Line', unit: 'inf', value: 6, draft: true, text: 'Veterans who stayed on' },
    { id: 'tre-dragoons', set: 'trenton', name: 'Philadelphia Troop', unit: 'cav', value: 4, draft: true, text: 'City riders join the march' },
    { id: 'tre-knox', set: 'trenton', name: "Knox's Artillery", unit: 'art', value: 3, draft: true, text: 'Eighteen guns across the river' },
    // Saratoga: Infantry and Cannons strong, little Cavalry; multiplier gates (rare)
    { id: 'sar-militia', set: 'saratoga', name: 'Militia Camp', unit: 'inf', value: 3, text: 'Farmers come in from the hills' },
    { id: 'sar-riflemen', set: 'saratoga', name: "Morgan's Riflemen", unit: 'inf', value: 4, text: 'Woodsmen with long rifles' },
    { id: 'sar-scouts', set: 'saratoga', name: 'Mounted Scouts', unit: 'cav', value: 2, text: 'A few riders for the roads' },
    { id: 'sar-gunpit', set: 'saratoga', name: 'Gun Pit', unit: 'art', value: 1, text: 'A gun dug in on the bluff' },
    { id: 'sar-redoubt', set: 'saratoga', name: 'Redoubt Guns', unit: 'art', value: 2, text: 'Guns behind the earthworks' },
    { id: 'sar-levy', set: 'saratoga', name: 'Levy of the Counties', kind: 'mult', factor: 2, cap: 6, unit: 'inf', text: 'Every man brings a neighbour' },
    { id: 'sar-new-england', set: 'saratoga', name: 'New England Regiments', unit: 'inf', value: 7, draft: true, text: 'Whole regiments march in' },
    { id: 'sar-horse', set: 'saratoga', name: 'Connecticut Horse', unit: 'cav', value: 4, draft: true, text: 'Light horse from the east' },
    { id: 'sar-bemis', set: 'saratoga', name: 'Bemis Battery', unit: 'art', value: 3, draft: true, text: 'Guns on the heights' },
    // the gate kinds' own draft cards: in the campaign that features the kind, and in every other campaign (never
    // Williamsburg) once that campaign is won
    { id: 'trade-art', set: 'trade', name: 'Gun Park', kind: 'trade', from: 'inf', pay: 4, unit: 'art', value: 5, draft: true, text: 'Gunners trained from the ranks' },
    { id: 'trade-cav', set: 'trade', name: 'Horse Market', kind: 'trade', from: 'inf', pay: 4, unit: 'cav', value: 5, draft: true, text: 'Men mounted on bought horses' },
    { id: 'trade-inf', set: 'trade', name: 'Dismount', kind: 'trade', from: 'cav', pay: 3, unit: 'inf', value: 9, draft: true, text: 'Horses sold, men enlisted' },
    { id: 'risk-inf', set: 'risk', name: 'Forced March', kind: 'risk', odds: [2, 3], unit: 'inf', value: 12, lose: 3, draft: true, text: 'Fast, if the men hold up' },
    { id: 'risk-cav', set: 'risk', name: 'Raid for Horses', kind: 'risk', odds: [2, 3], unit: 'cav', value: 8, lose: 2, draft: true, text: 'A raid on the enemy lines' },
    { id: 'risk-art', set: 'risk', name: 'Captured Guns', kind: 'risk', odds: [2, 3], unit: 'art', value: 6, lose: 2, draft: true, text: 'Seize their guns, or lose ours' },
    { id: 'mult-inf', set: 'mult', name: 'Call to Arms', kind: 'mult', factor: 2, cap: 12, unit: 'inf', draft: true, text: 'The whole county turns out' },
    { id: 'mult-cav', set: 'mult', name: 'Remount Depot', kind: 'mult', factor: 2, cap: 8, unit: 'cav', draft: true, text: 'A fresh horse for every rider' },
    { id: 'mult-art', set: 'mult', name: 'Gun Foundry', kind: 'mult', factor: 2, cap: 5, unit: 'art', draft: true, text: 'A second gun for every crew' }
  ],

  starterDeck: [
    'muster-ground', 'tavern-recruiting',
    'saddlers-shop', 'livery-stable',
    'wheelwright', 'foundry'
  ],
  // a drafted card is dealt this many times as often as a starter card, and the card just drafted appears as a
  // gate at least `draftGuarantee` times on the very next street
  draftWeight: 2,
  draftGuarantee: 2,

  // enemy: [left, centre, right]; a column is { type, n } or a two-rank column { parts: [front, rear] }.
  // enemyReserve: { type, n } waits off the field and joins their weakest lane at 3 s (shown at the line-up).
  // SAME RULES FOR BOTH SIDES: at most two pieces per troop type (the reserve counts as one), and a type in two
  // pieces is split in halves (floor / ceil), exactly as the player's tap-to-split. Before street 5 the enemy, like
  // the player, has one block per type (its reserve is a whole type, so one lane stands empty).
  // `fog`: from this street the preview (draft screen and march) shows only column `shown`; the rest and the
  // reserve show "?" and the total head-count. The whole line is always revealed on arrival.
  // Rough worth per soldier: Infantry 1, Cavalry 1.5, Cannon 2.2.
  stages: [
    { id: 'the-wharf',             name: 'College Landing',        gatePairs: 5, gateTypes: ['inf', 'cav'],
      enemy: [{ type: 'cav', n: 6 }, null, { type: 'art', n: 3, first: 1.8 }] },   // green gunners: slow first shot
    { id: 'market-square',         name: 'Market Square',          gatePairs: 6,
      enemy: [{ type: 'cav', n: 8 }, { type: 'inf', n: 13 }, { type: 'art', n: 3 }] },
    // tuned 2026-11-29 to the person-like bot with stragglers in (see BRIEF-clarity-report.md): street 3 a little
    // bigger (a careless line should still fall here about half the time), street 4's reserve cut from 54 to 22
    // (a twist, not the main force), streets 5-6 stronger, since armies now arrive bigger
    { id: 'duke-of-gloucester-st', name: 'Duke of Gloucester St.', gatePairs: 6, reserve: true,
      enemy: [{ type: 'inf', n: 28 }, { type: 'cav', n: 13 }, null], enemyReserve: { type: 'art', n: 4 } },
    { id: 'courthouse-green',      name: 'The Courthouse',         gatePairs: 6, reserve: true, fog: true, shown: 1,
      enemy: [{ type: 'art', n: 12 }, { type: 'cav', n: 28 }, null], enemyReserve: { type: 'inf', n: 22 } },
    { id: 'the-capitol',           name: 'The Capitol',            gatePairs: 7, reserve: true, fog: true, shown: 2,
      // Infantry split across two lanes, Cannons behind one of them, Cavalry split: one half on a flank, one in reserve
      enemy: [{ type: 'inf', n: 32 }, { parts: [{ type: 'inf', n: 32 }, { type: 'art', n: 11 }] }, { type: 'cav', n: 12 }],
      enemyReserve: { type: 'cav', n: 12 } },
    { id: 'governors-palace',      name: "Governor's Palace",      gatePairs: 7, reserve: true, fog: true, shown: 1,
      // everything together: two stacks (Cannons behind Infantry on both flanks), Cavalry split centre / reserve
      enemy: [{ parts: [{ type: 'inf', n: 21 }, { type: 'art', n: 8 }] }, { type: 'cav', n: 16 }, { parts: [{ type: 'inf', n: 21 }, { type: 'art', n: 8 }] }],
      enemyReserve: { type: 'cav', n: 16 } },
  ],


  // ---------- UPGRADES: kept for good after a campaign is won (also after Williamsburg). Numbers only: no new rules.
  // They apply to the player's side only (the one place the sides differ) and never inside Williamsburg.
  // mods (battle, FP_LOGIC.stepBattle): infHit / infVsCav / cavVsArt multiply hit chances, infReload / artReload multiply
  // reload times, ballKills adds men a cannon ball goes through. stragglers / scoutCost / startAdd change those numbers.
  upgrades: [
    { id: 'powder', name: 'Better powder', text: 'Muskets and cannons hit 10% harder', mods: { infHit: 1.1, artReload: 0.9 } },
    { id: 'cartridges', name: 'Paper cartridges', text: 'Infantry fire 15% faster', mods: { infReload: 0.85 } },
    { id: 'bayonet', name: 'Bayonet drill', text: 'Infantry hit Cavalry 20% more often', mods: { infVsCav: 1.2 } },
    { id: 'grapeshot', name: 'Grapeshot', text: 'Each cannon ball goes through one more man', mods: { ballKills: 1 } },
    { id: 'sabres', name: 'Sabres and remounts', text: 'Cavalry hit Cannons 30% more often', mods: { cavVsArt: 1.3 } },
    { id: 'surgeon', name: "Surgeon's wagon", text: 'Stragglers: 65% come back, not 50%', stragglers: 0.65 },
    { id: 'scouts', name: 'Scouts', text: 'Scouting costs 1 soldier, not 2', scoutCost: 1 },
    { id: 'sergeant', name: 'Recruiting sergeant', text: 'Every campaign starts with +4 Infantry', startAdd: { inf: 4 } }
  ],
  upgradePick: 3,     // cards offered after a campaign win

  // ---------- GATE KINDS (the "new cards"): each early campaign features one ----------
  gateKinds: {
    trade: { name: 'Trade', plural: 'Trade gates', caption: 'Trade gate: lose the troops below, gain those above' },
    risk: { name: 'Risk', plural: 'Risk gates', caption: 'Risk gate: 2 in 3 it pays, 1 in 3 you lose some' },
    mult: { name: 'Multiplier', plural: 'Multiplier gates', caption: 'x2 gate: doubles that troop, up to the cap' }
  },

  // ---------- CAMPAIGNS: the map. Williamsburg is the tutorial and points at the data above (stages: null = the
  // `stages` list, unchanged). A campaign is data only: id, name, years, tier, opens (ids that must be won), playable,
  // startArmy, starterDeck, featured gate kind, six places (stages, same shape as above), tunes per place, theme id,
  // map position (x, y as shares of the map). Rules on every place of a campaign: reserve on both sides, two ranks
  // (deep), splitting, Show me / Suggest; fog from place 3.
  campaigns: null,   // filled in below
  mapRoad: [['williamsburg', 'boston'], ['williamsburg', 'trenton'], ['williamsburg', 'saratoga'],
            ['boston', 'stonypoint'], ['trenton', 'stonypoint'], ['saratoga', 'stonypoint'],
            ['stonypoint', 'cowpens'], ['stonypoint', 'marion'], ['cowpens', 'yorktown'], ['marion', 'yorktown']],

  // scouting (streets with fog): soldiers lost, taken from `scoutType` (or, if you have fewer than that many of it,
  // from your most numerous type), and the chance both hidden columns are revealed (otherwise one)
  scoutCost: 2,
  scoutType: 'inf',
  scoutBoth: 0.6,

  // after a WON battle this share of the soldiers you lost in it (per troop type, rounded down) rejoin before the next
  // street: "stragglers return". The same for any side that survives a battle (the enemy never does).
  stragglers: 0.5,

  // infantry added for a correct Town Crier quiz answer (wrong answer: nothing)
  quizBonus: 4,

  // MUSIC: the fife-and-drum corps (engine: fp-music/music.js, tunes: fp-music/tunes.js). The only place to change
  // what plays and how loud. Volumes are the music bus level (0..1.5; the engine's own default is 0.55) before the
  // game's master gain and limiter. Intensity 0 = one fife and a drum tap on the beat, 0.3 one fife and a snare,
  // 0.5 two fifes and bass, 0.7 two fifes, two snares, 0.85 three fifes, 1 = the full corps (4 fifes, 3 snares,
  // bass). Corps changes land on the next four-bar phrase.
  music: {
    timbre: 'clear',        // fife voice: 'clear' | 'shrill' | 'breathy'
    tuning: 'rope',         // snare: 'rope' (deep rope-tension field drum) | 'tight'
    fifeLevel: 0.7,         // fifes against the drums (1 = engine default); lowered after the owner found the fifes tiring
    maxFifes: 3,            // most fifes in the full corps (1-4)
    volume: { title: 0.38, march: 0.45, lineup: 0.42, battle: 0.55, result: 0.5, victory: 0.48, crier: 0.35 },
    title: 'chester',
    streets: ['roadToBoston', 'whiteCockade', 'welcomeHereAgain', 'successfulCampaign', 'roadToBoston', 'yankeeDoodle'],
    streetMinIntensity: [0, 0, 0, 0, 1, 0],    // street 5 plays Road to Boston again with the full corps
    // [army size, intensity]: the corps grows with the army (the last row whose size is reached applies)
    intensity: [[0, 0], [10, 0.3], [20, 0.5], [35, 0.7], [55, 0.85], [80, 1]],   // person bot: about 6-23 on street 1, 63-92 on 6
    lineupTempo: 75,        // Steuben's common step: the quiet drum beat while the player forms the line
    distantTune: 'britishGrenadiers', distantTempo: 116,
    distantLead: 5,         // the enemy's drums come in this many seconds before the line-up starts by itself
    toArmsDuck: 0.35,       // music level taken away during To Arms (0..1) ...
    battleDuck: 0.3,        // ... and under the long roll for the rest of the battle
    victoryStrainBars: 8    // after a won street: this many bars of the Yankee Doodle B strain under the report
  }
};

// The campaigns table (after FP_DATA so Williamsburg can point at its own lists).
FP_DATA.campaigns = [
  { id: 'williamsburg', name: 'Williamsburg', years: '1775', tier: 0, opens: [], playable: true, tutorial: true,
    theme: 'williamsburg', stageWord: 'Street', crierBand: 'Williamsburg, 1775', heldLine: 'Williamsburg is held',
    flavour: 'Raise the town and hold the streets of the capital.',
    stages: null, startArmy: null, starterDeck: null, featured: null, tunes: null, map: { x: 0.40, y: 0.60 } },
  { id: 'boston', name: 'Boston', years: '1775-76', tier: 1, opens: ['williamsburg'], playable: true,
    theme: 'boston', stageWord: 'Place', crierBand: 'Boston, 1775', heldLine: 'Boston is free',
    flavour: 'Militia farmers besiege the King’s army in Boston.',
    startArmy: { inf: 14, cav: 0, art: 0 }, featured: 'trade', map: { x: 0.76, y: 0.08 },
    starterDeck: ['bos-minutemen', 'bos-meeting', 'bos-post', 'bos-forge', 'bos-knox', 'bos-horse'],
    tunes: ['yankeeDoodle', 'roadToBoston', 'whiteCockade', 'welcomeHereAgain', 'successfulCampaign', 'yankeeDoodle'],
    minIntensity: [0, 0, 0, 0, 0, 1],
    // the enemy: Infantry-heavy regulars (Infantry against Infantry is EVEN: Cannons win it, so trade for guns)
    stages: [
      { id: 'boston-1', name: 'Boston, place 1', gatePairs: 5, reserve: true, deep: true,
        enemy: [{ type: 'inf', n: 10 }, null, { type: 'cav', n: 3 }], enemyReserve: { type: 'art', n: 2 } },
      { id: 'boston-2', name: 'Boston, place 2', gatePairs: 6, reserve: true, deep: true,
        enemy: [{ type: 'inf', n: 12 }, { type: 'cav', n: 5 }, null], enemyReserve: { type: 'art', n: 3 } },
      { id: 'boston-3', name: 'Boston, place 3', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ type: 'art', n: 5 }, { type: 'inf', n: 24 }, null], enemyReserve: { type: 'cav', n: 8 } },
      { id: 'boston-4', name: 'Boston, place 4', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 0,
        enemy: [{ type: 'inf', n: 16 }, { parts: [{ type: 'inf', n: 16 }, { type: 'art', n: 5 }] }, { type: 'cav', n: 11 }] },
      { id: 'boston-5', name: 'Boston, place 5', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 2,
        enemy: [{ type: 'cav', n: 12 }, { type: 'inf', n: 46 }, { type: 'art', n: 8 }], enemyReserve: { type: 'cav', n: 12 } },
      { id: 'boston-6', name: 'Boston, place 6', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ parts: [{ type: 'inf', n: 30 }, { type: 'art', n: 7 }] }, { type: 'cav', n: 22 }, { parts: [{ type: 'inf', n: 30 }, { type: 'art', n: 7 }] }] }
    ] },
  { id: 'trenton', name: 'Trenton and Princeton', short: 'Trenton', years: '1776-77', tier: 1, opens: ['williamsburg'], playable: true,
    theme: 'trenton', stageWord: 'Place', crierBand: 'Trenton, 1776', heldLine: 'Trenton and Princeton are won',
    flavour: 'Across the icy Delaware on Christmas night.',
    startArmy: { inf: 8, cav: 2, art: 3 }, featured: 'risk', map: { x: 0.70, y: 0.34 }, pace: 0.85,
    starterDeck: ['tre-ferry', 'tre-boats', 'tre-light-horse', 'tre-battery', 'tre-ice', 'tre-patrol', 'tre-guns-ice'],
    tunes: ['whiteCockade', 'welcomeHereAgain', 'yankeeDoodle', 'roadToBoston', 'whiteCockade', 'successfulCampaign'],
    minIntensity: [0, 0, 0, 0, 1, 0],
    // smaller lines, shorter streets; Hessian guns stand in the second rank
    stages: [
      { id: 'trenton-1', name: 'Trenton, place 1', gatePairs: 4, reserve: true, deep: true,
        enemy: [{ type: 'cav', n: 5 }, { parts: [{ type: 'inf', n: 8 }, { type: 'art', n: 2 }] }, null] },
      { id: 'trenton-2', name: 'Trenton, place 2', gatePairs: 5, reserve: true, deep: true,
        enemy: [{ type: 'inf', n: 12 }, { type: 'cav', n: 7 }, { type: 'art', n: 3 }] },
      { id: 'trenton-3', name: 'Trenton, place 3', gatePairs: 5, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ type: 'cav', n: 10 }, { parts: [{ type: 'inf', n: 18 }, { type: 'art', n: 5 }] }, null], enemyReserve: { type: 'art', n: 3 } },
      { id: 'trenton-4', name: 'Trenton, place 4', gatePairs: 5, reserve: true, deep: true, fog: true, shown: 2,
        enemy: [{ parts: [{ type: 'inf', n: 12 }, { type: 'art', n: 4 }] }, { type: 'cav', n: 14 }, { parts: [{ type: 'inf', n: 12 }, { type: 'art', n: 4 }] }] },
      { id: 'trenton-5', name: 'Trenton, place 5', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 0,
        enemy: [{ type: 'art', n: 9 }, { parts: [{ type: 'inf', n: 38 }, { type: 'art', n: 9 }] }, { type: 'cav', n: 16 }], enemyReserve: { type: 'cav', n: 16 } },
      { id: 'trenton-6', name: 'Trenton, place 6', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ parts: [{ type: 'inf', n: 26 }, { type: 'art', n: 8 }] }, { type: 'cav', n: 30 }, { parts: [{ type: 'inf', n: 26 }, { type: 'art', n: 8 }] }] }
    ] },
  { id: 'saratoga', name: 'Saratoga', years: '1777', tier: 1, opens: ['williamsburg'], playable: true,
    theme: 'saratoga', stageWord: 'Place', crierBand: 'Saratoga, 1777', heldLine: 'Burgoyne has surrendered',
    flavour: 'Burgoyne marches south from Canada into the woods.',
    startArmy: { inf: 12, cav: 0, art: 4 }, featured: 'mult', map: { x: 0.26, y: 0.08 },
    starterDeck: ['sar-militia', 'sar-riflemen', 'sar-scouts', 'sar-gunpit', 'sar-redoubt', 'sar-levy', 'sar-militia'],
    tunes: ['roadToBoston', 'welcomeHereAgain', 'successfulCampaign', 'whiteCockade', 'roadToBoston', 'yankeeDoodle'],
    minIntensity: [0, 0, 0, 0, 1, 0],
    // a large army with a strong reserve
    stages: [
      { id: 'saratoga-1', name: 'Saratoga, place 1', gatePairs: 5, reserve: true, deep: true,
        enemy: [{ type: 'inf', n: 16 }, null, { type: 'cav', n: 8 }], enemyReserve: { type: 'inf', n: 8 } },
      { id: 'saratoga-2', name: 'Saratoga, place 2', gatePairs: 6, reserve: true, deep: true,
        enemy: [{ type: 'cav', n: 10 }, { type: 'inf', n: 24 }, null], enemyReserve: { type: 'art', n: 5 } },
      { id: 'saratoga-3', name: 'Saratoga, place 3', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 0,
        enemy: [{ type: 'inf', n: 30 }, null, { type: 'art', n: 7 }], enemyReserve: { type: 'cav', n: 14 } },
      { id: 'saratoga-4', name: 'Saratoga, place 4', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ type: 'art', n: 11 }, { type: 'inf', n: 44 }, null], enemyReserve: { type: 'cav', n: 24 } },
      { id: 'saratoga-5', name: 'Saratoga, place 5', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 2,
        enemy: [{ type: 'inf', n: 36 }, { parts: [{ type: 'inf', n: 36 }, { type: 'art', n: 12 }] }, { type: 'cav', n: 20 }], enemyReserve: { type: 'cav', n: 20 } },
      { id: 'saratoga-6', name: 'Saratoga, place 6', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ parts: [{ type: 'inf', n: 36 }, { type: 'art', n: 13 }] }, { type: 'cav', n: 26 }, { parts: [{ type: 'inf', n: 36 }, { type: 'art', n: 13 }] }],
        enemyReserve: { type: 'cav', n: 26 } }
    ] },
  // the mid-to-late tier and the finale: on the map, "to come"
  { id: 'stonypoint', name: 'Stony Point', years: '1779', tier: 2, opens: ['boston', 'trenton', 'saratoga'], playable: false,
    flavour: 'A night assault with the bayonet on the Hudson.', map: { x: 0.30, y: 0.34 } },
  { id: 'marion', name: 'Marion in the swamps', short: 'Marion', years: '1780-81', tier: 2, opens: ['boston', 'trenton', 'saratoga'], playable: false,
    flavour: 'The Swamp Fox strikes and is gone.', map: { x: 0.68, y: 0.88 } },
  { id: 'cowpens', name: 'Cowpens and the Carolinas', short: 'Cowpens', years: '1781', tier: 2, opens: ['boston', 'trenton', 'saratoga'], playable: false,
    flavour: 'Morgan’s line in the back country.', map: { x: 0.26, y: 0.88 } },
  { id: 'yorktown', name: 'Yorktown', years: '1781', tier: 3, opens: ['stonypoint', 'marion', 'cowpens'], playable: false,
    flavour: 'The last siege, with the French at our side.', map: { x: 0.80, y: 0.60 } }
];
if (typeof module !== 'undefined') module.exports = FP_DATA;
