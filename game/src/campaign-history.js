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
  }
};
if (typeof module !== 'undefined') module.exports = FP_CAMPAIGN_HISTORY;
