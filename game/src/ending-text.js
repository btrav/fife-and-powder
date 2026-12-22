// Text for the ending. Claim-by-claim notes: docs/history-notes-ending.md
var FP_ENDING = {
  surrender: {
    formCaption: '19 October 1781. Take the right of the road; the French have the left.',
    captions: [
      'Cornwallis pleads illness. General Charles O\'Hara leads the garrison out in his place.',
      'General Lincoln, beaten at Charleston, directs them. Their colours are cased, as his were.',
      'An army surgeon saw sullen faces, and muskets thrown down hard. Lincoln put a stop to it.'
    ],
    saluteCaption: 'Hold to fire a running salute, as the army did on its great days.',
    endLine: '{standing} of the {raised} you raised stand here.',
    musicNote: 'Drums only, slow: the articles called for drums beating a British or German march, no reliable record names a tune, and the "World Turned Upside Down" story first appeared in print in 1828, so play no fife tune here.'
  },
  years: {
    lines: [
      { date: '14 December 1782', text: 'The British leave Charleston. A month before, men were still dying in a fight nearby.', place: 'Charleston', lat: 32.78, lon: -79.93 },
      { date: '25 November 1783', text: 'British troops march out of New York, and American soldiers march in.', place: 'New York', lat: 40.71, lon: -74.01 },
      { date: '23 December 1783', text: 'Washington hands his commission back to Congress and rides home a private citizen.', place: 'Annapolis', lat: 38.98, lon: -76.49 }
    ],
    closing: 'Peace had been signed in Paris on 3 September 1783, almost two years after Yorktown.'
  },
  home: {
    opening: 'In 1783 most of the army went home on furlough, with leave to take their muskets.',
    closing: 'Many had notes instead of pay, and sold them for far less than they promised.'
  },
  record: {
    title: 'A Record of Faithful Service',
    closing: 'Having faithfully served, the regiment is hereby discharged.',
    nameParts: {
      first: ['Williamsburg', 'James City', 'York County', 'Gloucester', 'New Kent', 'Charles City', 'Elizabeth City', 'Warwick', 'King William', 'Middlesex', 'Surry', 'Tidewater'],
      second: ['Volunteers', 'Volunteer Company', 'Independent Company', 'Minute Company', 'Riflemen', 'Rifle Company', 'Light Infantry', 'Regiment']
    }
  },
  sources: [
    { title: 'Teaching American History: Account of the British Surrender at Yorktown (James Thacher)', url: 'https://teachingamericanhistory.org/document/account-of-the-british-surrender-at-yorktown/' },
    { title: 'Founders Online: Washington\'s diary, October 1781, with editors\' notes', url: 'https://founders.archives.gov/documents/Washington/01-03-02-0007-0006-0013' },
    { title: 'Founders Online: Articles of Capitulation, 19 October 1781', url: 'https://founders.archives.gov/documents/Washington/99-01-02-07199' },
    { title: 'NPS Colonial NHP: History of the Siege', url: 'https://home.nps.gov/york/learn/historyculture/history-of-the-siege.htm' },
    { title: 'American Battlefield Trust: Revolutionary War Yorktown', url: 'https://battlefields.org/learn/articles/revolutionary-war-yorktown' },
    { title: 'Independent Chronicle, 29 June 1780: the Charleston capitulation (CDSS index)', url: 'https://www.cdss.org/elibrary/PacanNew/CITATION/C0046/C0046505.htm' },
    { title: 'South Carolina Encyclopedia: the fall of Charleston, 1780', url: 'https://scencyclopedia.org/sce/?p=3553' },
    { title: 'Mount Vernon, Colonial Music Institute: A March Allegedly Played at Yorktown', url: 'https://edit.mountvernon.org/library/digitalhistory/colonial-music-institute/essays/a-march-allegedly-played-at-yorktown' },
    { title: 'Founders Online: General Orders, 5 May 1778 (Valley Forge)', url: 'https://founders.archives.gov/documents/Washington/03-15-02-0039' },
    { title: 'Founders Online: General Orders, 3 July 1778', url: 'https://founders.archives.gov/documents/Washington/03-16-02-0014' },
    { title: 'NPS: British Evacuation of Charleston', url: 'https://www.nps.gov/articles/000/british-evacuation-of-charleston.htm' },
    { title: 'American Battlefield Trust: Dills Bluff', url: 'https://battlefields.org/learn/revolutionary-war/battles/dills-bluff' },
    { title: 'Encyclopedia.com: Evacuation Day', url: 'https://encyclopedia.com/history/encyclopedias-almanacs-transcripts-and-maps/evacuation-day' },
    { title: 'Maryland State Archives: Washington\'s entry into New York', url: 'https://msa.maryland.gov/msa/mdstatehouse/html/stairwellrm-washington-entry-ny.html' },
    { title: 'Maryland State Archives: The Old Senate Chamber', url: 'https://www.msa.maryland.gov/msa/mdstatehouse/html/old_chamber.html' },
    { title: 'Mount Vernon: Resignation of Military Commission', url: 'https://edit.mountvernon.org/digital-encyclopedia/article/resignation-of-military-commission' },
    { title: 'American Battlefield Trust: First in Peace, George Washington 1783-1789', url: 'https://www.battlefields.org/learn/articles/first-peace-george-washington-during-1783-1789' },
    { title: 'National Archives: Treaty of Paris (1783)', url: 'https://www.archives.gov/milestone-documents/treaty-of-paris' },
    { title: 'Founders Online: General Orders, 2 June 1783', url: 'https://founders.archives.gov/documents/Washington/99-01-02-11357' },
    { title: 'Journal of the American Revolution: Furloughs, Discharges and the End of the Continental Army', url: 'https://allthingsliberty.com/2015/10/furloughs-discharges-and-the-end-of-the-continental-army/' },
    { title: 'American Battlefield Trust: Revolutionary War Veterans', url: 'https://www.battlefields.org/learn/articles/revolutionary-war-veterans' },
    { title: 'Heritage Auctions: a discharge signed by Washington, 7 June 1783', url: 'https://historical.ha.com/itm/political/presidential-relics/george-washington-signed-military-discharge/p/6335-11033.s' },
    { title: 'How Justice Grew: Virginia Counties (Project Gutenberg)', url: 'https://gutenberg.org/cache/epub/39148/pg39148-images.html' },
    { title: 'Hening\'s Statutes, vol. 9: the ordinance of July 1775', url: 'https://usgenwebsites.org/vagenweb/hening/vol09-01.htm' },
    { title: 'Journal of the American Revolution: Williamsburg Becomes an Armed Camp, 1775', url: 'https://allthingsliberty.com/2020/06/williamsburg-becomes-and-armed-camp-1775/' },
    { title: 'Names (journal): on the name Tidewater', url: 'https://ans-names.pitt.edu/ans/article/download/1178/1177/2358' }
  ]
};
if (typeof module !== 'undefined') module.exports = FP_ENDING;
