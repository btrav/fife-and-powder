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
      label: '+3', text: 'Smiths mend muskets and guns' }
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
if (typeof module !== 'undefined') module.exports = FP_DATA;
