// Fife & Powder: Historic Battles text (data only).
// Research notes and claim-by-claim sources: docs/history-notes-historic-battles.md
// forces.ours / forces.theirs are notes for the game's builder (not shown to players).
var FP_HISTORIC = {
  'breeds-hill': {
    title: 'Breed\'s Hill',
    year: '1775',
    place: 'Charlestown, Massachusetts',
    briefing: 'Your militia dug this redoubt overnight. Now Howe\'s redcoats climb from the shore. Hold Breed\'s Hill.',
    forces: {
      ours: 'American (New England militia), all infantry, NO cavalry. About 1,000 men dug the redoubt overnight; sources give 2,200 to over 3,000 on the peninsula in all, but perhaps half were in action at once (redoubt, breastwork, rail fence, beach wall). Artillery was negligible: a few small field pieces (two at first, perhaps six later) that did little, and all but one were lost. Men on Bunker Hill behind largely failed to come forward, so the real reserve was thin. Powder was desperately short: the redoubt ran out on the third assault and fought on with stones and clubbed muskets.',
      theirs: 'British regulars, about 2,200 to 2,400 landed in waves (grenadiers, light infantry, line companies, marines), with about 400 fresh men for the final assault. NO cavalry. Strong artillery support: about a dozen light field guns and howitzers (hampered by wrong-size shot and boggy ground until the last attack, when they enfiladed the breastwork) plus warships, floating batteries and four 24-pounders on Copp\'s Hill firing from Boston. Three assaults; the reinforcements are what finally carried the hill.'
    },
    afterword: 'The real defenders lost this hill. Twice the redcoats fell back, but on the third assault the redoubt ran out of powder and men fought with stones and musket butts before retreating. Yet the British lost 1,054 killed and wounded, more than twice the American loss. General Clinton called it "a dear bought victory." If you held the hill, you did better than Prescott could.',
    sources: [
      { title: 'NPS: The Battle of Bunker Hill', url: 'https://www.nps.gov/articles/000/the-battle-of-bunker-hill.htm' },
      { title: 'American Battlefield Trust: Bunker Hill', url: 'https://www.battlefields.org/learn/battles/bunker-hill' },
      { title: 'Encyclopedia of the American Revolution (Encyclopedia.com): Bunker Hill, Massachusetts', url: 'https://encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/bunker-hill-massachusetts' }
    ]
  },
  'trenton': {
    title: 'Trenton',
    year: '1776',
    place: 'Trenton, New Jersey',
    briefing: 'Dawn after a night of sleet. Your guns hold the head of King and Queen Streets. Rout the Hessians before they form.',
    forces: {
      ours: 'Continental Army, about 2,400 men in two divisions (Greene down the Pennington Road to the head of King and Queen Streets, Sullivan along the River Road from the west). Unusually artillery-heavy for its size: 18 field guns crossed the Delaware, and guns firing straight down King and Queen Streets decided the fight. No cavalry. Two other columns (Ewing, Cadwalader) failed to cross the icy river, so there was no outside reserve.',
      theirs: 'Hessian garrison of three regiments under Colonel Rall, about 1,500 men, surprised at dawn and trying to form in the streets. Six light guns; two were run out on King Street and abandoned after American guns and infantry hit them, and Rall\'s counterattack to retake them failed. No cavalry in the fight (none of the pages opened mentions any). A good number escaped over the Assunpink; about 900 were captured.'
    },
    afterword: 'In about an hour the garrison was beaten. Hamilton\'s two guns at the head of King Street fired down the packed streets; Colonel Rall\'s counterattack to retake his cannon failed, and he was mortally wounded. Washington reported 23 officers and 886 men taken, with only a few Americans wounded. Many Hessians got away, but the food, clothing and arms left behind helped a ragged army fight on.',
    sources: [
      { title: 'American Battlefield Trust: Trenton', url: 'https://www.battlefields.org/learn/revolutionary-war/battles/trenton' },
      { title: 'American Battlefield Trust: Thunder in New Jersey, Washington\'s Artillery during the Ten Crucial Days', url: 'https://battlefields.org/learn/articles/thunder-new-jersey-washingtons-artillery-during-ten-crucial-days' },
      { title: 'Founders Online: George Washington to John Hancock, 27 December 1776', url: 'https://founders.archives.gov/documents/Washington/03-07-02-0355' },
      { title: 'Mount Vernon: Battle of Trenton', url: 'https://mountvernon.org/encyclopedia/battle-trenton' }
    ]
  },
  'bemis-heights': {
    title: 'Bemis Heights',
    year: '1777',
    place: 'Stillwater, New York',
    briefing: 'Burgoyne\'s column waits in a wheatfield with ten cannon. Strike it before it slips back to its redoubts.',
    forces: {
      ours: 'American army under Gates: Morgan\'s riflemen and Dearborn\'s light infantry, Poor\'s and Learned\'s Continental brigades, plus Albany County and Massachusetts militia. Numbers in action grew through the afternoon to over 8,000. Mainly infantry, with riflemen as skirmishers; no cavalry role; no American guns figure in the field fighting on the pages opened. A big reserve: Arnold led fresh troops in the second wave against the Balcarres and Breymann redoubts.',
      theirs: 'Burgoyne\'s reconnaissance in force, about 1,500 to 1,700 British and German troops (grenadiers, light infantry, line companies, German jaegers and grenadiers), unusually well gunned for its size: ten cannon with about 107 gunners, of which eight were lost by evening. No cavalry role. Outnumbered roughly five to one, with no reserve but the fortified camp behind: the Balcarres redoubt held, but the Breymann redoubt, held by only about 200 Germans and Loyalists with two 6-pounders, fell.'
    },
    afterword: 'Burgoyne\'s probe lasted one afternoon. Riflemen shot down General Simon Fraser as he rallied his men, and eight of the ten British guns were lost. The Balcarres redoubt held, but Arnold, with no command of his own, led a rush into the Breymann redoubt and was shot in the leg. About 630 British and Germans fell to some 150 Americans. Ten days later Burgoyne surrendered.',
    sources: [
      { title: 'NPS Saratoga NHP: Battle of Bemus Heights', url: 'https://www.nps.gov/sara/learn/historyculture/battle-of-bemus-heights.htm' },
      { title: 'American Battlefield Trust: The Battle of Bemis Heights', url: 'https://www.battlefields.org/learn/articles/battle-bemis-heights' },
      { title: 'NPS Saratoga NHP: Tour Stop 5, The Tide Turns', url: 'https://www.nps.gov/places/tour-stop-5-the-tide-turns.htm' },
      { title: 'NPS Saratoga NHP: Tour Stop 7, The Decisive Moment', url: 'https://www.nps.gov/places/tour-stop-7-the-decisive-moment.htm' }
    ]
  },
  'stony-point': {
    title: 'Stony Point',
    year: '1779',
    place: 'Stony Point, New York',
    briefing: 'Midnight. Muskets unloaded, white paper in every hat. Storm the fort on the rock with the bayonet alone.',
    forces: {
      ours: 'Wayne\'s Corps of Light Infantry, about 1,200 to 1,300 hand-picked Continentals, all infantry: NO artillery and NO cavalry in the assault. Two storming columns (about 700 from the south, 300 from the north) went in with MUSKETS UNLOADED and bayonets fixed, each led by axemen and a 20-man forlorn hope; only a centre party of about 150 fired, as a noisy feint. Fought at night; over in about 25 minutes.',
      theirs: 'British garrison of roughly 525 to 600 (mostly the 17th Foot, two grenadier companies of the 71st, a company of Loyal Americans, a Royal Artillery detachment), behind two lines of earthworks and abatis. Strong on paper in artillery (about 15 guns), but in the dark surprise only two fired. No cavalry. The sloop Vulture lay in the river but did not save the post. Nearly the whole garrison was killed, wounded or captured (about 470 to 500 prisoners).'
    },
    afterword: 'Wayne\'s men cut through the abatis and were inside in about twenty-five minutes. Of some fifteen British guns, only two fired. Nearly 500 of the garrison were taken prisoner, and those who gave up were spared. But Washington judged the rock too exposed to British warships: three days later the Americans carried off the guns and stores, wrecked the works and left, and the British moved back in.',
    sources: [
      { title: 'NY State Parks: Stony Point Battlefield State Historic Site', url: 'https://parks.ny.gov/historic-sites/stonypointbattlefield' },
      { title: 'American Battlefield Trust: The Battle of Stony Point', url: 'https://battlefields.org/learn/articles/battle-stony-point' },
      { title: 'American Battlefield Trust: The Battle for Stony Point', url: 'https://www.battlefields.org/learn/articles/stony-point-battle' },
      { title: 'Mount Vernon: Battle of Stony Point', url: 'https://edit.mountvernon.org/digital-encyclopedia/article/battle-of-stony-point' }
    ]
  },
  'cowpens': {
    title: 'Cowpens',
    year: '1781',
    place: 'Cowpens, South Carolina',
    briefing: 'Dawn in a cattle pasture: militia up front, Continentals behind, horsemen hidden. Break Tarleton\'s charge.',
    forces: {
      ours: 'Morgan, about 1,000 men (sources range from 800 to over 1,900; the American Battlefield Trust gives 1,065) in three lines: about 150 riflemen skirmishers in front, about 300 militia under Pickens who fired two volleys and deliberately fell back, then about 550 Continentals under Howard. NO artillery. About 100 cavalry under William Washington hidden in a gully behind a rise as the reserve; they beat off Tarleton\'s dragoons and hit the British flank and rear. The re-formed militia came back in on the other flank.',
      theirs: 'Tarleton, about 1,150: British Legion infantry and dragoons, the 7th Foot (mostly recruits), the 17th Light Dragoons, and two light 3-pounder guns in the centre (both captured). Cavalry-strong, with about 50 dragoons on each flank of the line, but the reserve horse was called up late and many Legion dragoons fled. The 71st Highlanders were the infantry reserve, sent in against the American line. About 80 percent were killed, wounded or captured.'
    },
    afterword: 'Morgan\'s plan worked. The militia fired their two volleys and fell back; Tarleton\'s men, sure the rebels were running, charged into the Continentals\' volley and bayonets, while Washington\'s horsemen and the re-formed militia closed on both flanks. In under an hour Tarleton lost about 110 killed and some 500 to 600 captured; Morgan\'s own losses were light. Morgan called it "a devil of a whipping."',
    sources: [
      { title: 'NPS: Battle of Cowpens', url: 'https://www.nps.gov/articles/000/battle-of-cowpens.htm' },
      { title: 'NPS: British Units at Cowpens', url: 'https://www.nps.gov/articles/000/british-units-at-cowpens.htm' },
      { title: 'American Battlefield Trust: Cowpens', url: 'https://www.battlefields.org/learn/battles/revolutionary-war/cowpens' },
      { title: 'Mount Vernon: Battle of Cowpens', url: 'https://www.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-cowpens' }
    ]
  },
  'redoubt-10': {
    title: 'Redoubt 10, Yorktown',
    year: '1781',
    place: 'Yorktown, Virginia',
    briefing: 'Six signal guns fire into the night. Take Redoubt 10 with unloaded muskets while the French storm No. 9.',
    forces: {
      ours: 'About 400 American light infantry, mostly New Englanders, under Hamilton (two battalions, Gimat\'s and Hamilton\'s own), with a 20-man vanguard, sappers and miners to cut the abatis, and Laurens with about 80 men sent round the rear. MUSKETS UNLOADED, bayonets only. NO artillery or cavalry in the assault itself (the allied siege guns had pounded the redoubts for two days, and the signal was six guns fired at once). Over in under ten minutes.',
      theirs: 'A small British and German garrison under Major Campbell: about 45 to 70 men (Washington\'s diary says about 45; other counts run to 70). No cavalry and no help came; British cannon and musket fire from the main lines, and hand grenades, fell on the attackers. None of the pages opened describes guns firing from inside Redoubt 10. At the same time about 400 French stormed Redoubt 9, held by about 120 British and Germans, in about half an hour and at heavier cost.'
    },
    afterword: 'Hamilton wrote that his men did not wait for the abatis to be cleared; they scrambled through with unloaded muskets and took Redoubt 10 in under ten minutes, sparing "every man, who ceased to resist." The French at Redoubt 9 fought for about half an hour and lost 15 killed and 77 wounded. With both redoubts taken, the siege lines closed in; five days later Cornwallis\'s army surrendered.',
    sources: [
      { title: 'American Battlefield Trust: Fix Bayonets, the Revolution\'s Climactic Assault at Yorktown', url: 'https://www.battlefields.org/learn/articles/fix-bayonets-revolutions-climactic-assault-yorktown' },
      { title: 'Founders Online: Alexander Hamilton to Lafayette, 15 October 1781', url: 'https://founders.archives.gov/documents/Hamilton/01-02-02-1200-0001' },
      { title: 'Journal of the American Revolution: What They Saw and Did at Yorktown\'s Redoubts 9 and 10', url: 'https://allthingsliberty.com/2020/04/what-they-saw-and-did-at-yorktowns-redoubts-9-and-10/' },
      { title: 'NPS Colonial NHP: Chronology of the Siege of Yorktown', url: 'https://www.nps.gov/york/learn/historyculture/siegetimeline.htm' }
    ]
  }
};
