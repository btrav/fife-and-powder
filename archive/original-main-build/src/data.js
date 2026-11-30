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

  // enemy: [left, centre, right]; a column is { type, n } or a mixed column { parts: [{ type, n }, { type, n }] }
  // (first part in front). `fog`: from this street the preview (draft screen and march) shows only column
  // `shown`; the rest show "?" and the total head-count. The whole line is always revealed on arrival.
  // Rough worth per soldier: Infantry 1, Cavalry 1.5, Cannon 2.2.
  stages: [
    { id: 'the-wharf',             name: 'College Landing',        gatePairs: 5, gateTypes: ['inf', 'cav'],
      enemy: [{ type: 'cav', n: 6 }, null, { type: 'art', n: 3, first: 1.8 }] },   // green gunners: slow first shot
    { id: 'market-square',         name: 'Market Square',          gatePairs: 6,
      enemy: [{ type: 'cav', n: 8 }, { type: 'inf', n: 13 }, { type: 'art', n: 3 }] },
    { id: 'duke-of-gloucester-st', name: 'Duke of Gloucester St.', gatePairs: 6, reserve: true,
      enemy: [{ type: 'inf', n: 22 }, { type: 'cav', n: 10 }, { type: 'art', n: 4 }] },
    { id: 'courthouse-green',      name: 'The Courthouse',         gatePairs: 6, reserve: true, fog: true, shown: 1,
      enemy: [{ type: 'art', n: 11 }, { type: 'cav', n: 30 }, { type: 'inf', n: 54 }] },
    { id: 'the-capitol',           name: 'The Capitol',            gatePairs: 7, reserve: true, fog: true, shown: 2,
      enemy: [{ type: 'inf', n: 42 }, { parts: [{ type: 'inf', n: 23 }, { type: 'art', n: 11 }] }, { type: 'cav', n: 29 }] },
    { id: 'governors-palace',      name: "Governor's Palace",      gatePairs: 7, reserve: true, fog: true, shown: 0,
      enemy: [{ type: 'cav', n: 32 }, { parts: [{ type: 'inf', n: 37 }, { type: 'art', n: 10 }] }, { type: 'art', n: 10 }] },
  ],

  // scouting (streets with fog): soldiers lost, taken from `scoutType` (or, if you have fewer than that many of it,
  // from your most numerous type), and the chance both hidden columns are revealed (otherwise one)
  scoutCost: 2,
  scoutType: 'inf',
  scoutBoth: 0.6,

  // infantry added for a correct Town Crier quiz answer (wrong answer: nothing)
  quizBonus: 4
};
if (typeof module !== 'undefined') module.exports = FP_DATA;
