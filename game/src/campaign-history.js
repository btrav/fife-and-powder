// Fife & Powder: campaign places and Town Crier history lessons (data only).
// Research notes and claim-by-claim sources: docs/history-notes-campaigns.md
var FP_CAMPAIGN_HISTORY = {
  boston: {
    name: 'Boston',
    years: '1775-76',
    flavour: 'From Lexington Green to the heights over Boston: militia farmers besiege the King\'s army.',
    places: [
      { id: 'lexington-green', name: 'Lexington Green' },
      { id: 'north-bridge', name: 'Concord\'s North Bridge' },
      { id: 'breeds-hill', name: 'Breed\'s Hill' },
      { id: 'cambridge-camp', name: 'Cambridge Camp' },
      { id: 'knox-guns', name: 'Knox\'s Noble Train' },
      { id: 'dorchester-heights', name: 'Dorchester Heights' }
    ],
    lessons: [
      // ---- lexington-green ----
      {
        id: 'prince-estabrook',
        stageId: 'lexington-green',
        title: 'Prince Estabrook Stands Firm',
        body: 'Prince Estabrook was an enslaved man in Lexington who mustered with Captain John Parker\'s militia on the Green on April 19, 1775. When the shooting started, a musket ball struck him in the left shoulder. He recovered, served several more tours in the war, and came home to Lexington a free man.',
        quiz: {
          question: 'Where was Prince Estabrook wounded on Lexington Green?',
          options: ['In the right foot', 'In the left shoulder', 'He was not hurt'],
          answerIndex: 1
        },
        sources: [
          { title: 'NPS Minute Man NHP: Prince Estabrook of Lexington', url: 'https://www.nps.gov/people/prince-estabrook-of-lexington.htm' },
          { title: 'American Battlefield Trust: Prince Estabrook', url: 'https://www.battlefields.org/learn/biographies/prince-estabrook' }
        ]
      },
      {
        id: 'who-fired-first',
        stageId: 'lexington-green',
        title: 'Who Fired First?',
        body: 'Just before dawn on April 19, 1775, about 77 Lexington militiamen stood on the Green as a far larger British force marched in. A British officer ordered them to disperse, and then shots rang out. Eight Lexington men were killed and others wounded. To this day, no one knows for sure which side fired the first shot.',
        quiz: {
          question: 'Who fired the first shot on Lexington Green?',
          options: ['Captain John Parker', 'A British drummer', 'No one knows for sure'],
          answerIndex: 2
        },
        sources: [
          { title: 'Mass Moments: Battle Begins on Lexington Common', url: 'https://www.massmoments.org/moment-details/battle-begins-on-lexington-common.html' },
          { title: 'American Battlefield Trust: Lexington Green, First Blood in the Pre-Dawn Gloom', url: 'https://www.battlefields.org/learn/articles/lexington-green-first-blood-pre-dawn-gloom' },
          { title: 'American Battlefield Trust: Lexington and Concord', url: 'https://www.battlefields.org/learn/battles/lexington-and-concord' }
        ]
      },

      // ---- north-bridge ----
      {
        id: 'isaac-davis',
        stageId: 'north-bridge',
        title: 'The Captain from Acton',
        body: 'Isaac Davis, a 30-year-old farmer and blacksmith, captained about 40 minute men from the town of Acton. At Concord\'s North Bridge on the morning of April 19, 1775, his company led the column toward the British. Davis was shot through the chest and died at once, the first colonial officer killed in the Revolution.',
        quiz: {
          question: 'What was Isaac Davis\'s trade?',
          options: ['Farmer and blacksmith', 'Printer', 'Sea captain'],
          answerIndex: 0
        },
        sources: [
          { title: 'NPS Minute Man NHP: Captain Isaac Davis', url: 'https://www.nps.gov/people/captain-isaac-davis.htm' },
          { title: 'American Battlefield Trust: Lexington and Concord', url: 'https://www.battlefields.org/learn/battles/lexington-and-concord' }
        ]
      },
      {
        id: 'shot-heard-round',
        stageId: 'north-bridge',
        title: 'A Line Written Later',
        body: 'Nobody at the North Bridge in 1775 spoke of "the shot heard round the world." The phrase comes from Ralph Waldo Emerson\'s Concord Hymn, sung on July 4, 1837, when the town dedicated a monument by the bridge, 62 years after the fight. The real volley at the bridge killed three British soldiers and wounded nine.',
        quiz: {
          question: 'Where does the phrase "shot heard round the world" come from?',
          options: ['A British officer\'s diary', 'A poem sung in 1837', 'Paul Revere\'s letters'],
          answerIndex: 1
        },
        sources: [
          { title: 'NPS Minute Man NHP: 1836 Battle Monument', url: 'https://www.nps.gov/places/1836-battle-monument.htm' },
          { title: 'American Battlefield Trust: Concord Hymn', url: 'https://www.battlefields.org/learn/primary-sources/concord-hymn' },
          { title: 'American Battlefield Trust: Lexington and Concord', url: 'https://www.battlefields.org/learn/battles/lexington-and-concord' }
        ]
      },

      // ---- breeds-hill ----
      {
        id: 'breeds-not-bunker',
        stageId: 'breeds-hill',
        title: 'The Wrong Hill\'s Name',
        body: 'The Battle of Bunker Hill was fought mostly on Breed\'s Hill, its lower neighbour closer to the Charles River. Around midnight on June 16, 1775, hundreds of colonial soldiers dug a fort there with picks and shovels. The next day the British took the hill only after the defenders ran low on ammunition, and they suffered 1,054 casualties doing it.',
        quiz: {
          question: 'On which hill was most of the fighting?',
          options: ['Bunker Hill', 'Beacon Hill', 'Breed\'s Hill'],
          answerIndex: 2
        },
        sources: [
          { title: 'NPS: The Battle of Bunker Hill', url: 'https://www.nps.gov/articles/000/the-battle-of-bunker-hill.htm' },
          { title: 'American Battlefield Trust: Bunker Hill', url: 'https://www.battlefields.org/learn/battles/bunker-hill' }
        ]
      },
      {
        id: 'salem-poor',
        stageId: 'breeds-hill',
        title: 'Salem Poor\'s Petition',
        body: 'Salem Poor was born enslaved in Andover and bought his own freedom in 1769 for 27 pounds, about a year\'s wages. He fought at Bunker Hill in June 1775. That December, fourteen officers asked the Massachusetts legislature to reward him, writing that he had behaved "like an Experienced officer." The legislature never acted on it.',
        quiz: {
          question: 'What did fourteen officers ask the legislature to do for Salem Poor?',
          options: ['Reward him for his conduct', 'Send him home', 'Give him a ship'],
          answerIndex: 0
        },
        sources: [
          { title: 'NPS: Salem Poor, Patriot of Bunker Hill', url: 'https://www.nps.gov/articles/000/salem-poor-patriot-of-bunker-hill.htm' },
          { title: 'American Battlefield Trust: Salem Poor', url: 'https://www.battlefields.org/learn/biographies/salem-poor' }
        ]
      },

      // ---- cambridge-camp ----
      {
        id: 'ninety-barrels',
        stageId: 'cambridge-camp',
        title: 'Ninety Barrels',
        body: 'Washington took command at Cambridge in July 1775. In early August he learned that his gunpowder was far less than reported: about 90 barrels for the whole army around Boston, roughly nine shots a soldier. One general said Washington did not utter a word for half an hour. He asked Congress to keep the shortage a profound secret.',
        quiz: {
          question: 'About how much gunpowder did the army have in August 1775?',
          options: ['About 9,000 barrels', 'About 90 barrels', 'Enough for a year'],
          answerIndex: 1
        },
        sources: [
          { title: 'Founders Online: Council of War, 3 August 1775', url: 'https://founders.archives.gov/documents/Washington/03-01-02-0143' },
          { title: 'Journal of the American Revolution: Misinformation, Disinformation, and Gen. Washington\'s Gunpowder Supply', url: 'https://allthingsliberty.com/2014/08/misinformation-disinformation-and-gen-washingtons-gunpowder-supply/' },
          { title: 'NPS: Trials in Command, George Washington and the Siege of Boston', url: 'https://www.nps.gov/articles/000/trials-in-command-gw-siege-of-boston.htm' }
        ]
      },
      {
        id: 'william-lee',
        stageId: 'cambridge-camp',
        title: 'The Household at Headquarters',
        body: 'Washington\'s Cambridge headquarters was a house taken from the Loyalist Vassall family, and cleaning it took eight days. Running it needed dozens of people, paid and unpaid. One was William Lee, an enslaved man Washington had bought in Virginia. Lee served as his valet through the whole war, minding his papers and holding his spyglass. Washington\'s will freed him.',
        quiz: {
          question: 'Who was William Lee?',
          options: ['A British spy', 'The owner of the house', 'Washington\'s enslaved valet'],
          answerIndex: 2
        },
        sources: [
          { title: 'NPS: Inside Daily Life at Washington\'s Headquarters in Cambridge', url: 'https://home.nps.gov/articles/000/inside-daily-life-at-washingtons-headquarters-in-cambridge-massachusetts.htm' },
          { title: 'Mount Vernon: William (Billy) Lee', url: 'https://www.mountvernon.org/digital-encyclopedia/article/william-billy-lee' },
          { title: 'NPS: Washington\'s Cambridge Headquarters and the Memory of the Revolution', url: 'https://www.nps.gov/articles/000/washingtons-cambridge-headquarters-and-the-memory-of-the-american-revolution.htm' }
        ]
      },

      // ---- knox-guns ----
      {
        id: 'noble-train',
        stageId: 'knox-guns',
        title: 'The Bookseller\'s Guns',
        body: 'Henry Knox was a 25-year-old Boston bookseller when he set off for Fort Ticonderoga to fetch cannons. In December 1775 his men loaded 59 cannons, mortars and howitzers, about 60 tons in all, onto boats and then sleds. Hired teams dragged them through deep snow, and the first ox-drawn sleds reached Framingham, outside Boston, in January 1776.',
        quiz: {
          question: 'What was Henry Knox\'s job before the war?',
          options: ['Blacksmith', 'Bookseller', 'Ferryman'],
          answerIndex: 1
        },
        sources: [
          { title: 'American Battlefield Trust: Icy Resolve, Icy Determination', url: 'https://www.battlefields.org/learn/articles/icy-resolve-icy-determination' },
          { title: 'NPS: Henry Knox', url: 'https://www.nps.gov/people/henry-knox.htm' },
          { title: 'Mass Moments: Henry Knox Brings Cannon to Boston', url: 'https://www.massmoments.org/moment-details/henry-knox-brings-cannon-to-boston.html' }
        ]
      },
      {
        id: 'through-the-ice',
        stageId: 'knox-guns',
        title: 'Through the Ice',
        body: 'Knox needed the frozen Hudson River to carry his heavy sleds, but in early January 1776 the ice was too thin, and a cannon broke through and sank. With help from people of Albany, his men hauled it back out. Elsewhere, drivers cut their teams loose when sleds broke through, and men cut holes so water would refreeze the ice thicker.',
        quiz: {
          question: 'Who helped Knox\'s men pull a cannon out of the Hudson?',
          options: ['People of Albany', 'British sailors', 'Nobody: it was lost'],
          answerIndex: 0
        },
        sources: [
          { title: 'Mass Moments: Henry Knox Brings Cannon to Boston', url: 'https://www.massmoments.org/moment-details/henry-knox-brings-cannon-to-boston.html' },
          { title: 'American Battlefield Trust: Icy Resolve, Icy Determination', url: 'https://www.battlefields.org/learn/articles/icy-resolve-icy-determination' }
        ]
      },

      // ---- dorchester-heights ----
      {
        id: 'fort-in-a-night',
        stageId: 'dorchester-heights',
        title: 'A Fort in One Night',
        body: 'The ground on Dorchester Heights was frozen too hard to dig, so Rufus Putnam planned a fort made in pieces: wooden frames called chandeliers and bundles of brush called fascines. On the night of March 4, 1776, troops and 360 oxcarts hauled them up, with hay around the wheels to muffle the noise. By morning, cannons looked down on Boston.',
        quiz: {
          question: 'Why was the Dorchester fort built from ready-made pieces?',
          options: ['Knox had lost the shovels', 'The British supplied them', 'The ground was frozen too hard to dig'],
          answerIndex: 2
        },
        sources: [
          { title: 'NPS: Fortifying Dorchester Heights', url: 'https://home.nps.gov/articles/000/fortifying-dorchester-heights.htm' },
          { title: 'NPS: Dorchester Heights History', url: 'https://www.nps.gov/articles/000/dorchester-heights-history.htm' }
        ]
      },
      {
        id: 'evacuation-day',
        stageId: 'dorchester-heights',
        title: 'Evacuation Day',
        body: 'A storm wrecked the British plan to attack the new fort, so General Howe chose to leave instead. On March 17, 1776, about 11,000 people sailed from Boston for Nova Scotia, British troops and more than a thousand Loyalists among them. Abigail Adams counted as many as 170 ships. Suffolk County still keeps March 17 as a holiday: Evacuation Day.',
        quiz: {
          question: 'Where did the British fleet sail when it left Boston?',
          options: ['New York', 'Nova Scotia', 'Virginia'],
          answerIndex: 1
        },
        sources: [
          { title: 'NPS: Evacuation of Boston, 1776', url: 'https://home.nps.gov/articles/000/evacuation-of-boston-1776.htm' },
          { title: 'NPS: Dorchester Heights History', url: 'https://www.nps.gov/articles/000/dorchester-heights-history.htm' },
          { title: 'City of Boston: Evacuation Day, 1776', url: 'https://www.boston.gov/news/day-1776' }
        ]
      }
    ]
  },
  trenton: {
    name: 'Trenton and Princeton',
    years: '1776-77',
    flavour: 'Across the icy Delaware on Christmas night: ten days that saved the Revolution.',
    places: [
      { id: 'mcconkeys-ferry', name: 'McConkey\'s Ferry' },
      { id: 'river-road', name: 'The River Road' },
      { id: 'king-street', name: 'King Street, Trenton' },
      { id: 'assunpink-creek', name: 'Assunpink Creek' },
      { id: 'night-march', name: 'The Night March' },
      { id: 'nassau-hall', name: 'Nassau Hall, Princeton' }
    ],
    lessons: [
      // ---- mcconkeys-ferry ----
      {
        id: 'marblehead-boatmen',
        stageId: 'mcconkeys-ferry',
        title: 'The Marblehead Boatmen',
        body: 'On Christmas night 1776, about 2,400 soldiers crossed the Delaware near McConkey\'s Ferry, most of them standing in Durham boats, long and sturdy cargo craft. Colonel John Glover\'s Massachusetts regiment of seamen, in short blue jackets and tarred trousers, did much of the work, helped by Philadelphia watermen. Horses and cannons went over on flat-bottomed ferries.',
        quiz: {
          question: 'Who did much of the boat work on Christmas night?',
          options: ['Hessian prisoners', 'Glover\'s regiment of seamen', 'Virginia riflemen'],
          answerIndex: 1
        },
        sources: [
          { title: 'Mount Vernon: 10 Facts About Washington\'s Crossing of the Delaware River', url: 'https://mountvernon.org/george-washington/the-revolutionary-war/the-trenton-princeton-campaign/10-facts-about-washingtons-crossing-of-the-delaware-river' },
          { title: 'Princeton Battlefield Society: Day 1, December 25, 1776, Crossing the Delaware River', url: 'https://pbs1777.org/day-1-december-25-1776-crossing-the-delaware-river/' }
        ]
      },
      {
        id: 'painting-gets-it-wrong',
        stageId: 'mcconkeys-ferry',
        title: 'What the Painting Gets Wrong',
        body: 'The famous picture of Washington crossing the Delaware was painted by Emanuel Leutze in Dusseldorf, Germany, and shown in New York in 1851, 75 years later. It gets a lot wrong. The real crossing was on a dark, freezing night, not at dawn; the boat is far too small for everyone in it; and its Stars and Stripes flag did not yet exist.',
        quiz: {
          question: 'Which detail in the famous painting is wrong?',
          options: ['It shows soldiers in boats', 'It shows Washington', 'It shows the crossing at dawn'],
          answerIndex: 2
        },
        sources: [
          { title: 'The Met: A Majestic Undertaking (Washington Crossing the Delaware)', url: 'https://www.metmuseum.org/perspectives/a-majestic-undertaking' },
          { title: 'Smarthistory: An American Icon (Made in Germany)', url: 'https://smarthistory.org/?p=1692' },
          { title: 'Mount Vernon: 10 Facts About Washington\'s Crossing of the Delaware River', url: 'https://mountvernon.org/george-washington/the-revolutionary-war/the-trenton-princeton-campaign/10-facts-about-washingtons-crossing-of-the-delaware-river' }
        ]
      },

      // ---- river-road ----
      {
        id: 'victory-or-death',
        stageId: 'river-road',
        title: 'Victory or Death',
        body: 'The crossing ran more than three hours late, and the men still had about ten miles to march to Trenton. Drizzle turned into a nor\'easter of rain, sleet and snow; one soldier wrote that it "blew a perfect hurricane." The password was "Victory or Death." Officers told the men to keep moving or freeze, and at least two were lost on the march.',
        quiz: {
          question: 'What was the password on the march to Trenton?',
          options: ['Victory or Death', 'Liberty Tree', 'God Save the King'],
          answerIndex: 0
        },
        sources: [
          { title: 'Mount Vernon: 10 Facts About Washington\'s Crossing of the Delaware River', url: 'https://mountvernon.org/george-washington/the-revolutionary-war/the-trenton-princeton-campaign/10-facts-about-washingtons-crossing-of-the-delaware-river' },
          { title: 'Princeton Battlefield Society: Day 1, December 25, 1776, Crossing the Delaware River', url: 'https://pbs1777.org/day-1-december-25-1776-crossing-the-delaware-river/' },
          { title: 'Mount Vernon: Battle of Trenton', url: 'https://mountvernon.org/encyclopedia/battle-trenton' }
        ]
      },
      {
        id: 'warnings-ignored',
        stageId: 'river-road',
        title: 'The Colonel Was Warned',
        body: 'Colonel Johann Rall, commanding the German garrison at Trenton, had been warned. A spy at Washington\'s headquarters passed word to the British, who alerted Rall, and two American deserters had told the Hessians of an attack the day before. Then, on Christmas night, a clash with a small party of rebels convinced Rall the danger had passed, and he relaxed his guard.',
        quiz: {
          question: 'Why did Rall relax his guard on Christmas night?',
          options: ['He thought a small clash was the attack he feared', 'Washington sent him a peace letter', 'His orders came from London'],
          answerIndex: 0
        },
        sources: [
          { title: 'Mount Vernon: 10 Facts About Washington\'s Crossing of the Delaware River', url: 'https://mountvernon.org/george-washington/the-revolutionary-war/the-trenton-princeton-campaign/10-facts-about-washingtons-crossing-of-the-delaware-river' },
          { title: 'Princeton Battlefield Society: Day 1, December 25, 1776, Crossing the Delaware River', url: 'https://pbs1777.org/day-1-december-25-1776-crossing-the-delaware-river/' }
        ]
      },

      // ---- king-street ----
      {
        id: 'monroe-wounded',
        stageId: 'king-street',
        title: 'A Future President Falls',
        body: 'On King Street, Captain William Washington and his 18-year-old lieutenant, James Monroe, led a charge on the Hessian cannon. Both were hit. A musket ball tore into Monroe and cut an artery. A doctor named Riker, who had joined the company on Christmas night, clamped it and saved his life. Monroe later became the fifth President of the United States.',
        quiz: {
          question: 'Who saved James Monroe\'s life at Trenton?',
          options: ['General Washington', 'A Hessian surgeon', 'A doctor named Riker'],
          answerIndex: 2
        },
        sources: [
          { title: 'Journal of the American Revolution: James Monroe, Bona Fide Hero of the American Revolution', url: 'https://allthingsliberty.com/2013/01/james-monroe-bona-fide-hero-of-the-american-revolution/' },
          { title: 'Hektoen International: Doctor Riker\'s Decision', url: 'https://hekint.org/doctor-rikers-decision/' },
          { title: 'Mount Vernon: 10 Facts About Washington\'s Crossing of the Delaware River', url: 'https://mountvernon.org/george-washington/the-revolutionary-war/the-trenton-princeton-campaign/10-facts-about-washingtons-crossing-of-the-delaware-river' }
        ]
      },
      {
        id: 'not-drunk',
        stageId: 'king-street',
        title: 'Not Drunk, Just Worn Out',
        body: 'A favourite story says the Hessians at Trenton were drunk from Christmas celebrations. There is no evidence for it. They were worn out from weeks of militia raids on their patrols and posts, and even off duty they slept in uniform with muskets at hand. Even so, in about an hour of fighting Washington\'s army captured nearly 900 of them.',
        quiz: {
          question: 'Why were the Hessians so tired at Trenton?',
          options: ['They had been drinking all night', 'Weeks of militia raids', 'A long voyage that week'],
          answerIndex: 1
        },
        sources: [
          { title: 'Friends of Washington Crossing Park: Were the Hessians Drunk?', url: 'https://www.washingtoncrossingpark.org/hessians-drunk/' },
          { title: 'American Battlefield Trust: Trenton', url: 'https://www.battlefields.org/learn/battles/revolutionary-war/trenton' },
          { title: 'Mount Vernon: Battle of Trenton', url: 'https://mountvernon.org/encyclopedia/battle-trenton' }
        ]
      },

      // ---- assunpink-creek ----
      {
        id: 'ten-dollars',
        stageId: 'assunpink-creek',
        title: 'Ten Dollars to Stay',
        body: 'Many of Washington\'s soldiers had signed up only until December 31, 1776. Back in Trenton on December 30, he offered New England regiments a bounty of ten dollars a man, on top of their pay, to stay six weeks more. It took pleading, but many agreed. As 1777 began, he hoped to have about 6,000 men to face the British.',
        quiz: {
          question: 'What did Washington offer soldiers to stay six more weeks?',
          options: ['A farm each', 'A new uniform', 'Ten dollars a man'],
          answerIndex: 2
        },
        sources: [
          { title: 'Founders Online: George Washington to the Commanding Officer at Morristown, 30 December 1776', url: 'https://founders.archives.gov/documents/Washington/03-07-02-0385' },
          { title: 'Princeton Battlefield Society: Days 5 and 6, December 29-30, 1776', url: 'https://pbs1777.org/?p=847' }
        ]
      },
      {
        id: 'creek-to-creek',
        stageId: 'assunpink-creek',
        title: 'Creek by Creek',
        body: 'On January 2, 1777, Cornwallis marched from Princeton toward Trenton with thousands of troops. American riflemen and other advance troops fought him creek by creek along the road; at Shabakunk Creek alone it took him two hours to push them off. The British reached Trenton late in the day, with little daylight left for an attack.',
        quiz: {
          question: 'How long did it take Cornwallis to clear Shabakunk Creek?',
          options: ['Ten minutes', 'Two days', 'Two hours'],
          answerIndex: 2
        },
        sources: [
          { title: 'American Battlefield Trust: The Ten Crucial Days, A Second Success at Trenton', url: 'https://www.battlefields.org/learn/articles/ten-crucial-days-second-success-trenton' },
          { title: 'Mount Vernon: Battle of Second Trenton', url: 'https://edit.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-second-trenton' }
        ]
      },
      {
        id: 'assunpink-bridge',
        stageId: 'assunpink-creek',
        title: 'Hold the Bridge',
        body: 'Washington\'s army lined the bank of Assunpink Creek, swollen by rain and melting snow, with almost twenty cannons aimed at its one bridge. Hessian grenadiers rushed the bridge first and were driven back with heavy losses. British attacks followed and were beaten back too. At nightfall the Americans still held the creek, but a bigger army faced them.',
        quiz: {
          question: 'Where did the British try to cross Assunpink Creek?',
          options: ['At its one bridge', 'By rowing boats at sea', 'Over a frozen lake'],
          answerIndex: 0
        },
        sources: [
          { title: 'American Battlefield Trust: The Ten Crucial Days, A Second Success at Trenton', url: 'https://www.battlefields.org/learn/articles/ten-crucial-days-second-success-trenton' },
          { title: 'Mount Vernon: Battle of Second Trenton', url: 'https://edit.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-second-trenton' }
        ]
      },

      // ---- night-march ----
      {
        id: 'campfires-burning',
        stageId: 'night-march',
        title: 'Fires Left Burning',
        body: 'Facing a bigger army across the Assunpink, Washington slipped away. On the night of January 2, 1777, a few men kept campfires burning so the British would think the army was still there. The rest marched about twelve miles in the dark by back roads toward Princeton. The night turned bitterly cold, freezing the muddy roads hard enough to carry the guns.',
        quiz: {
          question: 'Why did a few men keep the campfires burning?',
          options: ['To make the British think the army was still there', 'To cook a feast', 'To signal French ships'],
          answerIndex: 0
        },
        sources: [
          { title: 'American Battlefield Trust: 10 Facts, Battle of Princeton', url: 'https://www.battlefields.org/learn/articles/10-facts-battle-princeton' },
          { title: 'Mount Vernon: Battle of Princeton', url: 'https://www.mountvernon.org/digital-encyclopedia/article/battle-of-princeton' },
          { title: 'Mount Vernon: Battle of Second Trenton', url: 'https://edit.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-second-trenton' }
        ]
      },

      // ---- nassau-hall ----
      {
        id: 'hugh-mercer',
        stageId: 'nassau-hall',
        title: 'General Mercer Falls',
        body: 'Near Princeton at dawn on January 3, 1777, General Hugh Mercer\'s brigade ran into British troops and was overrun. Mercer\'s horse was hit, and British soldiers clubbed and bayoneted him. He died on January 12 in the Thomas Clarke farmhouse. Washington rallied the army, and the battle became his first victory over British regulars in the field.',
        quiz: {
          question: 'Where did General Mercer die?',
          options: ['On a boat in the Delaware', 'In Philadelphia', 'In the Thomas Clarke farmhouse'],
          answerIndex: 2
        },
        sources: [
          { title: 'American Battlefield Trust: 10 Facts, Battle of Princeton', url: 'https://www.battlefields.org/learn/articles/10-facts-battle-princeton' },
          { title: 'Mount Vernon: Battle of Princeton', url: 'https://www.mountvernon.org/digital-encyclopedia/article/battle-of-princeton' }
        ]
      },
      {
        id: 'kings-frame',
        stageId: 'nassau-hall',
        title: 'The King\'s Empty Frame',
        body: 'After the battle, some British soldiers held out in Nassau Hall, the college building, until they were forced out. A popular story says Alexander Hamilton fired a cannonball that destroyed a portrait of King George II inside. No account from the time ties Hamilton to it, and one officer recalled only one gun fired at the college. In 1783, Washington\'s portrait took the king\'s place.',
        quiz: {
          question: 'Which part of the Nassau Hall cannonball story is doubtful?',
          options: ['That Nassau Hall existed', 'That Hamilton fired the shot', 'That there was a battle at Princeton'],
          answerIndex: 1
        },
        sources: [
          { title: 'Princeton University Archives: Alexander Hamilton Shooting the Cannonball', url: 'https://universityarchives.princeton.edu/2008/01/alexander-hamilton-shooting-the-cannonball-that-destroys-the-portrait-of-king-george' },
          { title: 'Princeton Alumni Weekly: A Frame Fit for a King', url: 'https://paw.princeton.edu/article/princetons-vault-frame-fit-king' },
          { title: 'American Battlefield Trust: 10 Facts, Battle of Princeton', url: 'https://www.battlefields.org/learn/articles/10-facts-battle-princeton' }
        ]
      }
    ]
  },
  saratoga: {
    name: 'Saratoga',
    years: '1777',
    flavour: 'Burgoyne marches south from Canada; the northern army waits in the woods.',
    places: [
      { id: 'fort-ticonderoga', name: 'Fort Ticonderoga' },
      { id: 'fort-edward', name: 'Fort Edward' },
      { id: 'bennington', name: 'Bennington' },
      { id: 'freemans-farm', name: 'Freeman\'s Farm' },
      { id: 'bemis-heights', name: 'Bemis Heights' },
      { id: 'surrender-field', name: 'The Surrender Field' }
    ],
    lessons: [
      // ---- fort-ticonderoga ----
      {
        id: 'hill-nobody-held',
        stageId: 'fort-ticonderoga',
        title: 'The Hill Nobody Held',
        body: 'Above Fort Ticonderoga rose Sugar Loaf Hill, now called Mount Defiance, and the Americans had never fortified it. In early July 1777, Burgoyne\'s troops climbed it and began hauling up cannons that could look down on the whole garrison. On the night of July 5, General Arthur St. Clair abandoned the fort and nearby Mount Independence, slipping away across the bridge between them.',
        quiz: {
          question: 'Why did St. Clair abandon Fort Ticonderoga?',
          options: ['The British held the hill above it', 'The lake froze over', 'Congress ordered it closed'],
          answerIndex: 0
        },
        sources: [
          { title: 'American Battlefield Trust: The Siege of Fort Ticonderoga (1777)', url: 'https://www.battlefields.org/learn/articles/siege-fort-ticonderoga-1777' },
          { title: 'Journal of the American Revolution: Guns on Mount Defiance', url: 'https://allthingsliberty.com/2021/09/guns-on-mount-defiance/' },
          { title: 'NPS Saratoga NHP: Campaign Timeline', url: 'https://home.nps.gov/sara/learn/historyculture/campaign-timeline.htm' }
        ]
      },
      {
        id: 'army-from-canada',
        stageId: 'fort-ticonderoga',
        title: 'An Army from Canada',
        body: 'General John Burgoyne set out south from Canada in June 1777 with British regulars, German soldiers, Loyalists and Native warriors. Many of the Germans came from Brunswick under General Friedrich Riedesel, and his wife Frederika travelled with the army, bringing their three young daughters. The plan was to push down Lake Champlain and the Hudson River toward Albany.',
        quiz: {
          question: 'Who marched south from Canada with Burgoyne?',
          options: ['Only British regulars', 'French and Spanish troops', 'British, German, Loyalist and Native troops'],
          answerIndex: 2
        },
        sources: [
          { title: 'NPS Saratoga NHP: Campaign Timeline', url: 'https://home.nps.gov/sara/learn/historyculture/campaign-timeline.htm' },
          { title: 'American Battlefield Trust: The Siege of Fort Ticonderoga (1777)', url: 'https://www.battlefields.org/learn/articles/siege-fort-ticonderoga-1777' },
          { title: 'NPS Saratoga NHP: Frederica Charlotte Louise Riedesel', url: 'https://www.nps.gov/sara/learn/historyculture/frederica-charlotte-louise-riedesel.htm' }
        ]
      },

      // ---- fort-edward ----
      {
        id: 'trees-across-the-road',
        stageId: 'fort-edward',
        title: 'Trees Across the Road',
        body: 'After Ticonderoga fell, General Philip Schuyler\'s Americans set out to slow Burgoyne\'s march south to the Hudson. They felled trees across the road, broke down bridges and dammed creeks. The march overland took Burgoyne nearly a month. As his army neared Fort Edward at the end of July, the Americans destroyed their barracks and pulled out.',
        quiz: {
          question: 'How did Schuyler\'s men slow Burgoyne down?',
          options: ['By felling trees and breaking bridges', 'By flooding Lake Champlain', 'By burning Montreal'],
          answerIndex: 0
        },
        sources: [
          { title: 'NPS Saratoga NHP: Campaign Timeline', url: 'https://home.nps.gov/sara/learn/historyculture/campaign-timeline.htm' },
          { title: 'American Battlefield Trust: The Saratoga Campaign', url: 'https://www.battlefields.org/learn/articles/saratoga-campaign' }
        ]
      },
      {
        id: 'jane-mccrea',
        stageId: 'fort-edward',
        title: 'The Story of Jane McCrea',
        body: 'On July 27, 1777, Jane McCrea, a young woman near Fort Edward engaged to a Loyalist serving with Burgoyne, was taken by Native warriors allied with the British and killed. How she died is lost in conflicting accounts; some historians even suspect a stray American shot. Americans used her death as propaganda, but how many recruits it really won is still argued over.',
        quiz: {
          question: 'What do historians still argue about Jane McCrea?',
          options: ['Whether she ever lived', 'How she died and how much it mattered', 'Which war she lived in'],
          answerIndex: 1
        },
        sources: [
          { title: 'NPS Saratoga NHP: Jane McCrea', url: 'https://www.nps.gov/sara/learn/historyculture/jane-mccrea.htm' },
          { title: 'New-York Historical Society, Women and the American Story: Life Story of Jane McCrea', url: 'https://wams.nyhistory.org/colonies-and-revolution/the-american-revolution/life-story-jane-mccrea/' },
          { title: 'Journal of the American Revolution: The Killing of Jane McCrea (review)', url: 'https://allthingsliberty.com/2026/01/the-killing-of-jane-mccrea/' }
        ]
      },

      // ---- bennington ----
      {
        id: 'dragoons-on-foot',
        stageId: 'bennington',
        title: 'Horse Soldiers on Foot',
        body: 'Burgoyne was short of horses, so his German dragoons, trained and heavily armed horse soldiers, were marching on foot. In August 1777 he sent Lieutenant Colonel Friedrich Baum with a mixed force to seize American supplies stored at Bennington and to gather horses and cattle. New England militia under John Stark caught them on August 16, and Baum was mortally wounded.',
        quiz: {
          question: 'What were Burgoyne\'s German dragoons short of?',
          options: ['Muskets', 'Horses', 'Boots'],
          answerIndex: 1
        },
        sources: [
          { title: 'NY State Parks, Bennington Battlefield: The Battle of Bennington (lesson)', url: 'https://parks.ny.gov/documents/historic-sites/BenningtonBattlefield4thGradeLessonBattleofBennington.pdf' },
          { title: 'American Battlefield Trust: The Saratoga Campaign', url: 'https://www.battlefields.org/learn/articles/saratoga-campaign' }
        ]
      },
      {
        id: 'not-in-bennington',
        stageId: 'bennington',
        title: 'Not Quite Bennington',
        body: 'Despite its name, the Battle of Bennington was not fought in Bennington, Vermont. John Stark\'s militia and Seth Warner\'s Vermonters fought it in two clashes on August 16, 1777, at Walloomsac, New York, before Baum\'s men could reach the Bennington storehouse. Rain the day before slowed German reinforcements, who arrived after Baum was beaten. Burgoyne lost roughly 900 men.',
        quiz: {
          question: 'Where was the Battle of Bennington actually fought?',
          options: ['In Boston', 'In Albany', 'At Walloomsac, New York'],
          answerIndex: 2
        },
        sources: [
          { title: 'NPS: Bennington Battlefield State Historic Site', url: 'https://www.nps.gov/places/bennington-battlefield-state-historic-site.htm' },
          { title: 'NY State Parks, Bennington Battlefield: The Battle of Bennington (lesson)', url: 'https://parks.ny.gov/documents/historic-sites/BenningtonBattlefield4thGradeLessonBattleofBennington.pdf' },
          { title: 'NPS Saratoga NHP: Campaign Timeline', url: 'https://home.nps.gov/sara/learn/historyculture/campaign-timeline.htm' }
        ]
      },

      // ---- freemans-farm ----
      {
        id: 'master-of-the-field',
        stageId: 'freemans-farm',
        title: 'A Costly Field',
        body: 'On September 19, 1777, Burgoyne\'s army ran into the Americans among the woods and fields of Freeman\'s farm. Benedict Arnold and Daniel Morgan, whose riflemen fought from the trees, struck the British in about four hours of heavy fighting. At dusk the British held the field, but they had lost nearly 600 men to the Americans\' 320, and their advance had stalled.',
        quiz: {
          question: 'Who held the field at the end of September 19?',
          options: ['The Americans', 'The British', 'Nobody: both sides left'],
          answerIndex: 1
        },
        sources: [
          { title: 'NPS Saratoga NHP: Battle of Freeman\'s Farm', url: 'https://www.nps.gov/sara/learn/historyculture/battle-of-freemans-farm.htm' },
          { title: 'NPS Saratoga NHP: Campaign Timeline', url: 'https://home.nps.gov/sara/learn/historyculture/campaign-timeline.htm' },
          { title: 'American Battlefield Trust: The Saratoga Campaign', url: 'https://www.battlefields.org/learn/articles/saratoga-campaign' }
        ]
      },
      {
        id: 'oneida-allies',
        stageId: 'freemans-farm',
        title: 'The Oneida Choose a Side',
        body: 'Of the Six Nations, the Oneida were the one people to break with the British and openly side with the Americans. In August 1777, Oneida warriors fought beside New York militia at Oriskany. Later in the campaign they sent about 150 men to Gates\'s army near Saratoga, where they harassed British sentry posts and foraging parties.',
        quiz: {
          question: 'About how many Oneida men joined Gates\'s army?',
          options: ['About 150', 'About 15,000', 'None at all'],
          answerIndex: 0
        },
        sources: [
          { title: 'NPS: The Oneida Nation in the American Revolution', url: 'https://www.nps.gov/articles/the-oneida-nation-in-the-american-revolution.htm' },
          { title: 'Mount Vernon: Oneida', url: 'https://www.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/oneida/' }
        ]
      },

      // ---- bemis-heights ----
      {
        id: 'kosciuszko-heights',
        stageId: 'bemis-heights',
        title: 'The Engineer\'s Hill',
        body: 'Tadeusz Kosciuszko, a Polish-Lithuanian military engineer, designed the American defenses anchored at Bemis Heights, where bluffs drop more than 100 feet to the river flats and earthworks could block the road south. In September 1777 Gates moved his army of about 8,100 there. Earlier, at Ticonderoga, Kosciuszko\'s group had urged fortifying Mount Defiance, but that was never done.',
        quiz: {
          question: 'Who designed the American defenses at Bemis Heights?',
          options: ['Benedict Arnold', 'Tadeusz Kosciuszko', 'John Burgoyne'],
          answerIndex: 1
        },
        sources: [
          { title: 'NPS Saratoga NHP: Tadeusz Kosciuszko', url: 'https://home.nps.gov/sara/learn/historyculture/tadeusz-kosciuszko.htm' },
          { title: 'NPS Saratoga NHP: Tour Stop 3, Bemus Heights', url: 'https://www.nps.gov/places/tour-stop-3-bemus-heights.htm' },
          { title: 'NPS Saratoga NHP: Campaign Timeline', url: 'https://home.nps.gov/sara/learn/historyculture/campaign-timeline.htm' }
        ]
      },
      {
        id: 'boot-monument',
        stageId: 'bemis-heights',
        title: 'A Monument Without a Name',
        body: 'On October 7, 1777, Burgoyne sent over 1,500 troops to probe the American lines, and the Americans struck back hard. Benedict Arnold led reinforcements into the fight and was badly wounded in the left leg attacking Breymann\'s fortified camp. The battlefield\'s Boot Monument honours a general wounded there, but it never names him: Arnold later turned traitor.',
        quiz: {
          question: 'What is missing from the Boot Monument?',
          options: ['Arnold\'s name', 'A carved boot', 'A cannon barrel'],
          answerIndex: 0
        },
        sources: [
          { title: 'NPS Saratoga NHP: Battle of Bemus Heights', url: 'https://home.nps.gov/sara/learn/historyculture/battle-of-bemus-heights.htm' },
          { title: 'NPS: Boot Monument', url: 'https://www.nps.gov/places/boot-monument.htm' },
          { title: 'NPS Saratoga NHP: Tadeusz Kosciuszko (Arnold and West Point)', url: 'https://home.nps.gov/sara/learn/historyculture/tadeusz-kosciuszko.htm' },
          { title: 'American Battlefield Trust: The Saratoga Campaign', url: 'https://www.battlefields.org/learn/articles/saratoga-campaign' }
        ]
      },

      // ---- surrender-field ----
      {
        id: 'the-convention',
        stageId: 'surrender-field',
        title: 'A Convention, Not a Surrender',
        body: 'On October 17, 1777, thousands of British and German soldiers laid down their arms at the ruins of Fort Hardy at Saratoga, and hundreds of women and children came with them. Burgoyne\'s terms, called a convention, promised the army passage home to Britain. Congress suspended the deal, and the "Convention Army" was marched from camp to camp, Massachusetts to Virginia, for years.',
        quiz: {
          question: 'What did Burgoyne\'s terms promise his army?',
          options: ['Land in Virginia', 'Places in the Continental Army', 'Passage home to Britain'],
          answerIndex: 2
        },
        sources: [
          { title: 'NPS Saratoga NHP: After Saratoga, the Convention Army', url: 'https://www.nps.gov/sara/learn/historyculture/after-saratoga.htm' },
          { title: 'NPS Saratoga NHP: Campaign Timeline', url: 'https://home.nps.gov/sara/learn/historyculture/campaign-timeline.htm' },
          { title: 'Encyclopedia Virginia: The Albemarle Barracks', url: 'https://encyclopediavirginia.org/entries/the-albemarle-barracks/' }
        ]
      },
      {
        id: 'baroness-cellar',
        stageId: 'surrender-field',
        title: 'The Baroness in the Cellar',
        body: 'As Burgoyne\'s beaten army fell back to Saratoga in October 1777, Frederika Riedesel, wife of the German general, sheltered for about six days in the cellar of the Marshall House with her three young daughters, along with other women and wounded officers. After the surrender, American General Philip Schuyler took her family into one of his homes. Her memoirs remain a key source.',
        quiz: {
          question: 'Where did Frederika Riedesel and her daughters shelter?',
          options: ['On a ship in the Hudson', 'Inside Fort Ticonderoga', 'In a house cellar'],
          answerIndex: 2
        },
        sources: [
          { title: 'American Battlefield Trust, The American Revolution Experience: Lady Riedesel', url: 'https://american-revolution-experience.battlefields.org/people/lady-riedesel' },
          { title: 'The Marshall House: The Baroness\'s Ordeal', url: 'https://themarshallhouse.org/baroness/ordeal/' },
          { title: 'NPS Saratoga NHP: Frederica Charlotte Louise Riedesel', url: 'https://www.nps.gov/sara/learn/historyculture/frederica-charlotte-louise-riedesel.htm' }
        ]
      }
    ]
  },
  stonypoint: {
    name: 'Stony Point',
    years: '1779',
    flavour: 'Midnight on the Hudson: picked light infantry storm a fort with the bayonet alone.',
    places: [
      { id: 'sandy-beach', name: 'Sandy Beach Camp' },
      { id: 'mountain-trail', name: 'The Mountain Trail' },
      { id: 'springsteel-farm', name: 'Springsteel\'s Farm' },
      { id: 'flooded-marsh', name: 'The Flooded Marsh' },
      { id: 'the-abatis', name: 'The Abatis' },
      { id: 'the-flagstaff', name: 'The Flagstaff' }
    ],
    lessons: [
      // ---- sandy-beach ----
      {
        id: 'picked-men',
        stageId: 'sandy-beach',
        title: 'A Picked Corps',
        body: 'Anthony Wayne\'s Corps of Light Infantry was a picked force of about 1,200 to 1,300 men, chosen from many Continental regiments. On July 14, 1779, gathered at Sandy Beach on the Hudson, they were told to shave, powder their hair and check their rations. Nobody told them where they were going. Most learned their target only the next evening.',
        quiz: {
          question: 'What were the men told to do at Sandy Beach?',
          options: ['Load their muskets', 'Shave and powder their hair', 'Paint their faces'],
          answerIndex: 1
        },
        sources: [
          { title: 'American Battlefield Trust: The Battle for Stony Point', url: 'https://www.battlefields.org/learn/articles/stony-point-battle' },
          { title: 'American Battlefield Trust: The Battle of Stony Point', url: 'https://www.battlefields.org/learn/articles/battle-stony-point' }
        ]
      },
      {
        id: 'island-at-high-tide',
        stageId: 'sandy-beach',
        title: 'An Island at High Tide',
        body: 'On May 31, 1779, the British seized Stony Point, a rocky headland rising about 150 feet above the Hudson River. They left roughly 600 men there, mostly of the 17th Regiment of Foot, behind two lines of earthworks. Marshes ringed the point, and at high tide it became an island, joined to the shore only by a narrow causeway.',
        quiz: {
          question: 'What happened to Stony Point at high tide?',
          options: ['It sank under water', 'Ships could sail over it', 'It became an island'],
          answerIndex: 2
        },
        sources: [
          { title: 'NY State Parks: Stony Point Battlefield State Historic Site', url: 'https://www.parks.ny.gov/historic-sites/stonypointbattlefield/details.aspx' },
          { title: 'American Battlefield Trust: The Battle of Stony Point', url: 'https://www.battlefields.org/learn/articles/battle-stony-point' },
          { title: 'Mount Vernon: Battle of Stony Point', url: 'https://edit.mountvernon.org/digital-encyclopedia/article/battle-of-stony-point' }
        ]
      },

      // ---- mountain-trail ----
      {
        id: 'single-file',
        stageId: 'mountain-trail',
        title: 'Single File Over the Hills',
        body: 'Around noon on July 15, 1779, the light infantry left Sandy Beach for a march of about 14 miles. Wayne wrote that the roads were "exceedingly bad and narrow," and on the trail through the mountains the men walked in single file for most of the way. At 8 that evening the head of the column reached a farm about a mile and a half from the enemy.',
        quiz: {
          question: 'How did the men march for most of the way?',
          options: ['In single file', 'In wagons', 'By boat down the river'],
          answerIndex: 0
        },
        sources: [
          { title: 'Founders Online: Anthony Wayne to George Washington, 17 July 1779', url: 'https://founders.archives.gov/documents/Washington/03-21-02-0444' },
          { title: 'American Battlefield Trust: The Battle for Stony Point', url: 'https://www.battlefields.org/learn/articles/stony-point-battle' }
        ]
      },
      {
        id: 'no-war-cry',
        stageId: 'mountain-trail',
        title: 'Silence, Then a Shout',
        body: 'Wayne\'s written plan demanded the strictest silence once the troops began to advance. Only when the works were forced were the men to shout the watchword, "The Fort\'s our own!", loudly and again and again. A later legend has them charging uphill crying "Remember Paoli!", a reference to the 1777 Paoli massacre, but no witness on either side reported hearing it.',
        quiz: {
          question: 'What did the plan order the men to do while advancing?',
          options: ['Shout "Remember Paoli!"', 'Beat the drums', 'Keep strict silence'],
          answerIndex: 2
        },
        sources: [
          { title: 'Founders Online: Wayne\'s Plan of Attack, c. 15 July 1779', url: 'https://founders.archives.gov/documents/Washington/03-21-02-0416-0002' },
          { title: 'Journal of the American Revolution: The Mythology of Stony Point', url: 'https://allthingsliberty.com/2016/11/mythology-stony-point/' }
        ]
      },

      // ---- springsteel-farm ----
      {
        id: 'white-paper',
        stageId: 'springsteel-farm',
        title: 'White Paper in the Hats',
        body: 'At David Springsteel\'s farm, about a mile and a half from the fort, the men finally learned their target. Each man was to fix a piece of white paper on his hat or cap, so that in the dark Americans could tell friend from foe. Wayne split them into two columns, to strike from the south and the north, while a third, smaller party made a feint in the centre.',
        quiz: {
          question: 'What did each man fix to his hat?',
          options: ['A sprig of green leaves', 'A piece of white paper', 'A red ribbon'],
          answerIndex: 1
        },
        sources: [
          { title: 'Founders Online: Wayne\'s Plan of Attack, c. 15 July 1779', url: 'https://founders.archives.gov/documents/Washington/03-21-02-0416-0002' },
          { title: 'American Battlefield Trust: The Battle for Stony Point', url: 'https://www.battlefields.org/learn/articles/stony-point-battle' },
          { title: 'Mount Vernon: Battle of Stony Point', url: 'https://edit.mountvernon.org/digital-encyclopedia/article/battle-of-stony-point' }
        ]
      },
      {
        id: 'five-hundred-dollars',
        stageId: 'springsteel-farm',
        title: 'Five Hundred Dollars',
        body: 'Wayne\'s plan offered cash to the boldest. The first man inside the fort would get 500 dollars and an immediate promotion, the second 400, the third 300, the fourth 200 and the fifth 100. That is one reason officers later took such care to record exactly who went over the wall first and who came second.',
        quiz: {
          question: 'What was promised to the first man into the fort?',
          options: ['A horse and saddle', 'A farm in the West', '500 dollars and a promotion'],
          answerIndex: 2
        },
        sources: [
          { title: 'Founders Online: Wayne\'s Plan of Attack, c. 15 July 1779', url: 'https://founders.archives.gov/documents/Washington/03-21-02-0416-0002' },
          { title: 'Journal of the American Revolution: The Mythology of Stony Point', url: 'https://allthingsliberty.com/2016/11/mythology-stony-point/' },
          { title: 'American Battlefield Trust: The Battle for Stony Point', url: 'https://www.battlefields.org/learn/articles/stony-point-battle' }
        ]
      },

      // ---- flooded-marsh ----
      {
        id: 'chest-deep',
        stageId: 'flooded-marsh',
        title: 'Chest-Deep in the Marsh',
        body: 'Wayne\'s own column was to cross the marsh south of the point, but the tide was in. Wayne reported that the marsh in front of the fort was "overflowed by the tide," which made the approach harder than expected. His men waded through water up to their chests to reach the shore below the fort. The attack began at about twenty minutes past midnight.',
        quiz: {
          question: 'What made crossing the marsh so hard?',
          options: ['Thick ice', 'The rising tide', 'A British ship in the way'],
          answerIndex: 1
        },
        sources: [
          { title: 'Founders Online: Anthony Wayne to George Washington, 17 July 1779', url: 'https://founders.archives.gov/documents/Washington/03-21-02-0444' },
          { title: 'American Battlefield Trust: The Battle for Stony Point', url: 'https://www.battlefields.org/learn/articles/stony-point-battle' },
          { title: 'American Battlefield Trust: The Battle of Stony Point', url: 'https://www.battlefields.org/learn/articles/battle-stony-point' }
        ]
      },
      {
        id: 'bayonets-only',
        stageId: 'flooded-marsh',
        title: 'Bayonets Only',
        body: 'The two attacking columns went in with muskets unloaded and bayonets fixed, told to place their "whole dependance on the bayonet." The orders were harsh: an officer was to kill on the spot any soldier who fired without orders or tried to retreat a single foot. Only the small party in the centre was meant to fire, to draw the defenders\' attention.',
        quiz: {
          question: 'How did the two main columns carry their muskets?',
          options: ['Unloaded, with bayonets fixed', 'Loaded with double shot', 'Slung on their backs, unused'],
          answerIndex: 0
        },
        sources: [
          { title: 'Founders Online: Wayne\'s Plan of Attack, c. 15 July 1779', url: 'https://founders.archives.gov/documents/Washington/03-21-02-0416-0002' },
          { title: 'NY State Parks: Stony Point Battlefield State Historic Site', url: 'https://www.parks.ny.gov/historic-sites/stonypointbattlefield/details.aspx' },
          { title: 'American Battlefield Trust: The Battle of Stony Point', url: 'https://www.battlefields.org/learn/articles/battle-stony-point' }
        ]
      },

      // ---- the-abatis ----
      {
        id: 'forlorn-hope',
        stageId: 'the-abatis',
        title: 'The Forlorn Hope',
        body: 'Two rows of abatis, felled trees with their sharpened branches pointing outward, guarded the slopes. Ahead of each main column went a "forlorn hope" of twenty men to hack a path through them. Lieutenant George Knox led one party. Lieutenant Gibbons of the 6th Pennsylvania led the other, and 17 of his 20 men were killed or wounded.',
        quiz: {
          question: 'How many of Gibbons\'s 20 men were killed or wounded?',
          options: ['3', '10', '17'],
          answerIndex: 2
        },
        sources: [
          { title: 'Founders Online: Anthony Wayne to George Washington, 17 July 1779', url: 'https://founders.archives.gov/documents/Washington/03-21-02-0444' },
          { title: 'Mount Vernon: Battle of Stony Point', url: 'https://edit.mountvernon.org/digital-encyclopedia/article/battle-of-stony-point' },
          { title: 'Journal of the American Revolution: The Mythology of Stony Point', url: 'https://allthingsliberty.com/2016/11/mythology-stony-point/' }
        ]
      },
      {
        id: 'wayne-wounded',
        stageId: 'the-abatis',
        title: 'A Ball Grazes the General',
        body: 'As he passed the last abatis, Wayne was hit: a musket ball grazed his head. Two of his aides held him up and helped him on into the works. In his first short note to Washington he wrote that the pain from a wound in his head stopped him saying more. He recovered within days.',
        quiz: {
          question: 'Where was Wayne hit?',
          options: ['In the head', 'In the leg', 'He was not hit'],
          answerIndex: 0
        },
        sources: [
          { title: 'Founders Online: Anthony Wayne to George Washington, 17 July 1779', url: 'https://founders.archives.gov/documents/Washington/03-21-02-0444' },
          { title: 'Founders Online: Anthony Wayne to George Washington, 16 July 1779', url: 'https://founders.archives.gov/documents/Washington/03-21-02-0432' },
          { title: 'American Battlefield Trust: The Battle for Stony Point', url: 'https://www.battlefields.org/learn/articles/stony-point-battle' }
        ]
      },

      // ---- the-flagstaff ----
      {
        id: 'fleury-flag',
        stageId: 'the-flagstaff',
        title: 'Fleury Strikes the Flag',
        body: 'Lieutenant Colonel Francois de Fleury, a French officer serving in the Continental Army, led the vanguard of Wayne\'s column and was the first over the walls. Wayne reported that Fleury "struck the enemies standard with his own hand." Congress gave medals for Stony Point to Wayne, Fleury and Major John Stewart; Fleury\'s shows Mars trampling a British flag.',
        quiz: {
          question: 'What did Fleury do inside the fort?',
          options: ['Spiked the cannons', 'Struck the British flag', 'Rang the alarm bell'],
          answerIndex: 1
        },
        sources: [
          { title: 'Founders Online: Anthony Wayne to George Washington, 17 July 1779', url: 'https://founders.archives.gov/documents/Washington/03-21-02-0444' },
          { title: 'Smithsonian: Comitia Americana Medals, Francois de Fleury', url: 'https://si.edu/spotlight/comitia-americana-medals/francois-louis-teissedre-de-fleury' },
          { title: 'Mount Vernon: Battle of Stony Point', url: 'https://edit.mountvernon.org/digital-encyclopedia/article/battle-of-stony-point' }
        ]
      },
      {
        id: 'given-up-again',
        stageId: 'the-flagstaff',
        title: 'Won, Then Given Up',
        body: 'The fort fell in about half an hour, and nearly 500 of the garrison were taken prisoner. Wayne wrote that his men "scorned to take the lives" of beaten enemies who called for mercy. But Washington judged the post too exposed to hold if British ships came back. The Americans carried off the guns and stores, wrecked the works and left, and on July 19 the British returned.',
        quiz: {
          question: 'What happened to Stony Point a few days after the attack?',
          options: ['It became Washington\'s headquarters', 'The Americans left it and the British returned', 'It was turned into a prison'],
          answerIndex: 1
        },
        sources: [
          { title: 'NY State Parks: Stony Point Battlefield State Historic Site', url: 'https://www.parks.ny.gov/historic-sites/stonypointbattlefield/details.aspx' },
          { title: 'Founders Online: Anthony Wayne to George Washington, 17 July 1779', url: 'https://founders.archives.gov/documents/Washington/03-21-02-0444' },
          { title: 'American Battlefield Trust: The Battle of Stony Point', url: 'https://www.battlefields.org/learn/articles/battle-stony-point' },
          { title: 'Mount Vernon: Battle of Stony Point', url: 'https://edit.mountvernon.org/digital-encyclopedia/article/battle-of-stony-point' }
        ]
      }
    ]
  },
  marion: {
    name: 'Marion in the Swamps',
    years: '1780-81',
    flavour: 'Strike by night, vanish into the swamp: Francis Marion\'s partisans in the low country.',
    places: [
      { id: 'great-savannah', name: 'The Great Savannah' },
      { id: 'blue-savannah', name: 'Blue Savannah' },
      { id: 'black-mingo', name: 'Black Mingo Creek' },
      { id: 'tearcoat-swamp', name: 'Tearcoat Swamp' },
      { id: 'snows-island', name: 'Snow\'s Island' },
      { id: 'fort-watson', name: 'Fort Watson' }
    ],
    lessons: [
      // ---- great-savannah ----
      {
        id: 'who-was-marion',
        stageId: 'great-savannah',
        title: 'Saved by a Broken Ankle',
        body: 'Francis Marion, born around 1732 to a Huguenot family, was a South Carolina planter who owned enslaved people. His first war was South Carolina\'s harsh campaign against the Cherokee in 1759-61. When the British took Charleston in May 1780, he was out of the city recovering from a broken ankle, and so escaped capture. Soon he rode into General Gates\'s camp with about two dozen men.',
        quiz: {
          question: 'Why did Marion escape capture at Charleston?',
          options: ['He was away, recovering from a broken ankle', 'He swam out of the harbour', 'He was in France that spring'],
          answerIndex: 0
        },
        sources: [
          { title: 'American Battlefield Trust: Francis Marion', url: 'https://www.battlefields.org/learn/biographies/francis-marion' },
          { title: 'NPS: Francis Marion', url: 'https://www.nps.gov/people/francis-marion.htm' },
          { title: 'American Battlefield Trust: Ambush, Francis Marion and the Art of Guerrilla Warfare', url: 'https://www.battlefields.org/learn/articles/ambush-francis-marion-and-art-guerrilla-warfare' },
          { title: 'Smithsonian Magazine: The Swamp Fox', url: 'https://www.smithsonianmag.com/history/the-swamp-fox-157330429/' }
        ]
      },
      {
        id: 'rescued-marylanders',
        stageId: 'great-savannah',
        title: 'Rescued, but Unwilling',
        body: 'On August 25, 1780, Marion and about 70 men surprised a British and Loyalist guard at Thomas Sumter\'s abandoned plantation near Nelson\'s Ferry. They freed about 150 Maryland Continentals captured at Camden nine days before. But the rescued regulars did not want militia officers over them, and some simply left. Marion warned General Gates that they would "desert, to a man" and soon sent them on.',
        quiz: {
          question: 'How did the rescued Marylanders feel about serving with Marion?',
          options: ['They joined him gladly', 'They did not want to serve under him', 'They asked to stay for the whole war'],
          answerIndex: 1
        },
        sources: [
          { title: 'Journal of the American Revolution: Surprise Attack at Great Savannah', url: 'https://allthingsliberty.com/2026/03/surprise-attack-at-great-savannah/' },
          { title: 'American Battlefield Trust: "I am certain they will desert" (Marion to Gates, 29 August 1780)', url: 'https://www.battlefields.org/learn/primary-sources/i-am-certain-they-will-desert-francis-marion-battle-great-savannah' }
        ]
      },

      // ---- blue-savannah ----
      {
        id: 'blue-savannah-ambush',
        stageId: 'blue-savannah',
        title: 'Back Into the Swamp',
        body: 'On September 4, 1780, Marion, with about 50 mounted men, met a Loyalist militia force nearly five times larger under Major Micajah Ganey. His advance guard scattered Ganey\'s own advance party. Then Marion fell back into the Blue Savannah swamp, circled around and ambushed the rest, who fired one volley and fled. Afterwards about sixty volunteers joined Marion, doubling his band.',
        quiz: {
          question: 'What did Marion do after falling back into the swamp?',
          options: ['He surrendered', 'He built a log fort', 'He circled around and set an ambush'],
          answerIndex: 2
        },
        sources: [
          { title: 'Encyclopedia of the American Revolution (Encyclopedia.com): Blue Savannah', url: 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/blue-savannah-south-carolina' },
          { title: 'SC Department of Archives and History: Battles, Skirmishes and Actions of the Revolution in South Carolina', url: 'https://scdah.sc.gov/sites/scdah/files/Documents/Research%20and%20Genealogy/Resources/Military%20Records/BattlesSkirmishes.pdf' }
        ]
      },
      {
        id: 'ganey-switches',
        stageId: 'blue-savannah',
        title: 'Enemies, Then Comrades',
        body: 'In the low country this was a war between neighbours as much as a war against Britain. The Loyalist militia Marion beat at Blue Savannah were local men under Micajah Ganey, and one of Ganey\'s captains, Jesse Barefield, had earlier served in the South Carolina Continentals. Two years later, Ganey and about 40 of his men had changed sides and were riding with Marion.',
        quiz: {
          question: 'What had Ganey and his men done by 1782?',
          options: ['Sailed home to England', 'Captured Marion', 'Changed sides and joined Marion'],
          answerIndex: 2
        },
        sources: [
          { title: 'Encyclopedia of the American Revolution (Encyclopedia.com): Blue Savannah', url: 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/blue-savannah-south-carolina' },
          { title: 'American Battlefield Trust: Ambush, Francis Marion and the Art of Guerrilla Warfare', url: 'https://www.battlefields.org/learn/articles/ambush-francis-marion-and-art-guerrilla-warfare' }
        ]
      },

      // ---- black-mingo ----
      {
        id: 'horse-named-ball',
        stageId: 'black-mingo',
        title: 'A Horse Named Ball',
        body: 'Near midnight on September 28, 1780, Marion\'s men rode to surprise Colonel John Coming Ball\'s 46 Loyalists at a tavern near Shepherd\'s Ferry on Black Mingo Creek. The noise of horses crossing a bridge woke the guard, so Ball\'s men were ready. Even so, after a short, sharp fight they gave way. Marion took Ball\'s fine horse, renamed it Ball, and rode it for the rest of the war.',
        quiz: {
          question: 'What did Marion name the horse he captured?',
          options: ['Ball', 'Liberty', 'Swamp Fox'],
          answerIndex: 0
        },
        sources: [
          { title: 'Encyclopedia of the American Revolution (Encyclopedia.com): Black Mingo Creek', url: 'https://encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/black-mingo-creek-south-carolina' },
          { title: 'South Carolina Historical Society: The Skirmish at Black Mingo Creek', url: 'https://schistory.org/september-1780-francis-marion-and-his-men-defeat-the-british-in-the-skirmish-at-black-mingo-creek/' }
        ]
      },
      {
        id: 'jim-capers',
        stageId: 'black-mingo',
        title: 'The Drum Major',
        body: 'Black South Carolinians fought on both sides of this war, and some rode with Marion. Jim Capers, a drum major who enlisted in 1775, served with Marion\'s partisans from 1780. At Eutaw Springs in 1781 he took sword cuts to the head and face and a shot through his side. Whether he was free when he enlisted is still debated. He applied for a pension in 1849, at about 107.',
        quiz: {
          question: 'What was Jim Capers\'s job in the army?',
          options: ['Drum major', 'Ship\'s cook', 'Surgeon'],
          answerIndex: 0
        },
        sources: [
          { title: 'American Battlefield Trust: Jim Capers', url: 'https://battlefields.org/learn/biographies/jim-capers' },
          { title: 'Age of Revolutions: The Drum Major\'s Revolution (Jim Capers and Francis Marion)', url: 'https://ageofrevolutions.com/2026/01/26/the-drum-majors-revolution-the-black-patriot-experience-through-the-eyes-of-jim-capers-and-francis-marion/' }
        ]
      },

      // ---- tearcoat-swamp ----
      {
        id: 'tearcoat-midnight',
        stageId: 'tearcoat-swamp',
        title: 'Midnight at Tearcoat',
        body: 'In October 1780, Loyalist militia under Samuel Tynes were gathering by Tearcoat Swamp and, it seems, had posted no sentries. Shortly after midnight on October 25, Marion\'s 150 men struck from three sides and the Loyalists scattered. Marion lost no one and took about 80 horses with saddles, plus muskets and ammunition. Some of the beaten Loyalists later joined Marion\'s own band.',
        quiz: {
          question: 'What did Marion\'s men capture at Tearcoat Swamp?',
          options: ['A British warship', 'Lord Cornwallis', 'About 80 horses'],
          answerIndex: 2
        },
        sources: [
          { title: 'American Battlefield Trust: Tearcoat Swamp', url: 'https://www.battlefields.org/learn/revolutionary-war/battles/tearcoat-swamp' },
          { title: 'Encyclopedia of the American Revolution (Encyclopedia.com): Tearcoat Swamp', url: 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/tearcoat-swamp-south-carolina' }
        ]
      },
      {
        id: 'the-old-fox',
        stageId: 'tearcoat-swamp',
        title: 'Who Named the Swamp Fox?',
        body: 'On November 8, 1780, Banastre Tarleton chased Marion for some seven hours and 26 miles until Marion vanished into Ox Swamp. The famous tale says Tarleton gave up, grumbling that the devil himself could not catch "this damned old fox," and the Swamp Fox was named. But historians hedge it: he "is said to have" said it, or "supposedly" did. In his own later history, Tarleton claimed he would have caught Marion had he not been called away.',
        quiz: {
          question: 'How do historians describe Tarleton\'s "old fox" remark?',
          options: ['As something he supposedly said', 'As a line from his official report', 'As a letter to the King'],
          answerIndex: 0
        },
        sources: [
          { title: 'American Battlefield Trust: Ox Swamp', url: 'https://www.battlefields.org/learn/revolutionary-war/battles/ox-swamp' },
          { title: 'Museum of the American Revolution: The Swamp Fox (excerpt, John Oller)', url: 'https://www.amrevmuseum.org/read-the-revolution/the-swamp-fox' },
          { title: 'NPS Ninety Six NHS: General Francis Marion', url: 'https://www.nps.gov/nisi/learn/historyculture/general-francis-marion.htm' }
        ]
      },

      // ---- snows-island ----
      {
        id: 'island-camp',
        stageId: 'snows-island',
        title: 'The Island Camp',
        body: 'Snow\'s Island, about 5,000 acres of swampy forest where the Pee Dee River meets Lynches and Clark\'s creeks, became Marion\'s base in the winter of 1780-81. His men felled trees and broke bridges to guard the approaches. In March 1781 a British force under Welbore Ellis Doyle raided the camp, but the defenders destroyed the supplies and ammunition before they could be taken.',
        quiz: {
          question: 'What did the defenders do when Doyle raided Snow\'s Island?',
          options: ['Handed over the ammunition', 'Burned the British boats', 'Destroyed the supplies first'],
          answerIndex: 2
        },
        sources: [
          { title: 'The Liberty Trail: Snow\'s Island', url: 'https://thelibertytrail.org/travel-inspirations/tours/snows-island' },
          { title: 'U.S. Senate: General Marion Inviting a British Officer to Share His Meal', url: 'https://www.senate.gov/art-artifacts/fine-art/paintings/33_00002_000.htm' },
          { title: 'Smithsonian Magazine: The Swamp Fox', url: 'https://www.smithsonianmag.com/history/the-swamp-fox-157330429/' }
        ]
      },
      {
        id: 'sweet-potato-painting',
        stageId: 'snows-island',
        title: 'The Sweet Potato Dinner',
        body: 'A painting by John Blake White, now in the U.S. Senate\'s collection, shows Marion at Snow\'s Island offering a visiting British officer a meal of roasted sweet potatoes. Legend says the officer was so impressed that he changed sides; no one has proved it. Even the cook is disputed: one veteran\'s pension claim says he roasted the potatoes himself, while the Black man in the painting has been identified as Oscar.',
        quiz: {
          question: 'Which part of the sweet potato story is unproven?',
          options: ['That Marion had a camp at Snow\'s Island', 'That the British officer changed sides', 'That the painting exists'],
          answerIndex: 1
        },
        sources: [
          { title: 'U.S. Senate: General Marion Inviting a British Officer to Share His Meal', url: 'https://www.senate.gov/art-artifacts/fine-art/paintings/33_00002_000.htm' },
          { title: 'Smithsonian Magazine: The Swamp Fox', url: 'https://www.smithsonianmag.com/history/the-swamp-fox-157330429/' },
          { title: 'Boston 1775 (J. L. Bell): Rediscovering Oscar Marion', url: 'https://boston1775.blogspot.com/2006/12/rediscovering-oscar-marion.html?m=1' }
        ]
      },

      // ---- fort-watson ----
      {
        id: 'maham-tower',
        stageId: 'fort-watson',
        title: 'Maham\'s Log Tower',
        body: 'The British built Fort Watson on top of an old Native American mound by the Santee River. In April 1781 Marion and Henry Lee besieged it, but they had no cannon. So Lieutenant Colonel Hezekiah Maham proposed a tower of notched logs. Built in one night, it rose about 30 feet, above the fort\'s walls, and at dawn riflemen fired down into the fort. On April 23 the garrison surrendered.',
        quiz: {
          question: 'How did the Americans fire into Fort Watson without cannon?',
          options: ['From boats on the river', 'From a log tower', 'Through a tunnel'],
          answerIndex: 1
        },
        sources: [
          { title: 'American Battlefield Trust: Siege of Fort Watson', url: 'https://battlefields.org/learn/revolutionary-war/battles/siege-fort-watson' },
          { title: 'NPS: Francis Marion', url: 'https://www.nps.gov/people/francis-marion.htm' }
        ]
      },
      {
        id: 'never-freed',
        stageId: 'fort-watson',
        title: 'Oscar, Who Was Never Freed',
        body: 'Oscar, a man Marion enslaved, went with him through the war. A veteran who knew them both wrote that Oscar stayed with Marion through all his difficulties; he cooked, mended clothes and probably fought too. Marion fought for American liberty but kept people enslaved, and Oscar never received his freedom. Almost nothing else is known of him, because enslaved people rarely appear in the records.',
        quiz: {
          question: 'What did Oscar never receive?',
          options: ['A uniform', 'His freedom', 'A horse'],
          answerIndex: 1
        },
        sources: [
          { title: 'Boston 1775 (J. L. Bell): Rediscovering Oscar Marion', url: 'https://boston1775.blogspot.com/2006/12/rediscovering-oscar-marion.html?m=1' },
          { title: 'Smithsonian Magazine: The Swamp Fox', url: 'https://www.smithsonianmag.com/history/the-swamp-fox-157330429/' },
          { title: 'Age of Revolutions: The Drum Major\'s Revolution (Jim Capers and Francis Marion)', url: 'https://ageofrevolutions.com/2026/01/26/the-drum-majors-revolution-the-black-patriot-experience-through-the-eyes-of-jim-capers-and-francis-marion/' }
        ]
      }
    ]
  },
  cowpens: {
    name: 'Cowpens and the Carolinas',
    years: '1780-81',
    flavour: 'Backcountry riflemen, a cattle pasture and a trap: the war turns in the Carolinas.',
    places: [
      { id: 'kings-mountain', name: 'Kings Mountain' },
      { id: 'the-cow-pens', name: 'The Cow Pens' },
      { id: 'militia-line', name: 'The Militia Line' },
      { id: 'continental-line', name: 'The Continental Line' },
      { id: 'washingtons-charge', name: 'Washington\'s Charge' },
      { id: 'guilford-courthouse', name: 'Guilford Courthouse' }
    ],
    lessons: [
      // ---- kings-mountain ----
      {
        id: 'only-one-briton',
        stageId: 'kings-mountain',
        title: 'Only One Briton',
        body: 'On October 7, 1780, Patriot militia attacked a Loyalist force on a rocky hilltop at Kings Mountain, South Carolina. Its commander, Major Patrick Ferguson, was killed, and roughly 700 of his men were captured. Strangest of all, almost no one there was British. The Park Service puts it plainly: other than Ferguson, everyone on that hill, on both sides, was an American.',
        quiz: {
          question: 'Who was the only non-American at Kings Mountain?',
          options: ['Banastre Tarleton', 'Major Patrick Ferguson', 'Lord Cornwallis'],
          answerIndex: 1
        },
        sources: [
          { title: 'NPS Kings Mountain NMP: Patriots and Loyalists', url: 'https://www.nps.gov/kimo/learn/patriots-and-loyalists.htm' },
          { title: 'American Battlefield Trust: Kings Mountain', url: 'https://www.battlefields.org/learn/revolutionary-war/battles/kings-mountain' },
          { title: 'NPS Blue Ridge Parkway: Overmountain Victory', url: 'https://www.nps.gov/blri/learn/historyculture/overmountain-men.htm' }
        ]
      },
      {
        id: 'fire-and-sword',
        stageId: 'kings-mountain',
        title: 'Over the Mountains',
        body: 'In the autumn of 1780, Ferguson warned the settlers beyond the Appalachians that unless they stayed loyal he would hang their leaders and lay waste their land "with fire and sword." It backfired. Nearly 1,000 mounted riflemen, the "Overmountain Men," crossed the Blue Ridge to find him. They used stealth to surprise Ferguson\'s camp, and in about an hour it was over.',
        quiz: {
          question: 'What did Ferguson\'s threat lead the Overmountain Men to do?',
          options: ['Stay home and keep quiet', 'Swear loyalty to the King', 'Cross the mountains to attack him'],
          answerIndex: 2
        },
        sources: [
          { title: 'NPS Blue Ridge Parkway: Overmountain Victory', url: 'https://www.nps.gov/blri/learn/historyculture/overmountain-men.htm' },
          { title: 'American Battlefield Trust: Kings Mountain', url: 'https://www.battlefields.org/learn/revolutionary-war/battles/kings-mountain' }
        ]
      },

      // ---- the-cow-pens ----
      {
        id: 'what-is-a-cowpens',
        stageId: 'the-cow-pens',
        title: 'What Is a Cowpens?',
        body: 'A "cowpens" was just what it sounds like: a pasture where cattle were kept. Settlers wintered their cattle on the rich grass near Thicketty Mountain, and grazing kept the ground open. In January 1781 Daniel Morgan chose this well-known cow pasture to make his stand, with rising ground for his regulars and the Broad River behind his men.',
        quiz: {
          question: 'What was "the Cow Pens" before the battle?',
          options: ['A cattle pasture', 'A British fort', 'A tobacco farm'],
          answerIndex: 0
        },
        sources: [
          { title: 'NPS Cowpens NB: From Cow Pasture to Battlefield', url: 'https://www.nps.gov/places/from-cow-pasture-to-battlefield.htm' },
          { title: 'NPS Cowpens NB: Frequently Asked Questions', url: 'https://nps.gov/cowp/faqs.htm' },
          { title: 'American Battlefield Trust: Cowpens', url: 'https://www.battlefields.org/learn/articles/cowpens' }
        ]
      },
      {
        id: 'night-before',
        stageId: 'the-cow-pens',
        title: 'The Night Before',
        body: 'Banastre Tarleton, only 26, had been chasing Morgan for days. On January 16, 1781, Morgan stopped at the Cowpens with the flooded Broad River six miles behind him. That night he went from campfire to campfire encouraging his men, even proposing a contest of bravery between the Georgia and Carolina companies. One soldier remembered the army "in good spirits and very willing to fight."',
        quiz: {
          question: 'What did Morgan do on the night before the battle?',
          options: ['Went from campfire to campfire', 'Slept in a farmhouse', 'Rode off to find Greene'],
          answerIndex: 0
        },
        sources: [
          { title: 'NPS: Battle of Cowpens', url: 'https://www.nps.gov/articles/000/battle-of-cowpens.htm' },
          { title: 'American Battlefield Trust: Cowpens', url: 'https://www.battlefields.org/learn/articles/cowpens' }
        ]
      },

      // ---- militia-line ----
      {
        id: 'two-volleys',
        stageId: 'militia-line',
        title: 'Just Two Volleys',
        body: 'Morgan built his plan around what militia could really do. Sharpshooters behind trees went first, picking off officers and dragoons. Behind them, Andrew Pickens\'s militia were ordered to fire two volleys and then fall back behind the Continentals. Their falling back was not a rout: it was part of the plan.',
        quiz: {
          question: 'What were Pickens\'s militia ordered to do?',
          options: ['Hold their ground to the last man', 'Fire two volleys, then fall back', 'Charge the British cannons'],
          answerIndex: 1
        },
        sources: [
          { title: 'NPS: Battle of Cowpens', url: 'https://www.nps.gov/articles/000/battle-of-cowpens.htm' },
          { title: 'American Battlefield Trust: Cowpens', url: 'https://www.battlefields.org/learn/articles/cowpens' },
          { title: 'Mount Vernon: Battle of Cowpens', url: 'https://www.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-cowpens' }
        ]
      },
      {
        id: 'names-we-know',
        stageId: 'militia-line',
        title: 'Fifteen Names',
        body: 'The Park Service can document fifteen Black men who fought for the Americans at Cowpens. Edward Harris said he and his parents were free; he served in the 3rd South Carolina and later the militia. Dick Pickens, Andrew Pickens\'s servant, stayed in the rear; after the battle he took boots from a British officer who seemed dead and traded them for a drink of water.',
        quiz: {
          question: 'What did Dick Pickens trade the officer\'s boots for?',
          options: ['A horse', 'A musket', 'A drink of water'],
          answerIndex: 2
        },
        sources: [
          { title: 'NPS: Patriot Minorities at the Battle of Cowpens', url: 'https://www.nps.gov/articles/000/patriot-minorities-at-the-battle-of-cowpens.htm' },
          { title: 'NPS: Battle of Cowpens', url: 'https://www.nps.gov/articles/000/battle-of-cowpens.htm' }
        ]
      },

      // ---- continental-line ----
      {
        id: 'mistaken-order',
        stageId: 'continental-line',
        title: 'The Order Nobody Meant',
        body: 'John Eager Howard ordered the right end of his Continental line to turn slightly to face a threat. In the din, the men took it as an order to retreat, and the line began walking back in good order. The British, sure they had won, rushed after them, their own ranks breaking up. Then the Continentals turned, fired a volley together and charged with the bayonet.',
        quiz: {
          question: 'Why did Howard\'s line start to fall back?',
          options: ['A mistaken order', 'They ran out of powder', 'Morgan told them to go home'],
          answerIndex: 0
        },
        sources: [
          { title: 'NPS: Battle of Cowpens', url: 'https://www.nps.gov/articles/000/battle-of-cowpens.htm' },
          { title: 'Mount Vernon: Battle of Cowpens', url: 'https://www.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-cowpens' }
        ]
      },
      {
        id: 'double-envelopment',
        stageId: 'continental-line',
        title: 'The Militia Come Back',
        body: 'Morgan rode among the men crying, "form, form, my brave fellows! Old Morgan was never beaten!" Then the militia who had fallen back re-formed and came in on one flank, while William Washington\'s horsemen struck the other. Caught on both sides, the British infantry began throwing down their arms. Morgan called it a double envelopment, and the whole battle took less than an hour.',
        quiz: {
          question: 'Who came back into the fight on one flank?',
          options: ['French marines', 'The re-formed militia', 'Hessian grenadiers'],
          answerIndex: 1
        },
        sources: [
          { title: 'NPS: Battle of Cowpens', url: 'https://www.nps.gov/articles/000/battle-of-cowpens.htm' },
          { title: 'Mount Vernon: Battle of Cowpens', url: 'https://www.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-cowpens' },
          { title: 'American Battlefield Trust: Cowpens', url: 'https://www.battlefields.org/learn/articles/cowpens' }
        ]
      },

      // ---- washingtons-charge ----
      {
        id: 'the-bugler',
        stageId: 'washingtons-charge',
        title: 'Swords and a Bugler',
        body: 'Lieutenant Colonel William Washington led the American cavalry. Near the end he fought Tarleton and two officers hand to hand, and a young bugler saved him by shooting a British rider with a raised sabre. Who he was is uncertain: a later painting shows a Black servant firing the shot, but no record of him survives. Tarleton shot Washington\'s horse and escaped.',
        quiz: {
          question: 'Who saved William Washington in the sword fight?',
          options: ['General Morgan', 'A young bugler', 'Tarleton\'s own aide'],
          answerIndex: 1
        },
        sources: [
          { title: 'NPS: Battle of Cowpens', url: 'https://www.nps.gov/articles/000/battle-of-cowpens.htm' },
          { title: 'NPS: Patriot Minorities at the Battle of Cowpens', url: 'https://www.nps.gov/articles/000/patriot-minorities-at-the-battle-of-cowpens.htm' },
          { title: 'Mount Vernon: Battle of Cowpens', url: 'https://www.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-cowpens' }
        ]
      },
      {
        id: 'devil-of-a-whipping',
        stageId: 'washingtons-charge',
        title: 'A Devil of a Whipping',
        body: 'Tarleton brought about 1,150 men to Cowpens. In under an hour, roughly 110 of them were killed and some 200 wounded, and about 500 to 600 were taken prisoner, along with his two small cannons. Morgan lost about 12 killed and 60 wounded. Morgan said he had given Tarleton "a devil of a whipping." Tarleton escaped with a handful of riders.',
        quiz: {
          question: 'About how many British were taken prisoner at Cowpens?',
          options: ['About 50', 'About 5,000', 'About 500 to 600'],
          answerIndex: 2
        },
        sources: [
          { title: 'Mount Vernon: Battle of Cowpens', url: 'https://www.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-cowpens' },
          { title: 'NPS: Battle of Cowpens', url: 'https://www.nps.gov/articles/000/battle-of-cowpens.htm' },
          { title: 'American Battlefield Trust: Cowpens', url: 'https://www.battlefields.org/learn/articles/cowpens' }
        ]
      },

      // ---- guilford-courthouse ----
      {
        id: 'race-to-the-dan',
        stageId: 'guilford-courthouse',
        title: 'The Race to the Dan',
        body: 'After Cowpens, Cornwallis burned his own baggage so his army could move faster and chased the Americans north across North Carolina. Militia slowed him at the river crossings, and in February 1781 General Nathanael Greene\'s army got over the Dan River into Virginia first. Reinforced, Greene came back with about 4,400 men to fight at Guilford Courthouse.',
        quiz: {
          question: 'Why did Cornwallis burn his own baggage?',
          options: ['To move faster', 'To stop disease', 'To signal his navy'],
          answerIndex: 0
        },
        sources: [
          { title: 'NPS: Battle of Cowpens', url: 'https://www.nps.gov/articles/000/battle-of-cowpens.htm' },
          { title: 'NC Department of Natural and Cultural Resources: Guilford Courthouse (J-3)', url: 'https://dncr.nc.gov/blog/2024/01/03/guilford-courthouse-j-3' }
        ]
      },
      {
        id: 'costly-field',
        stageId: 'guilford-courthouse',
        title: 'A Win That Cost Too Much',
        body: 'On March 15, 1781, Greene set three lines about 400 yards apart at Guilford Courthouse. The British broke through and held the field, but about a quarter of Cornwallis\'s army was killed or wounded. His guns did fire into a melee that included his own men, but the story that he ordered it over his officers\' warnings is apocryphal. Cornwallis soon marched to Wilmington, then on into Virginia.',
        quiz: {
          question: 'Who held the field at the end of Guilford Courthouse?',
          options: ['The Americans', 'Nobody: both armies left', 'The British'],
          answerIndex: 2
        },
        sources: [
          { title: 'NC Department of Natural and Cultural Resources: Guilford Courthouse (J-3)', url: 'https://dncr.nc.gov/blog/2024/01/03/guilford-courthouse-j-3' },
          { title: 'Mount Vernon: Battle of Guilford Courthouse', url: 'https://www.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-guilford-courthouse/' },
          { title: 'NPS Guilford Courthouse NMP: Patriot Soldiers', url: 'https://home.nps.gov/guco/learn/historyculture/patriot-soldiers.htm' }
        ]
      }
    ]
  },
  yorktown: {
    name: 'Yorktown',
    years: '1781',
    flavour: 'French ships, a Franco-American army and the siege that trapped Cornwallis.',
    places: [
      { id: 'virginia-capes', name: 'The Virginia Capes' },
      { id: 'williamsburg-camp', name: 'Williamsburg Camp' },
      { id: 'first-parallel', name: 'The First Parallel' },
      { id: 'redoubts-9-10', name: 'Redoubts 9 and 10' },
      { id: 'york-river', name: 'Storm on the York' },
      { id: 'surrender-field', name: 'Surrender Field' }
    ],
    lessons: [
      // ---- virginia-capes ----
      {
        id: 'battle-of-the-capes',
        stageId: 'virginia-capes',
        title: 'The Battle That Sealed the Bay',
        body: 'On September 5, 1781, a British fleet under Admiral Graves reached the mouth of Chesapeake Bay and found the French fleet of Admiral de Grasse already there, 24 to 28 ships of the line by different counts. They fought until sunset. The British got the worse of it and sailed back to New York, leaving Cornwallis at Yorktown with no help coming by sea.',
        quiz: {
          question: 'What did the British fleet do after the Battle of the Capes?',
          options: ['Landed troops at Yorktown', 'Sailed back to New York', 'Captured de Grasse'],
          answerIndex: 1
        },
        sources: [
          { title: 'NPS Colonial NHP: Battle of the Capes', url: 'https://home.nps.gov/york/learn/historyculture/battle-of-the-capes.htm' },
          { title: 'Mount Vernon: Battle of the Chesapeake', url: 'https://www.mountvernon.org/library/digitalhistory/digital-encyclopedia/article/battle-of-the-chesapeake' },
          { title: 'Encyclopedia of the American Revolution (Encyclopedia.com): Yorktown, Siege of', url: 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/yorktown-siege' }
        ]
      },
      {
        id: 'de-grasse-deadline',
        stageId: 'virginia-capes',
        title: 'An Admiral on a Deadline',
        body: 'Admiral de Grasse brought his fleet north from the French Caribbean for a short season only: he could stay until October 15. He also carried about 3,000 French soldiers, landed near Jamestown to join Lafayette. During the battle off the capes, eight more French warships under the Comte de Barras arrived from Newport, Rhode Island, and the French held the bay.',
        quiz: {
          question: 'How long could de Grasse keep his fleet off Virginia?',
          options: ['All winter', 'For two years', 'Until October 15'],
          answerIndex: 2
        },
        sources: [
          { title: 'NPS: Washington-Rochambeau Revolutionary Route', url: 'https://www.nps.gov/waro/learn/historyculture/washington-rochambeau-revolutionary-route.htm' },
          { title: 'NPS Colonial NHP: Battle of the Capes', url: 'https://home.nps.gov/york/learn/historyculture/battle-of-the-capes.htm' }
        ]
      },

      // ---- williamsburg-camp ----
      {
        id: 'march-south',
        stageId: 'williamsburg-camp',
        title: 'Paid in French Coin',
        body: 'In August 1781 Washington and Rochambeau marched their armies south from the Hudson, roughly 4,250 French and 2,100 Continentals. At Head of Elk in Maryland, Washington paid his men in hard coin borrowed from Rochambeau. By late September some 17,600 allied soldiers had gathered at Williamsburg, and about half the ground troops in the siege that followed were French.',
        quiz: {
          question: 'Where did Washington get the hard coin to pay his men?',
          options: ['He borrowed it from Rochambeau', 'From the British army\'s pay chest', 'From his own farm'],
          answerIndex: 0
        },
        sources: [
          { title: 'NPS: Washington-Rochambeau Revolutionary Route', url: 'https://www.nps.gov/waro/learn/historyculture/washington-rochambeau-revolutionary-route.htm' },
          { title: 'NPS Colonial NHP: History of the Siege', url: 'https://home.nps.gov/york/learn/historyculture/history-of-the-siege.htm' },
          { title: 'Encyclopedia of the American Revolution (Encyclopedia.com): Yorktown, Siege of', url: 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/yorktown-siege' }
        ]
      },
      {
        id: 'james-lafayette',
        stageId: 'williamsburg-camp',
        title: 'The Spy Called James',
        body: 'James, a man enslaved by William Armistead, spied for Lafayette in 1781 with Armistead\'s consent; he later said he often went into the British camp "at the peril of his life." A popular story has him waiting tables at Cornwallis\'s headquarters, but evidence for that is thin. Lafayette praised his "essential services," and in 1787 Virginia freed him. He took the name James Lafayette.',
        quiz: {
          question: 'What is doubtful about James Lafayette\'s story?',
          options: ['That he served at Cornwallis\'s headquarters', 'That he spied for Lafayette', 'That Virginia freed him'],
          answerIndex: 0
        },
        sources: [
          { title: 'Encyclopedia Virginia: James Lafayette (ca. 1748-1830)', url: 'https://encyclopediavirginia.org/entries/lafayette-james-ca-1748-1830/' },
          { title: 'Journal of the American Revolution: James Lafayette (James Armistead), American Spy', url: 'https://allthingsliberty.com/2017/09/james-lafayette-james-armistead-american-spy/' }
        ]
      },

      // ---- first-parallel ----
      {
        id: 'line-in-one-night',
        stageId: 'first-parallel',
        title: 'A Trench in One Night',
        body: 'On the night of October 6, 1781, allied soldiers dug the first siege trench, called a parallel, facing the British works. Rain had softened the ground, and the line went up in a single night. By October 9 the guns were in place. The French opened fire at 3 in the afternoon, and Washington fired the first American gun around 5. French red-hot shot set the British ship Charon ablaze.',
        quiz: {
          question: 'Who fired the first American gun at Yorktown?',
          options: ['Lafayette', 'Alexander Hamilton', 'George Washington'],
          answerIndex: 2
        },
        sources: [
          { title: 'NPS Colonial NHP: Chronology of the Siege of Yorktown', url: 'https://www.nps.gov/york/learn/historyculture/siegetimeline.htm' },
          { title: 'NPS Colonial NHP: History of the Siege', url: 'https://home.nps.gov/york/learn/historyculture/history-of-the-siege.htm' },
          { title: 'Encyclopedia of the American Revolution (Encyclopedia.com): Yorktown, Siege of', url: 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/yorktown-siege' }
        ]
      },
      {
        id: 'turned-adrift',
        stageId: 'first-parallel',
        title: 'Freedom Seekers Turned Adrift',
        body: 'Thousands of enslaved Virginians had fled to the British army, hoping for freedom, and Black labour built the Yorktown fortifications. During the siege, with smallpox spreading, Cornwallis expelled about 2,000 Black people from his lines, and many died. After the surrender, Washington ordered the runaways rounded up and held under guard until they could be returned to the people who claimed to own them.',
        quiz: {
          question: 'What did Washington order done with the runaways after the surrender?',
          options: ['They were given land', 'They were held under guard for return', 'They were shipped to France'],
          answerIndex: 1
        },
        sources: [
          { title: 'Encyclopedia of the American Revolution (Encyclopedia.com): Yorktown, Siege of', url: 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/yorktown-siege' },
          { title: 'Journal of the American Revolution: The Yorktown Tragedy, Washington\'s Slave Roundup', url: 'https://allthingsliberty.com/2021/10/the-yorktown-tragedy-washingtons-slave-roundup/' },
          { title: 'Colonial Williamsburg, Trend & Tradition: Revolutionary Fever', url: 'https://www.colonialwilliamsburg.org/discover/resource-hub/trend-tradition-magazine/trend-tradition-autumn-2020/revolutionary-fever/' }
        ]
      },

      // ---- redoubts-9-10 ----
      {
        id: 'redoubt-ten',
        stageId: 'redoubts-9-10',
        title: 'The Password Was Rochambeau',
        body: 'Two British strongpoints, Redoubts 9 and 10, blocked the allies\' second trench. On the night of October 14, 1781, about 400 Americans under Alexander Hamilton rushed Redoubt 10 with unloaded muskets, so no accidental shot would give them away. Their password was "Rochambeau," the name of the French general. Inside the redoubt, the fighting was over in less than ten minutes.',
        quiz: {
          question: 'What was the password for the attack on Redoubt 10?',
          options: ['Liberty', 'Rochambeau', 'Victory or Death'],
          answerIndex: 1
        },
        sources: [
          { title: 'American Battlefield Trust: Fix Bayonets, the Revolution\'s Climactic Assault at Yorktown', url: 'https://www.battlefields.org/learn/articles/fix-bayonets-revolutions-climactic-assault-yorktown' },
          { title: 'Journal of the American Revolution: What They Saw and Did at Yorktown\'s Redoubts 9 and 10', url: 'https://allthingsliberty.com/2020/04/what-they-saw-and-did-at-yorktowns-redoubts-9-and-10/' },
          { title: 'NPS Colonial NHP: History of the Siege', url: 'https://home.nps.gov/york/learn/historyculture/history-of-the-siege.htm' }
        ]
      },
      {
        id: 'redoubt-nine',
        stageId: 'redoubts-9-10',
        title: 'Raining Bullets',
        body: 'At the same time, about 400 French soldiers attacked Redoubt 9, held by some 120 British and German troops. The abatis there was still standing, so the French waited under heavy musket fire while their pioneers hacked a way through; one French soldier said "it was raining bullets." The fight took about half an hour, and the French lost 15 killed and 77 wounded.',
        quiz: {
          question: 'Why did the French have to wait under fire at Redoubt 9?',
          options: ['Pioneers had to cut through the abatis', 'Their officers were lost', 'They were waiting for the fleet'],
          answerIndex: 0
        },
        sources: [
          { title: 'American Battlefield Trust: Fix Bayonets, the Revolution\'s Climactic Assault at Yorktown', url: 'https://www.battlefields.org/learn/articles/fix-bayonets-revolutions-climactic-assault-yorktown' },
          { title: 'NPS Colonial NHP: History of the Siege', url: 'https://home.nps.gov/york/learn/historyculture/history-of-the-siege.htm' },
          { title: 'Journal of the American Revolution: What They Saw and Did at Yorktown\'s Redoubts 9 and 10', url: 'https://allthingsliberty.com/2020/04/what-they-saw-and-did-at-yorktowns-redoubts-9-and-10/' }
        ]
      },

      // ---- york-river ----
      {
        id: 'storm-on-the-river',
        stageId: 'york-river',
        title: 'The Storm on the York',
        body: 'By October 16, 1781, allied cannon were firing on Cornwallis at point-blank range. That night he tried to ferry his army across the York River to Gloucester Point in small boats, hoping to break out toward New York. Around midnight a violent storm blew up and scattered the boats. Next morning a British drummer beat a parley, and an officer with a white flag asked for a ceasefire.',
        quiz: {
          question: 'What wrecked Cornwallis\'s escape across the York River?',
          options: ['A storm', 'A French warship', 'A frozen river'],
          answerIndex: 0
        },
        sources: [
          { title: 'NPS Colonial NHP: History of the Siege', url: 'https://home.nps.gov/york/learn/historyculture/history-of-the-siege.htm' },
          { title: 'NPS Colonial NHP: Chronology of the Siege of Yorktown', url: 'https://www.nps.gov/york/learn/historyculture/siegetimeline.htm' },
          { title: 'Encyclopedia of the American Revolution (Encyclopedia.com): Yorktown, Siege of', url: 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/yorktown-siege' }
        ]
      },
      {
        id: 'rhode-island-regiment',
        stageId: 'york-river',
        title: 'Freedom for Service',
        body: 'In 1778 Rhode Island passed a law promising freedom to enslaved men who enlisted, with their owners paid by the state. Fewer than 200 Black men ever joined its 1st Regiment, which marched south with the allied army to Yorktown in 1781. Freedom came at a heavy price: of about 125 formerly enslaved recruits, roughly 51 died during the war, most likely of disease.',
        quiz: {
          question: 'What did Rhode Island\'s 1778 law promise enslaved men who enlisted?',
          options: ['A farm in Ohio', 'Double pay', 'Their freedom'],
          answerIndex: 2
        },
        sources: [
          { title: 'American Battlefield Trust: African Americans in the Rhode Island Regiments, 1775-1783', url: 'https://www.battlefields.org/learn/articles/negro-mulatto-or-indian-man-slaves-african-americans-rhode-island-regiments-1775-1783' },
          { title: 'Mount Vernon: African Americans in the Revolutionary War', url: 'https://www.mountvernon.org/george-washington/the-revolutionary-war/african-americans-in-the-revolutionary-war/' }
        ]
      },

      // ---- surrender-field ----
      {
        id: 'upside-down',
        stageId: 'surrender-field',
        title: 'What Did the Band Play?',
        body: 'A favourite story says the British played "The World Turned Upside Down" as they surrendered on October 19, 1781. It first appeared in print in 1828, 47 years later, passed on second-hand by an officer who was in Europe at the time of the surrender. The surrender terms called only for drums beating a British or German march. No one knows exactly what was played.',
        quiz: {
          question: 'When did the "World Turned Upside Down" story first appear in print?',
          options: ['On the day of the surrender', 'In 1828, decades later', 'In a letter from Cornwallis'],
          answerIndex: 1
        },
        sources: [
          { title: 'Mount Vernon, Colonial Music Institute: A March Allegedly Played at Yorktown', url: 'https://edit.mountvernon.org/library/digitalhistory/colonial-music-institute/essays/a-march-allegedly-played-at-yorktown' },
          { title: 'Library of Congress, In the Muse: Hamilton Turns the World Upside Down', url: 'https://blogs.loc.gov/music/2015/10/hamilton-turns-the-world-upside-down/' },
          { title: 'American Battlefield Trust: Revolutionary War Yorktown', url: 'https://battlefields.org/learn/articles/revolutionary-war-yorktown' }
        ]
      },
      {
        id: 'not-the-end',
        stageId: 'surrender-field',
        title: 'Not Quite the End',
        body: 'About 8,000 British and German soldiers and sailors surrendered at Yorktown, roughly a third of Britain\'s forces in North America. Cornwallis, said to be sick, sent General Charles O\'Hara to lead them out. But the war did not stop at once. Britain still had about 26,000 troops in North America, the peace treaty took two more years, and the British left New York only in 1783.',
        quiz: {
          question: 'How long did it take to make peace after Yorktown?',
          options: ['One week', 'Twenty years', 'About two years'],
          answerIndex: 2
        },
        sources: [
          { title: 'Encyclopedia of the American Revolution (Encyclopedia.com): Yorktown, Siege of', url: 'https://www.encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/yorktown-siege' },
          { title: 'NPS Colonial NHP: Chronology of the Siege of Yorktown', url: 'https://www.nps.gov/york/learn/historyculture/siegetimeline.htm' },
          { title: 'NPS Colonial NHP: History of the Siege', url: 'https://home.nps.gov/york/learn/historyculture/history-of-the-siege.htm' },
          { title: 'American Battlefield Trust: Revolutionary War Yorktown', url: 'https://battlefields.org/learn/articles/revolutionary-war-yorktown' }
        ]
      }
    ]
  }
};
if (typeof module !== 'undefined') module.exports = FP_CAMPAIGN_HISTORY;
