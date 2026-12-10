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
    { id: 'mult-art', set: 'mult', name: 'Gun Foundry', kind: 'mult', factor: 2, cap: 5, unit: 'art', draft: true, text: 'A second gun for every crew' },
    // ---- the tier-2 campaigns and Yorktown (2026-12-09). New kinds: rally (unit 'any': the fewest type when passed),
    // muster (+per for every gate already passed on this place), militia (+value Infantry for ONE battle)
    // Stony Point: a small picked force, Infantry-heavy; rally gates fill what it lacks
    { id: 'stp-light', set: 'stonypoint', name: 'Light Infantry', unit: 'inf', value: 4, text: 'Picked men from every regiment' },
    { id: 'stp-pioneers', set: 'stonypoint', name: 'Pioneers', unit: 'inf', value: 3, text: 'Axemen for the abatis' },
    { id: 'stp-horse', set: 'stonypoint', name: 'Road Patrol', unit: 'cav', value: 2, text: 'Riders hold the roads' },
    { id: 'stp-gun', set: 'stonypoint', name: 'Field Piece', unit: 'art', value: 1, text: 'A gun hauled up behind' },
    { id: 'stp-rally', set: 'stonypoint', name: 'Fall In', kind: 'rally', unit: 'any', value: 3, text: 'Stragglers find their places' },
    { id: 'stp-rally2', set: 'stonypoint', name: 'Forlorn Hope', kind: 'rally', unit: 'any', value: 4, text: 'Volunteers step forward' },
    { id: 'stp-wayne', set: 'stonypoint', name: "Wayne's Column", unit: 'inf', value: 7, draft: true, text: 'Unloaded muskets, fixed bayonets' },
    { id: 'stp-lee', set: 'stonypoint', name: "Lee's Light Horse", unit: 'cav', value: 4, draft: true, text: 'Scouts who found the way in' },
    { id: 'stp-guns', set: 'stonypoint', name: 'Guns on the Point', unit: 'art', value: 3, draft: true, text: 'Their guns turned on them' },
    // Marion: a small fast band, Cavalry-heavy; muster gates grow as the band moves
    { id: 'mar-partisans', set: 'marion', name: 'Partisans', unit: 'inf', value: 3, text: 'Farmers with their own rifles' },
    { id: 'mar-riflemen', set: 'marion', name: 'Swamp Riflemen', unit: 'inf', value: 4, text: 'Men who know the creeks' },
    { id: 'mar-riders', set: 'marion', name: 'Night Riders', unit: 'cav', value: 2, text: 'A raid at first light' },
    { id: 'mar-horse', set: 'marion', name: "Marion's Horse", unit: 'cav', value: 3, text: 'Mounted on swamp ponies' },
    { id: 'mar-swivel', set: 'marion', name: 'Swivel Gun', unit: 'art', value: 1, text: 'A light gun on a flatboat' },
    { id: 'mar-muster', set: 'marion', name: 'Muster at the Ford', kind: 'muster', unit: 'cav', per: 2, text: 'Riders come in as word spreads' },
    { id: 'mar-muster-inf', set: 'marion', name: 'Word in the Swamp', kind: 'muster', unit: 'inf', per: 2, text: 'More men at every halt' },
    { id: 'mar-fox', set: 'marion', name: "The Swamp Fox's Troop", unit: 'cav', value: 5, draft: true, text: 'Marion rides with them' },
    { id: 'mar-township', set: 'marion', name: 'Williamsburg Township', unit: 'inf', value: 6, draft: true, text: 'The township turns out' },
    { id: 'mar-captured', set: 'marion', name: 'Captured Gun', unit: 'art', value: 3, draft: true, text: 'Taken from a Loyalist post' },
    // Cowpens and the Carolinas: a balanced army; militia gates (one battle only)
    { id: 'cow-continentals', set: 'cowpens', name: 'Continentals', unit: 'inf', value: 4, text: 'Maryland and Delaware men' },
    { id: 'cow-riflemen', set: 'cowpens', name: 'Backcountry Rifles', unit: 'inf', value: 3, text: 'Over-mountain men' },
    { id: 'cow-dragoons', set: 'cowpens', name: "Washington's Dragoons", unit: 'cav', value: 3, text: 'William Washington\u2019s horse' },
    { id: 'cow-horse', set: 'cowpens', name: 'Mounted Rifles', unit: 'cav', value: 2, text: 'Riders from the hills' },
    { id: 'cow-gun', set: 'cowpens', name: 'Grasshopper Gun', unit: 'art', value: 1, text: 'A light gun on legs' },
    { id: 'cow-guns', set: 'cowpens', name: 'Field Guns', unit: 'art', value: 2, text: 'Guns from Greene\u2019s army' },
    { id: 'cow-militia', set: 'cowpens', name: "Pickens's Militia", kind: 'militia', unit: 'inf', value: 8, text: 'Two volleys, then home' },
    { id: 'cow-marylanders', set: 'cowpens', name: 'Maryland Line', unit: 'inf', value: 7, draft: true, text: 'The best foot in the army' },
    { id: 'cow-horse-draft', set: 'cowpens', name: 'Legion Horse', unit: 'cav', value: 5, draft: true, text: 'Lee\u2019s Legion rides south' },
    { id: 'cow-greene', set: 'cowpens', name: "Greene's Guns", unit: 'art', value: 3, draft: true, text: 'Guns that kept retreating, and coming back' },
    // Yorktown: the largest army; French allies as plain gates with French names; every kind can appear
    { id: 'yor-continentals', set: 'yorktown', name: 'Continental Line', unit: 'inf', value: 4, text: 'Veterans of six years' },
    { id: 'yor-sappers', set: 'yorktown', name: 'Sappers and Miners', unit: 'inf', value: 3, text: 'Men who dig the parallels' },
    { id: 'yor-lauzun', set: 'yorktown', name: "Lauzun's Legion", unit: 'cav', value: 3, french: true, text: 'French hussars in blue' },
    { id: 'yor-gunners', set: 'yorktown', name: 'French Gunners', unit: 'art', value: 2, french: true, text: 'Gunners of the Auxonne regiment' },
    { id: 'yor-virginia', set: 'yorktown', name: 'Virginia Militia', kind: 'militia', unit: 'inf', value: 8, text: 'Nelson\u2019s men, for one battle' },
    { id: 'yor-rally', set: 'yorktown', name: 'Into the Trenches', kind: 'rally', unit: 'any', value: 3, text: 'Every gap filled' },
    { id: 'yor-regulars', set: 'yorktown', name: 'French Regulars', unit: 'inf', value: 8, french: true, draft: true, text: 'Rochambeau\u2019s regiments march in' },
    { id: 'yor-hussars', set: 'yorktown', name: 'French Hussars', unit: 'cav', value: 5, french: true, draft: true, text: 'Lauzun\u2019s whole legion' },
    { id: 'yor-siege', set: 'yorktown', name: 'French Siege Guns', unit: 'art', value: 4, french: true, draft: true, text: 'Heavy guns landed from the fleet' },
    // the new kinds' own draft cards (as the trade / risk / mult ones above)
    { id: 'rally-5', set: 'rally', name: 'Rally Point', kind: 'rally', unit: 'any', value: 5, draft: true, text: 'The drum calls every man to his place' },
    { id: 'muster-inf', set: 'muster', name: 'Muster Drum', kind: 'muster', unit: 'inf', per: 2, draft: true, text: 'More men at every village' },
    { id: 'muster-cav', set: 'muster', name: 'Muster of Horse', kind: 'muster', unit: 'cav', per: 2, draft: true, text: 'Riders gather on the march' },
    { id: 'militia-inf', set: 'militia', name: 'County Militia', kind: 'militia', unit: 'inf', value: 12, draft: true, text: 'They stand for one fight' }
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
    // rebalanced 2026-12-09 (bots: each alone worth about the same, any three about 40-50% on an early campaign)
    { id: 'powder', name: 'Better powder', text: 'Muskets hit 8% more often; cannons fire 8% faster', mods: { infHit: 1.08, artReload: 0.92 } },
    { id: 'cartridges', name: 'Paper cartridges', text: 'Infantry fire 25% faster', mods: { infReload: 0.75 } },
    { id: 'bayonet', name: 'Bayonet drill', text: 'Infantry hit Cavalry 30% more often', mods: { infVsCav: 1.3 } },
    { id: 'grapeshot', name: 'Grapeshot', text: 'Each cannon ball goes through three more men', mods: { ballKills: 3 } },
    { id: 'sabres', name: 'Sabres and remounts', text: 'Cavalry strike 50% more often', mods: { cavHit: 1.5 } },
    { id: 'surgeon', name: "Surgeon's wagon", text: 'Stragglers: 60% come back, not 50%', stragglers: 0.6 },
    { id: 'scouts', name: 'Scouts', text: 'Scouting costs nobody, and every campaign starts with +5 Cavalry', scoutCost: 0, startAdd: { cav: 5 } },
    { id: 'sergeant', name: 'Recruiting sergeant', text: 'Every campaign starts with +4 Infantry', startAdd: { inf: 4 } }
  ],
  upgradePick: 3,     // cards offered after a campaign win

  // ---------- GATE KINDS (the "new cards"): each early campaign features one ----------
  gateKinds: {
    trade: { name: 'Trade', plural: 'Trade gates', caption: 'Trade gate: lose the troops below, gain those above' },
    risk: { name: 'Risk', plural: 'Risk gates', caption: 'Risk gate: 2 in 3 it pays, 1 in 3 you lose some' },
    mult: { name: 'Multiplier', plural: 'Multiplier gates', caption: 'x2 gate: doubles that troop, up to the cap' },
    rally: { name: 'Rally', plural: 'Rally gates', caption: 'Rally gate: adds to your fewest troop type' },
    muster: { name: 'Muster', plural: 'Muster gates', caption: 'Muster gate: +2 for every gate passed here' },
    militia: { name: 'Militia', plural: 'Militia gates', caption: 'Militia gate: they fight one battle, then go home' }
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
        enemy: [{ type: 'inf', n: 11 }, { type: 'cav', n: 4 }, null], enemyReserve: { type: 'art', n: 2 } },   // eased 2026-12-09
      { id: 'boston-3', name: 'Boston, place 3', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ type: 'art', n: 5 }, { type: 'inf', n: 21 }, null], enemyReserve: { type: 'cav', n: 6 } },   // eased 2026-12-09
      { id: 'boston-4', name: 'Boston, place 4', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 0,
        enemy: [{ type: 'inf', n: 15 }, { parts: [{ type: 'inf', n: 15 }, { type: 'art', n: 5 }] }, { type: 'cav', n: 11 }] },   // eased 2026-12-09 (was a wall)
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
        enemy: [{ type: 'art', n: 9 }, { parts: [{ type: 'inf', n: 35 }, { type: 'art', n: 8 }] }, { type: 'cav', n: 15 }], enemyReserve: { type: 'cav', n: 15 } },   // eased 2026-12-09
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
        enemy: [{ type: 'inf', n: 28 }, null, { type: 'art', n: 7 }], enemyReserve: { type: 'cav', n: 13 } },   // eased 2026-12-09
      { id: 'saratoga-4', name: 'Saratoga, place 4', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ type: 'art', n: 11 }, { type: 'inf', n: 44 }, null], enemyReserve: { type: 'cav', n: 24 } },
      { id: 'saratoga-5', name: 'Saratoga, place 5', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 2,
        enemy: [{ type: 'inf', n: 33 }, { parts: [{ type: 'inf', n: 33 }, { type: 'art', n: 11 }] }, { type: 'cav', n: 18 }], enemyReserve: { type: 'cav', n: 18 } },   // eased 2026-12-09
      { id: 'saratoga-6', name: 'Saratoga, place 6', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ parts: [{ type: 'inf', n: 34 }, { type: 'art', n: 12 }] }, { type: 'cav', n: 24 }, { parts: [{ type: 'inf', n: 34 }, { type: 'art', n: 12 }] }],
        enemyReserve: { type: 'cav', n: 24 } }   // eased 2026-12-09
    ] },
  // ---- the mid-to-late tier (opens when the three early campaigns are won; any order) and the finale ----
  // enemyUpgrades: the enemy's own upgrades from the same list (battle numbers only), shown beside "their line"
  { id: 'stonypoint', name: 'Stony Point', years: '1779', tier: 2, opens: ['boston', 'trenton', 'saratoga'], playable: true,
    theme: 'stonypoint', stageWord: 'Place', crierBand: 'Stony Point, 1779', heldLine: 'Stony Point is taken',
    flavour: 'A night assault with the bayonet on the Hudson.',
    startArmy: { inf: 16, cav: 2, art: 0 }, featured: 'rally', enemyUpgrades: ['grapeshot'], map: { x: 0.30, y: 0.34 },
    starterDeck: ['stp-light', 'stp-pioneers', 'stp-horse', 'stp-gun', 'stp-rally', 'stp-rally2', 'stp-light'],
    tunes: ['whiteCockade', 'roadToBoston', 'welcomeHereAgain', 'successfulCampaign', 'whiteCockade', 'yankeeDoodle'],
    minIntensity: [0, 0, 0, 0, 1, 0],
    // a fort garrison: Cannons in most lanes
    stages: [
      { id: 'stonypoint-1', name: 'Stony Point, place 1', gatePairs: 5, reserve: true, deep: true,
        enemy: [{ type: 'art', n: 3 }, { type: 'inf', n: 12 }, null], enemyReserve: { type: 'cav', n: 5 } },
      { id: 'stonypoint-2', name: 'Stony Point, place 2', gatePairs: 6, reserve: true, deep: true,
        enemy: [{ type: 'art', n: 5 }, { type: 'inf', n: 20 }, { type: 'cav', n: 8 }] },
      { id: 'stonypoint-3', name: 'Stony Point, place 3', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ type: 'art', n: 7 }, { parts: [{ type: 'inf', n: 22 }, { type: 'art', n: 4 }] }, { type: 'cav', n: 10 }], enemyReserve: { type: 'inf', n: 10 } },
      { id: 'stonypoint-4', name: 'Stony Point, place 4', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 0,
        enemy: [{ parts: [{ type: 'inf', n: 24 }, { type: 'art', n: 6 }] }, { type: 'art', n: 10 }, { type: 'cav', n: 18 }], enemyReserve: { type: 'inf', n: 18 } },
      { id: 'stonypoint-5', name: 'Stony Point, place 5', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 2,
        enemy: [{ type: 'art', n: 14 }, { parts: [{ type: 'inf', n: 40 }, { type: 'art', n: 11 }] }, { type: 'cav', n: 22 }], enemyReserve: { type: 'cav', n: 20 } },
      { id: 'stonypoint-6', name: 'Stony Point, place 6', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ parts: [{ type: 'inf', n: 36 }, { type: 'art', n: 13 }] }, { type: 'art', n: 15 }, { parts: [{ type: 'inf', n: 36 }, { type: 'art', n: 13 }] }],
        enemyReserve: { type: 'cav', n: 30 } }
    ] },
  { id: 'marion', name: 'Marion in the swamps', short: 'Marion', years: '1780-81', tier: 2, opens: ['boston', 'trenton', 'saratoga'], playable: true,
    theme: 'marion', stageWord: 'Place', crierBand: 'The Low Country, 1780', heldLine: 'The low country is ours',
    flavour: 'The Swamp Fox strikes and is gone.',
    startArmy: { inf: 5, cav: 9, art: 1 }, featured: 'muster', enemyUpgrades: ['sabres'], map: { x: 0.68, y: 0.88 }, pace: 0.85,
    starterDeck: ['mar-partisans', 'mar-riflemen', 'mar-riders', 'mar-horse', 'mar-swivel', 'mar-muster', 'mar-muster-inf'],
    tunes: ['welcomeHereAgain', 'whiteCockade', 'yankeeDoodle', 'roadToBoston', 'welcomeHereAgain', 'successfulCampaign'],
    minIntensity: [0, 0, 0, 0, 1, 0],
    // mixed detachments, Tarleton's style of dragoons prominent; short places
    stages: [
      { id: 'marion-1', name: 'Marion, place 1', gatePairs: 4, reserve: true, deep: true,
        enemy: [{ type: 'cav', n: 6 }, { type: 'inf', n: 8 }, null], enemyReserve: { type: 'art', n: 2 } },
      { id: 'marion-2', name: 'Marion, place 2', gatePairs: 5, reserve: true, deep: true,
        enemy: [{ type: 'inf', n: 12 }, { type: 'cav', n: 10 }, { type: 'art', n: 3 }] },
      { id: 'marion-3', name: 'Marion, place 3', gatePairs: 5, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ type: 'art', n: 5 }, { type: 'cav', n: 18 }, { type: 'inf', n: 16 }], enemyReserve: { type: 'cav', n: 9 } },
      { id: 'marion-4', name: 'Marion, place 4', gatePairs: 5, reserve: true, deep: true, fog: true, shown: 2,
        enemy: [{ parts: [{ type: 'inf', n: 18 }, { type: 'art', n: 6 }] }, { type: 'cav', n: 16 }, { type: 'cav', n: 16 }], enemyReserve: { type: 'inf', n: 14 } },
      { id: 'marion-5', name: 'Marion, place 5', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 0,
        enemy: [{ type: 'cav', n: 24 }, { parts: [{ type: 'inf', n: 36 }, { type: 'art', n: 10 }] }, { type: 'art', n: 10 }], enemyReserve: { type: 'cav', n: 24 } },
      { id: 'marion-6', name: 'Marion, place 6', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ parts: [{ type: 'inf', n: 32 }, { type: 'art', n: 10 }] }, { type: 'cav', n: 33 }, { parts: [{ type: 'inf', n: 32 }, { type: 'art', n: 10 }] }],
        enemyReserve: { type: 'cav', n: 33 } }
    ] },
  { id: 'cowpens', name: 'Cowpens and the Carolinas', short: 'Cowpens', years: '1781', tier: 2, opens: ['boston', 'trenton', 'saratoga'], playable: true,
    theme: 'cowpens', stageWord: 'Place', crierBand: 'The Carolinas, 1781', heldLine: 'The Carolinas are won back',
    flavour: 'Morgan’s line in the back country.',
    startArmy: { inf: 10, cav: 5, art: 3 }, featured: 'militia', enemyUpgrades: ['bayonet'], map: { x: 0.26, y: 0.88 },
    starterDeck: ['cow-continentals', 'cow-riflemen', 'cow-dragoons', 'cow-horse', 'cow-gun', 'cow-guns', 'cow-militia'],
    tunes: ['roadToBoston', 'yankeeDoodle', 'whiteCockade', 'successfulCampaign', 'roadToBoston', 'welcomeHereAgain'],
    minIntensity: [0, 0, 0, 0, 1, 0],
    // the strongest regular lines so far, every place with a full reserve
    stages: [
      { id: 'cowpens-1', name: 'Cowpens, place 1', gatePairs: 5, reserve: true, deep: true,
        enemy: [{ type: 'inf', n: 14 }, null, { type: 'cav', n: 7 }], enemyReserve: { type: 'art', n: 3 } },
      { id: 'cowpens-2', name: 'Cowpens, place 2', gatePairs: 6, reserve: true, deep: true,
        enemy: [{ type: 'cav', n: 10 }, { type: 'inf', n: 22 }, null], enemyReserve: { type: 'art', n: 5 } },
      { id: 'cowpens-3', name: 'Cowpens, place 3', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 0,
        enemy: [{ type: 'inf', n: 26 }, { type: 'art', n: 7 }, null], enemyReserve: { type: 'cav', n: 14 } },
      { id: 'cowpens-4', name: 'Cowpens, place 4', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ type: 'art', n: 8 }, { parts: [{ type: 'inf', n: 26 }, { type: 'art', n: 5 }] }, { type: 'cav', n: 12 }], enemyReserve: { type: 'cav', n: 12 } },
      { id: 'cowpens-5', name: 'Cowpens, place 5', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 2,
        enemy: [{ type: 'inf', n: 30 }, { parts: [{ type: 'inf', n: 30 }, { type: 'art', n: 10 }] }, { type: 'cav', n: 19 }], enemyReserve: { type: 'cav', n: 19 } },
      { id: 'cowpens-6', name: 'Cowpens, place 6', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ parts: [{ type: 'inf', n: 34 }, { type: 'art', n: 12 }] }, { type: 'cav', n: 23 }, { parts: [{ type: 'inf', n: 34 }, { type: 'art', n: 12 }] }],
        enemyReserve: { type: 'cav', n: 23 } }
    ] },
  { id: 'yorktown', name: 'Yorktown', years: '1781', tier: 3, opens: ['stonypoint', 'marion', 'cowpens'], playable: true, finale: true,
    theme: 'yorktown', stageWord: 'Place', crierBand: 'Yorktown, 1781', heldLine: 'Cornwallis has surrendered',
    flavour: 'The last siege, with the French at our side.',
    startArmy: { inf: 22, cav: 8, art: 5 }, featured: null, enemyUpgrades: ['powder', 'grapeshot'], map: { x: 0.80, y: 0.60 },
    starterDeck: ['yor-continentals', 'yor-sappers', 'yor-lauzun', 'yor-gunners', 'yor-virginia', 'yor-rally', 'yor-continentals'],
    tunes: ['yankeeDoodle', 'roadToBoston', 'whiteCockade', 'welcomeHereAgain', 'successfulCampaign', 'chester'],
    minIntensity: [0, 0, 0, 0, 1, 1],
    // the largest lines in the game, every place with a reserve
    stages: [
      { id: 'yorktown-1', name: 'Yorktown, place 1', gatePairs: 5, reserve: true, deep: true,
        enemy: [{ type: 'inf', n: 18 }, { type: 'art', n: 4 }, { type: 'cav', n: 8 }], enemyReserve: { type: 'inf', n: 8 } },
      { id: 'yorktown-2', name: 'Yorktown, place 2', gatePairs: 6, reserve: true, deep: true,
        enemy: [{ type: 'cav', n: 12 }, { parts: [{ type: 'inf', n: 24 }, { type: 'art', n: 5 }] }, null], enemyReserve: { type: 'cav', n: 10 } },
      { id: 'yorktown-3', name: 'Yorktown, place 3', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ type: 'art', n: 8 }, { parts: [{ type: 'inf', n: 30 }, { type: 'art', n: 6 }] }, { type: 'cav', n: 14 }], enemyReserve: { type: 'inf', n: 14 } },
      { id: 'yorktown-4', name: 'Yorktown, place 4', gatePairs: 6, reserve: true, deep: true, fog: true, shown: 2,
        enemy: [{ parts: [{ type: 'inf', n: 24 }, { type: 'art', n: 7 }] }, { type: 'cav', n: 18 }, { parts: [{ type: 'inf', n: 24 }, { type: 'art', n: 7 }] }], enemyReserve: { type: 'cav', n: 14 } },
      { id: 'yorktown-5', name: 'Yorktown, place 5', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 0,
        enemy: [{ type: 'art', n: 14 }, { parts: [{ type: 'inf', n: 44 }, { type: 'art', n: 12 }] }, { type: 'cav', n: 26 }], enemyReserve: { type: 'cav', n: 26 } },
      { id: 'yorktown-6', name: 'Yorktown, place 6', gatePairs: 7, reserve: true, deep: true, fog: true, shown: 1,
        enemy: [{ parts: [{ type: 'inf', n: 36 }, { type: 'art', n: 12 }] }, { type: 'cav', n: 28 }, { parts: [{ type: 'inf', n: 36 }, { type: 'art', n: 12 }] }],
        enemyReserve: { type: 'cav', n: 28 } }
    ] }
];
// ---------- QUICK PLAY (2026-12-10, BRIEF-quick-play.md): Historic Battles. Six preset fights with FIXED armies on both
// sides (the player forms the line, uses the reserve and fights). Text (title, year, briefing, forces notes, afterword,
// sources) is in historic-battles.js (FP_HISTORIC, the history agent's file); these are the game's numbers. Compositions
// follow its `forces` notes loosely (stylised, not simulations). medals: soldiers of ours left standing for silver and
// gold (a win is bronze), tuned to the bots (tools/quick-bot.js historic).
FP_DATA.historic = [
  // ours all Infantry and two weak guns; theirs Infantry with strong Cannons and a fresh Infantry reserve, no Cavalry
  { id: 'breeds-hill', theme: 'boston', tune: 'yankeeDoodle', year: '1775', title: "Breed's Hill",
    army: { inf: 54, cav: 0, art: 2 },
    enemy: [{ parts: [{ type: 'inf', n: 24 }, { type: 'art', n: 4 }] }, { type: 'art', n: 4 }, null],
    enemyReserve: { type: 'inf', n: 24 }, medals: { silver: 17, gold: 24 } },
  // ours Infantry with plenty of Cannons, no Cavalry; theirs Infantry with a few Cannons run out in the street
  { id: 'trenton', theme: 'trenton', tune: 'whiteCockade', year: '1776', title: 'Trenton',
    army: { inf: 34, cav: 0, art: 12 },
    enemy: [{ type: 'inf', n: 30 }, { parts: [{ type: 'inf', n: 30 }, { type: 'art', n: 5 }] }, null],
    enemyReserve: null, medals: { silver: 14, gold: 20 } },
  // ours all Infantry (a big reserve: the second wave); theirs smaller, unusually many Cannons, no Cavalry
  { id: 'bemis-heights', theme: 'saratoga', tune: 'roadToBoston', year: '1777', title: 'Bemis Heights',
    army: { inf: 64, cav: 0, art: 0 },
    enemy: [{ parts: [{ type: 'inf', n: 16 }, { type: 'art', n: 7 }] }, null, { parts: [{ type: 'inf', n: 16 }, { type: 'art', n: 7 }] }],
    enemyReserve: null, medals: { silver: 16, gold: 22 } },
  // ours Infantry only (the bayonet); theirs a smaller garrison with many Cannons
  { id: 'stony-point', theme: 'stonypoint', tune: 'whiteCockade', year: '1779', title: 'Stony Point',
    army: { inf: 52, cav: 0, art: 0 },
    enemy: [{ type: 'art', n: 5 }, { parts: [{ type: 'inf', n: 13 }, { type: 'art', n: 5 }] }, { type: 'inf', n: 13 }],
    enemyReserve: null, medals: { silver: 13, gold: 19 } },
  // ours Infantry in depth and a Cavalry reserve, no Cannons; theirs Cavalry on both flanks, two small guns, an Infantry reserve
  { id: 'cowpens', theme: 'cowpens', tune: 'roadToBoston', year: '1781', title: 'Cowpens',
    army: { inf: 52, cav: 14, art: 0 },
    enemy: [{ type: 'cav', n: 14 }, { parts: [{ type: 'inf', n: 24 }, { type: 'art', n: 2 }] }, { type: 'cav', n: 14 }],
    enemyReserve: { type: 'inf', n: 24 }, medals: { silver: 21, gold: 30 } },
  // ours Infantry only; theirs a small garrison (the short, sharp one)
  { id: 'redoubt-10', theme: 'yorktown', tune: 'yankeeDoodle', year: '1781', title: 'Redoubt No. 10',
    army: { inf: 30, cav: 0, art: 0 },
    enemy: [null, { parts: [{ type: 'inf', n: 18 }, { type: 'art', n: 4 }] }, null],
    enemyReserve: null, medals: { silver: 8, gold: 13 } }
];
// SKIRMISH-BEGIN (generated by tools/skirmish-data.sh: the army and gates a person-like player brings to each place)
FP_DATA.skirmish = {"williamsburg":[{"army":{"inf":6,"cav":0,"art":0},"deck":["muster-ground","tavern-recruiting","saddlers-shop","livery-stable","wheelwright","foundry"]},{"army":{"inf":21,"cav":0,"art":0},"deck":["muster-ground","tavern-recruiting","saddlers-shop","livery-stable","wheelwright","foundry","powder-magazine"]},{"army":{"inf":28,"cav":1,"art":8},"deck":["muster-ground","tavern-recruiting","saddlers-shop","livery-stable","wheelwright","foundry","powder-magazine","public-armoury"]},{"army":{"inf":27,"cav":2,"art":19},"deck":["muster-ground","tavern-recruiting","saddlers-shop","livery-stable","wheelwright","foundry","powder-magazine","public-armoury","raleigh-tavern"]},{"army":{"inf":40,"cav":2,"art":13},"deck":["muster-ground","tavern-recruiting","saddlers-shop","livery-stable","wheelwright","foundry","powder-magazine","public-armoury","raleigh-tavern","palace-stables"]},{"army":{"inf":45,"cav":7,"art":9},"deck":["muster-ground","tavern-recruiting","saddlers-shop","livery-stable","wheelwright","foundry","powder-magazine","powder-magazine","raleigh-tavern","palace-stables","palace-stables"]}],"boston":[{"army":{"inf":14,"cav":0,"art":0},"deck":["bos-minutemen","bos-meeting","bos-post","bos-forge","bos-knox","bos-horse"]},{"army":{"inf":16,"cav":0,"art":4},"deck":["bos-minutemen","bos-meeting","bos-post","bos-forge","bos-knox","bos-horse","trade-art"]},{"army":{"inf":13,"cav":1,"art":15},"deck":["bos-minutemen","bos-meeting","bos-post","bos-forge","bos-knox","bos-horse","bos-ticonderoga","trade-art"]},{"army":{"inf":9,"cav":1,"art":26},"deck":["bos-minutemen","bos-meeting","bos-post","bos-forge","bos-knox","bos-horse","bos-ticonderoga","trade-art","bos-stables"]},{"army":{"inf":9,"cav":1,"art":32},"deck":["bos-minutemen","bos-meeting","bos-post","bos-forge","bos-knox","bos-horse","bos-ticonderoga","bos-ticonderoga","bos-stables","bos-stables"]},{"army":{"inf":12,"cav":12,"art":29},"deck":["bos-minutemen","bos-meeting","bos-post","bos-forge","bos-knox","bos-horse","bos-ticonderoga","bos-ticonderoga","bos-stables","bos-stables","bos-green-dragon"]}],"trenton":[{"army":{"inf":8,"cav":2,"art":3},"deck":["tre-ferry","tre-boats","tre-light-horse","tre-battery","tre-ice","tre-patrol","tre-guns-ice"]},{"army":{"inf":17,"cav":2,"art":3},"deck":["tre-ferry","tre-boats","tre-light-horse","tre-battery","tre-ice","tre-patrol","tre-guns-ice","risk-art"]},{"army":{"inf":25,"cav":2,"art":10},"deck":["tre-ferry","tre-boats","tre-light-horse","tre-battery","tre-ice","tre-patrol","tre-guns-ice","risk-art","risk-cav"]},{"army":{"inf":20,"cav":7,"art":13},"deck":["tre-ferry","tre-boats","tre-light-horse","tre-battery","tre-ice","tre-patrol","tre-guns-ice","risk-art","risk-cav","risk-cav"]},{"army":{"inf":17,"cav":12,"art":16},"deck":["tre-ferry","tre-boats","tre-light-horse","tre-battery","tre-ice","tre-patrol","tre-guns-ice","risk-art","risk-cav","risk-cav","risk-cav"]},{"army":{"inf":22,"cav":23,"art":12},"deck":["tre-ferry","tre-boats","tre-light-horse","tre-battery","tre-ice","tre-patrol","tre-guns-ice","risk-art","risk-cav","risk-cav","risk-cav","tre-continentals"]}],"saratoga":[{"army":{"inf":12,"cav":0,"art":4},"deck":["sar-militia","sar-riflemen","sar-scouts","sar-gunpit","sar-redoubt","sar-levy","sar-militia"]},{"army":{"inf":18,"cav":0,"art":7},"deck":["sar-militia","sar-riflemen","sar-scouts","sar-gunpit","sar-redoubt","sar-levy","sar-militia","mult-art"]},{"army":{"inf":20,"cav":0,"art":16},"deck":["sar-militia","sar-riflemen","sar-scouts","sar-gunpit","sar-redoubt","sar-levy","sar-militia","mult-art","mult-art"]},{"army":{"inf":21,"cav":0,"art":27},"deck":["sar-militia","sar-riflemen","sar-scouts","sar-gunpit","sar-redoubt","sar-levy","sar-militia","mult-art","mult-art","mult-art"]},{"army":{"inf":19,"cav":0,"art":36},"deck":["sar-militia","sar-riflemen","sar-scouts","sar-gunpit","sar-redoubt","sar-levy","sar-militia","mult-art","mult-art","mult-art","mult-inf"]},{"army":{"inf":41,"cav":0,"art":31},"deck":["sar-militia","sar-riflemen","sar-scouts","sar-gunpit","sar-redoubt","sar-levy","sar-militia","mult-art","mult-art","mult-art","mult-inf","mult-inf"]}],"stonypoint":[{"army":{"inf":16,"cav":2,"art":0},"deck":["stp-light","stp-pioneers","stp-horse","stp-gun","stp-rally","stp-rally2","stp-light"]},{"army":{"inf":20,"cav":7,"art":7},"deck":["stp-light","stp-pioneers","stp-horse","stp-gun","stp-rally","stp-rally2","stp-light","mult-art"]},{"army":{"inf":24,"cav":8,"art":17},"deck":["stp-light","stp-pioneers","stp-horse","stp-gun","stp-rally","stp-rally2","stp-light","mult-art","mult-art"]},{"army":{"inf":23,"cav":14,"art":25},"deck":["stp-light","stp-pioneers","stp-horse","stp-gun","stp-rally","stp-rally2","stp-light","mult-art","mult-art","mult-cav"]},{"army":{"inf":21,"cav":18,"art":27},"deck":["stp-light","stp-pioneers","stp-horse","stp-gun","stp-rally","stp-rally2","stp-light","mult-art","mult-art","mult-cav","mult-inf"]},{"army":{"inf":38,"cav":19,"art":22},"deck":["stp-light","stp-pioneers","stp-horse","stp-gun","stp-rally","stp-rally2","stp-light","mult-art","mult-art","mult-cav","mult-inf","mult-cav"]}],"marion":[{"army":{"inf":5,"cav":9,"art":1},"deck":["mar-partisans","mar-riflemen","mar-riders","mar-horse","mar-swivel","mar-muster","mar-muster-inf"]},{"army":{"inf":15,"cav":12,"art":1},"deck":["mar-partisans","mar-riflemen","mar-riders","mar-horse","mar-swivel","mar-muster","mar-muster-inf","mult-inf"]},{"army":{"inf":31,"cav":12,"art":3},"deck":["mar-partisans","mar-riflemen","mar-riders","mar-horse","mar-swivel","mar-muster","mar-muster-inf","mult-inf","mult-inf"]},{"army":{"inf":52,"cav":11,"art":4},"deck":["mar-partisans","mar-riflemen","mar-riders","mar-horse","mar-swivel","mar-muster","mar-muster-inf","mult-inf","mult-inf","mar-captured"]},{"army":{"inf":66,"cav":7,"art":6},"deck":["mar-partisans","mar-riflemen","mar-riders","mar-horse","mar-swivel","mar-muster","mar-muster-inf","mult-inf","mult-inf","mar-captured","mult-cav"]},{"army":{"inf":83,"cav":9,"art":6},"deck":["mar-partisans","mar-riflemen","mar-riders","mar-horse","mar-swivel","mar-muster","mar-muster-inf","mult-inf","mult-inf","mar-captured","mult-cav","mult-cav"]}],"cowpens":[{"army":{"inf":10,"cav":5,"art":3},"deck":["cow-continentals","cow-riflemen","cow-dragoons","cow-horse","cow-gun","cow-guns","cow-militia"]},{"army":{"inf":15,"cav":8,"art":7},"deck":["cow-continentals","cow-riflemen","cow-dragoons","cow-horse","cow-gun","cow-guns","cow-militia","risk-art"]},{"army":{"inf":15,"cav":7,"art":15},"deck":["cow-continentals","cow-riflemen","cow-dragoons","cow-horse","cow-gun","cow-guns","cow-militia","risk-art","mult-art"]},{"army":{"inf":17,"cav":4,"art":28},"deck":["cow-continentals","cow-riflemen","cow-dragoons","cow-horse","cow-gun","cow-guns","cow-militia","risk-art","mult-art","risk-cav"]},{"army":{"inf":15,"cav":7,"art":34},"deck":["cow-continentals","cow-riflemen","cow-dragoons","cow-horse","cow-gun","cow-guns","cow-militia","risk-art","mult-art","risk-cav","cow-marylanders"]},{"army":{"inf":26,"cav":8,"art":30},"deck":["cow-continentals","cow-riflemen","cow-dragoons","cow-horse","cow-gun","cow-guns","cow-militia","mult-art","mult-art","risk-cav","cow-marylanders","mult-inf"]}],"yorktown":[{"army":{"inf":26,"cav":13,"art":5},"deck":["yor-continentals","yor-sappers","yor-lauzun","yor-gunners","yor-virginia","yor-rally","yor-continentals"]},{"army":{"inf":32,"cav":11,"art":12},"deck":["yor-continentals","yor-sappers","yor-lauzun","yor-gunners","yor-virginia","yor-rally","yor-continentals","mult-art"]},{"army":{"inf":33,"cav":12,"art":18},"deck":["yor-continentals","yor-sappers","yor-lauzun","yor-gunners","yor-virginia","yor-rally","yor-continentals","mult-art","mult-art"]},{"army":{"inf":31,"cav":16,"art":26},"deck":["yor-continentals","yor-sappers","yor-lauzun","yor-gunners","yor-virginia","yor-rally","yor-continentals","mult-art","mult-art","mult-cav"]},{"army":{"inf":29,"cav":20,"art":29},"deck":["yor-continentals","yor-sappers","yor-lauzun","yor-gunners","yor-virginia","yor-rally","yor-continentals","mult-art","mult-art","mult-cav","muster-cav"]},{"army":{"inf":34,"cav":31,"art":24},"deck":["yor-continentals","yor-sappers","yor-lauzun","yor-gunners","yor-virginia","yor-rally","yor-continentals","mult-art","mult-art","mult-cav","muster-cav","mult-inf"]}]};
// SKIRMISH-END
if (typeof module !== 'undefined') module.exports = FP_DATA;
