// Fife & Powder: Town Crier history lessons (data only).
// Research notes and claim-by-claim sources: docs/history-notes.md
var FP_HISTORY = {
  lessons: [
    // ---- the-wharf ----
    {
      id: 'canal-never-built',
      stageId: 'the-wharf',
      title: 'The Canal That Never Was',
      body: 'Williamsburg sat inland, so ships unloaded at nearby creek landings and wagons hauled goods into town. In 1772 the Assembly approved a canal linking a James River creek to a York River creek, but it was never paid for or built.',
      quiz: {
        question: 'What happened to the 1772 canal plan?',
        options: ['It opened in 1776', 'It was never built', 'It flooded the Capitol'],
        answerIndex: 1
      },
      sources: [
        { title: 'Virginia Places: The First Canal, at Williamsburg', url: 'https://virginiaplaces.org/transportation/canalswilliam.html' },
        { title: 'Virginia DHR: Capitol Landing (Queen Mary\'s Port)', url: 'https://www.dhr.virginia.gov/historic-registers/137-0056/' },
        { title: 'Virginia DHR: College Landing Archaeological Site', url: 'https://www.dhr.virginia.gov/historic-registers/137-0057/' }
      ]
    },
    {
      id: 'armies-at-the-landings',
      stageId: 'the-wharf',
      title: 'Armies Come Ashore',
      body: 'In late September 1781, American and French troops arriving from the north came ashore at landings near Williamsburg, including College Landing. On September 28 the gathered army marched out of Williamsburg to Yorktown, where the British surrendered on October 19.',
      quiz: {
        question: 'Where did the army march on September 28, 1781?',
        options: ['Boston', 'Richmond', 'Yorktown'],
        answerIndex: 2
      },
      sources: [
        { title: 'Journal of the American Revolution: The French Army in Williamsburg, 1781-1782', url: 'https://allthingsliberty.com/2022/12/the-french-army-in-williamsburg-virginia-1781-1782/' },
        { title: 'NPS Colonial NHP: Chronology of the Siege of Yorktown', url: 'https://home.nps.gov/york/learn/historyculture/siegetimeline.htm' },
        { title: 'NPS Colonial NHP: Events Leading to the Siege of Yorktown', url: 'https://www.nps.gov/york/learn/historyculture/eventstoyorktown.htm' }
      ]
    },

    // ---- market-square ----
    {
      id: 'gunpowder-incident',
      stageId: 'market-square',
      title: 'The Gunpowder Incident',
      body: 'Before dawn on April 21, 1775, men from a British ship, sent by Governor Dunmore, took fifteen half-barrels of gunpowder from the colony\'s Magazine. Angry townspeople gathered, and Patrick Henry marched militia toward Williamsburg until he was promised payment for the powder.',
      quiz: {
        question: 'What did Dunmore\'s men take from the Magazine?',
        options: ['Gunpowder', 'Tobacco', 'Tea'],
        answerIndex: 0
      },
      sources: [
        { title: 'Colonial Williamsburg: The Gunpowder Incident', url: 'https://www.colonialwilliamsburg.org/discover/historic-area/historic-places/magazine/the-gunpowder-incident/' },
        { title: 'Encyclopedia Virginia: The Gunpowder Incident', url: 'https://encyclopediavirginia.org/entries/the-gunpowder-incident/' },
        { title: 'Colonial Williamsburg: Powder Magazine', url: 'https://www.colonialwilliamsburg.org/locations/magazine/' }
      ]
    },
    {
      id: 'market-mornings',
      stageId: 'market-square',
      title: 'Market Mornings',
      body: 'Under Williamsburg\'s 1722 charter, Market Square held markets on two days a week, Wednesdays and Saturdays, selling meat, seafood, poultry, livestock and grain. On market mornings, cooks, including enslaved kitchen workers, came here to buy food for the households they served.',
      quiz: {
        question: 'On which days did the 1722 charter set markets?',
        options: ['Wednesdays and Saturdays', 'Sundays only', 'Every day of the year'],
        answerIndex: 0
      },
      sources: [
        { title: 'Colonial Williamsburg: Market Square', url: 'https://www.slaveryandremembrance.org/Almanack/places/hb/hbmarksq.cfm' },
        { title: 'Encyclopedia Virginia: Williamsburg during the Colonial Period', url: 'https://encyclopediavirginia.org/entries/williamsburg-during-the-colonial-period/' }
      ]
    },

    // ---- duke-of-gloucester-st ----
    {
      id: 'clementina-rind',
      stageId: 'duke-of-gloucester-st',
      title: 'Clementina Rind, Printer',
      body: 'After her husband died in 1773, Clementina Rind kept their Virginia Gazette running from her Duke of Gloucester Street shop, and in 1774 the burgesses made her public printer. She also printed Thomas Jefferson\'s pamphlet A Summary View of the Rights of British America.',
      quiz: {
        question: 'What job did the burgesses give Clementina Rind in 1774?',
        options: ['Town crier', 'Public printer', 'Tavern keeper'],
        answerIndex: 1
      },
      sources: [
        { title: 'Encyclopedia Virginia: Clementina Rind (d. 1774)', url: 'https://encyclopediavirginia.org/entries/rind-clementina-d-1774/' },
        { title: 'Colonial Williamsburg: Clementina Rind', url: 'https://www.colonialwilliamsburg.org/learn/deep-dives/clementina-rind/' }
      ]
    },
    {
      id: 'phi-beta-kappa',
      stageId: 'duke-of-gloucester-st',
      title: 'A Secret Student Club',
      body: 'On December 5, 1776, five College of William & Mary students met in the Raleigh Tavern on Duke of Gloucester Street and founded Phi Beta Kappa. It was the first college society with a Greek-letter name, and it had a secret handshake.',
      quiz: {
        question: 'What did five students found at the Raleigh Tavern in 1776?',
        options: ['Phi Beta Kappa', 'The Virginia Gazette', 'The Continental Navy'],
        answerIndex: 0
      },
      sources: [
        { title: 'Colonial Williamsburg Journal: Phi Beta Kappa', url: 'https://research.colonialwilliamsburg.org/Foundation/journal/winter12/phi_beta_kappa.cfm' },
        { title: 'Phi Beta Kappa Society: History', url: 'https://www.pbk.org/About/History' },
        { title: 'Colonial Williamsburg: Raleigh Tavern', url: 'https://www.slaveryandremembrance.org/almanack/places/hb/hbral.cfm' }
      ]
    },

    // ---- courthouse-green ----
    {
      id: 'declaration-read-aloud',
      stageId: 'courthouse-green',
      title: 'Hear Ye, Independence!',
      body: 'On July 25, 1776, lawyer Benjamin Waller read the new Declaration of Independence aloud from the Courthouse steps. It was also proclaimed at the Capitol and the Palace, while cannons and muskets fired in celebration.',
      quiz: {
        question: 'Who read the Declaration from the Courthouse steps?',
        options: ['Benjamin Waller', 'Lord Dunmore', 'Clementina Rind'],
        answerIndex: 0
      },
      sources: [
        { title: 'Colonial Williamsburg: The Courthouse', url: 'https://www.slaveryandremembrance.org/almanack/places/hb/hbcourt.cfm' },
        { title: 'Colonial Williamsburg: The Declaration of Independence in Williamsburg', url: 'https://www.slaveryandremembrance.org/Almanack/life/politics/declarat.cfm' },
        { title: 'Colonial Williamsburg: Publishing the Declaration in the Virginia Gazette', url: 'https://research.colonialwilliamsburg.org/pf/publishing/virginiaGazette.cfm' }
      ]
    },
    {
      id: 'courthouse-justice',
      stageId: 'courthouse-green',
      title: 'Court Day Justice',
      body: 'Williamsburg\'s Courthouse, built in the early 1770s, heard everyday cases like unpaid debts and a stolen pig. The whipping post and the stocks, used for public punishments, stood just steps outside.',
      quiz: {
        question: 'What stood just outside the Courthouse?',
        options: ['A tobacco warehouse', 'The whipping post and stocks', 'A cannon battery'],
        answerIndex: 1
      },
      sources: [
        { title: 'Colonial Williamsburg: The Courthouse', url: 'https://www.slaveryandremembrance.org/almanack/places/hb/hbcourt.cfm' },
        { title: 'SAH Archipedia: Courthouse, Williamsburg', url: 'https://sah-archipedia.org/buildings/VA-01-HR9' }
      ]
    },

    // ---- the-capitol ----
    {
      id: 'stamp-act-resolves',
      stageId: 'the-capitol',
      title: 'Henry Takes On Stamps',
      body: 'In May 1765, Patrick Henry, a newly elected burgess, proposed resolutions in the House of Burgesses against the Stamp Act, a new British tax. Williamsburg\'s newspaper would not print them, but papers in other colonies did, making Virginia sound bolder than it was.',
      quiz: {
        question: 'Where were Henry\'s resolutions printed?',
        options: ['On the Capitol doors', 'Nowhere; they stayed secret', 'In newspapers in other colonies'],
        answerIndex: 2
      },
      sources: [
        { title: 'Encyclopedia Virginia: The Stamp Act in Virginia', url: 'https://encyclopediavirginia.org/entries/the-stamp-act-in-virginia/' },
        { title: 'Encyclopedia Virginia: Virginia Resolves on the Stamp Act (1765)', url: 'https://encyclopediavirginia.org/primary-documents/virginia-resolves-on-the-stamp-act-1765/' },
        { title: 'Colonial Williamsburg: Capitol', url: 'https://www.colonialwilliamsburg.org/locations/capitol/' }
      ]
    },
    {
      id: 'independence-resolution',
      stageId: 'the-capitol',
      title: 'Virginia Votes for Independence',
      body: 'On May 15, 1776, Virginia leaders meeting in the Capitol voted unanimously to tell their delegates in Congress to propose independence from Britain. The next day, troops fired cannons and muskets to celebrate, and a Continental flag was raised over the Capitol.',
      quiz: {
        question: 'What did Virginia\'s leaders vote for on May 15, 1776?',
        options: ['Asking Congress to propose independence', 'Moving the capital to Boston', 'Crowning a Virginia king'],
        answerIndex: 0
      },
      sources: [
        { title: 'Colonial Williamsburg: Virginia\'s Independence Resolution, May 15, 1776', url: 'https://www.colonialwilliamsburg.org/discover/sources/revolutionary-documents/virginias-independence-resolution-may-15-1776/' },
        { title: 'Library of Virginia, The UncommonWealth: the May 1776 independence vote', url: 'https://uncommonwealth.lva.virginia.gov/?p=49264' }
      ]
    },

    // ---- governors-palace ----
    {
      id: 'dunmore-flees',
      stageId: 'governors-palace',
      title: 'The Governor Slips Away',
      body: 'In the early hours of June 8, 1775, Governor Dunmore left the Palace with his family and fled to a British warship. That November he promised freedom to enslaved people of rebel owners if they would fight for the king.',
      quiz: {
        question: 'What did Dunmore promise in November 1775?',
        options: ['Lower taxes on tea', 'Freedom to enslaved people who fought for the king', 'Land for every militiaman'],
        answerIndex: 1
      },
      sources: [
        { title: 'Colonial Williamsburg: Dunmore\'s Flight', url: 'https://colonialwilliamsburg.org/learn/deep-dives/dunmores-flight' },
        { title: 'Encyclopedia Virginia: Lord Dunmore\'s Proclamation', url: 'https://encyclopediavirginia.org/entries/lord-dunmores-proclamation/' }
      ]
    },
    {
      id: 'palace-hospital-fire',
      stageId: 'governors-palace',
      title: 'Hospital, Then Fire',
      body: 'After the capital moved to Richmond, the empty Palace became a hospital for sick and wounded American soldiers. In December 1781 its main building burned down, and more than 150 soldiers lie in unmarked graves on the grounds.',
      quiz: {
        question: 'What was the Palace used for in 1781?',
        options: ['A school', 'A gunpowder store', 'A hospital'],
        answerIndex: 2
      },
      sources: [
        { title: 'Colonial Williamsburg: Governor\'s Palace', url: 'https://colonialwilliamsburg.org/locations/governors-palace' },
        { title: 'Colonial Williamsburg Journal: Christmas 1781 (Palace fire)', url: 'https://research.colonialwilliamsburg.org/Foundation/journal/Autumn08/christmas.cfm' },
        { title: 'Founders Online: Rochambeau to Washington, 24 December 1781', url: 'https://founders.archives.gov/documents/Washington/99-01-02-07583' }
      ]
    }
  ]
};
if (typeof module !== 'undefined') module.exports = FP_HISTORY;
