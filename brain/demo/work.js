/* What visitors see inside each room of the public office at /office.
   Every project fact here is already public on the main site (home page, case studies, about page). Keep it that way:
   no new claims, results or quotes, no proposal or terms pages, and nothing from the private office.
   A room with no public work says so.
   Room: name, side, spot, colour as in ../rooms.js; about = the line on the card; shows = projects shown on the computer.
   The CEO page also has lead, build and work: the introduction in the owner's words, and the projects it points to.
   Project: wall = picture on the board, stats[0] = the big number on the board, pics = [file, caption], links = [text, address]. */
(function(){
var A='/assets/',V='?v=541a03a5';
function p(f,t){return [A+f+'.webp'+V,t]}
window.OFFICE={
  company:'Murtaza AI Automation',
  /* what Murtaza says when a visitor walks into the CEO Office, in the owner's words */
  greet:'Hi {name}, I\'m Murtaza. Welcome! I put AI to work inside companies like yours.',
  does:['Murtaza puts AI to work inside your company.','He finds where hours and money leak, and builds the system that stops it.'],
  book:'/free-process-review#book',
  contact:[['Book a free 20-minute call','/free-process-review#book','You show one process. You keep a one-page map of where time and money leak.'],
    ['Message on WhatsApp','https://wa.me/923181253085',''],['Email or other ways','/contact','Replies within 24 hours.']],
  tour:['ceo','huzaifa','tarot','chiro','tiktok','bbb'],
  /* the receptionist's question: what brings you in? */
  needs:[['I import or distribute goods','huzaifa'],['I run a clinic or a practice','chiro'],['I teach or sell courses','tarot'],['I sell products online','tiktok'],['I run an agency','library'],['I want to meet Murtaza','ceo']]
};
window.BRAIN_ROOMS=[
  {id:'chiro',name:'Eric Smith',side:-1,spot:0,color:'#6FD1A0',about:'Automations for US chiropractic clinics, built working under Eric Smith.',shows:[{
    title:'GoHighLevel automations for chiropractors',kind:'Clinic automation',wall:p('ghl-dr-branches'),
    stats:[['15+','workflows built'],['5','US chiropractic clinics'],['1 hour to 5 minutes','to set up a new client']],
    problem:'People who had visited once were never contacted again. Missed appointments got no follow-up. Each new client had to be set up by hand, which took about an hour.',
    built:['Messages to past patients who had gone quiet','Follow-ups for new leads until they book','Booking, reminders and no-show follow-ups','Review requests after a visit','Automated intake and setup for each new client'],
    result:'Setting up a new client now takes about 5 minutes, and a weekly report goes out without anyone preparing it.',
    quote:['He is timely, thoughtful and a good person to work with. If I had a project to work on right now for him I would definitely ask for his help.','Eric Smith, chiropractor, US'],
    pics:[p('ghl-dr-start','The start of a past-patient workflow. It shows the real step names and no patient data.'),p('ghl-dr-branches','What happens next depends on the reply.')],
    links:[['Read the case study','/case-studies/gohighlevel-chiropractors']]}]},
  {id:'bbb',name:'Bubble Bath Bars',side:1,spot:0,color:'#5CC8E8',about:'The handmade bath products business Murtaza co-founded in Karachi and still runs.',shows:[{
    title:'Bubble Bath Bars',kind:'His own business',wall:p('bbb-stall-1'),
    stats:[['500+','orders in a month'],['20+','products'],['20%','lift in online engagement and sales']],
    problem:'Before fixing operations for other people, he had to fix his own.',
    built:['Branding, marketing and pricing','Inventory and bookkeeping','The website, with a game for event visitors','Event stalls'],
    result:'Targeted digital marketing lifted online engagement and sales by 20%. He knows what a wrong price or a missed stock count costs, because he has paid for both.',
    pics:[p('bbb-stall-1','The stall at the Baqai Food and Wellness Gala.'),p('bbb-site-home-1350','The website he built.'),p('bbb-site-game-1350','Soap Stack, the game for event visitors.')],
    links:[['Visit the website','https://bubblebathbar.vercel.app'],['Read the case study','/case-studies/bubble-bath-bars']]}]},
  {id:'tiktok',name:'TikTok Shop',side:1,spot:1,color:'#F2A65A',about:'TikTok Shop growth for two Malaysian brands and his own US stores.',shows:[{
    title:'TikTok Shop growth',kind:'E-commerce growth',wall:p('thumb-tiktok'),
    stats:[['10x','revenue in 6 months (RM 50K to RM 500K)'],['20,000+','creators in the affiliate network'],['20 to 30%','sales lift from livestream contracts']],
    problemTitle:'The job',problem:'Grow TikTok Shop sales for two Malaysian brands: Masaki, which sells kitchenware, and Alzo Home, which sells bedsheets.',
    built:['A creator network: free samples, commission on every sale, and awards for milestones','Campaigns and customer loyalty programs','Weekly, commission-based livestream contracts for Alzo Home','His own US stores, grown from zero'],
    result:'Masaki went from RM 50K to RM 500K in 6 months. Alzo Home sales went up 20 to 30%.',
    pics:[p('tiktok-alzo-overview','Alzo Home over 7 days. Amounts are hidden.'),p('tiktok-own-store','One of his own US stores over 91 days.')],
    links:[['Read the case study','/case-studies/tiktok-shop-growth']]}]},
  {id:'huzaifa',name:'Huzaifa Enterprises',side:-1,spot:1,color:'#8F9BFF',about:'A timber importer in Karachi. One app replaced handwritten invoices and a diary.',shows:[{
    title:'Import Desk Pro',kind:'App for a timber importer',wall:p('app-dashboard-720'),
    stats:[['$10K+','in long-unpaid balances found'],['20+','hours a week saved'],['4 days','from the first line of code to daily use']],
    problem:'Every invoice was written by hand, and who had paid lived in a diary. Three people kept the records for more than 100 customers, and nobody could see what the business was owed.',
    built:['Invoices and receipts','A ledger for every customer: what they owe, what is due, when they last paid','Payments to sawmills and shipping documents','Reports on monthly profitability, the cash conversion cycle and days to get paid'],
    result:'With every ledger in one place, the company found over $10K in long-unpaid balances. The team saves 20+ hours a week.',
    pics:[p('app-dashboard-1349','The app. Customer names and amounts are changed for privacy.'),p('app-reports-1349','Reports: the average days to get paid, and who pays late.'),p('app-ledger-788','A ledger for every customer.')],
    links:[['Try the live demo','https://importdeskpro.vercel.app'],['Read the case study','/case-studies/import-desk-pro']]}]},
  {id:'ceo',name:'CEO Office',color:'#B9F12F',ceo:true,about:'Murtaza is the CEO. His goal is to bring AI into companies and give people their time back.',shows:[{
    title:'Meet Murtaza, the CEO',kind:'Murtaza AI Automation',sign:true,wallText:['How it works','Free process review: 20 minutes on Google Meet','We build it: a skill, a connector, a workflow or an app','Your team starts using it the same week'],
    stats:[['20+','hours a week saved for a timber importer'],['15+','automation workflows built'],['10x','TikTok Shop revenue in 6 months']],
    lead:['I\'m Murtaza, CEO of Murtaza AI Automation. My goal is to bring AI into companies by building the skills, connectors and plugins they need.','Think of it as unlimited AI employees working for your company, so you get your time back.'],
    build:[['Skills','teach AI to do a job the way your company does it.'],['Connectors','link AI to the tools and data you already use.'],['Plugins','pack skills and connectors together, so your whole team can use them.'],['AI employees','take over the repeat work, and ask a person when they need one.']],
    /* selected work: room, and one line from that room */
    work:[['huzaifa','One app for a timber importer. It saves 20+ hours a week.'],['tarot','A program of 27 courses: AI video editing, workbooks, course pages and an app.'],['chiro','15+ workflows for 5 US chiropractic clinics.'],['tiktok','TikTok Shop growth for two Malaysian brands. One grew 10x in 6 months.'],['library','Client onboarding for agencies, and Hollerback, a free tool for Claude.'],['bbb','My own bath products brand, with 500+ orders in a month.']],
    video:['/assets/video/murtaza-intro-16x9.mp4','/assets/video/murtaza-intro-16x9-poster.webp','Murtaza introduces himself in under 80 seconds.'],
    quote:['Murtaza is who made my app for me. He also is the one doing all my long form program development, taking my videos + notes and turning them into proper videos (with subtitles, and little touches), workbooks, and wix course profiles.','Heidi, Tarot Times With Heidi, Vancouver'],
    ask:'Want AI working in your company?',
    links:[['See the full portfolio','/'],['About Murtaza','/about']]}]},
  {id:'tarot',name:'Tarot Times with Heidi',side:1,spot:2,color:'#B58CF0',about:'Online course production for a program of 27 courses, from raw footage to finished lessons.',shows:[{
    title:'A 27-course program',kind:'Course production',wall:p('ttwh-app-2'),
    stats:[['27','courses in the program'],['7K+ CAD','project, in progress'],['13','steps in the video system']],
    problem:'Heidi had recorded a course and was not happy with it. The plan was to record the whole course again.',
    built:['AI video editing with consistent branding, instead of re-recording','Transcripts, workbooks and YouTube uploads','Wix course pages','A private client portal, and an app for courses and bookings'],
    result:'Heidi kept the original recordings and skipped re-recording a full course. The project is still in progress, so there are no final numbers yet.',
    quote:['Murtaza is who made my app for me.','Heidi, Tarot Times With Heidi, Vancouver'],
    pics:[p('ttwh-app-1','Heidi\'s announcement of the app.'),p('ttwh-app-2','Courses and bookings, one tap away.')],
    links:[['Open the app','https://tarottimeswithheidi.vercel.app'],['Read the case study','/case-studies/tarot-times-with-heidi']]},{
    title:'The Course Goblin',kind:'Course video automation',
    stats:[['817','videos rendered, of 823 in the system (17 Dec 2026)'],['13','steps, start to finish']],
    video:['/course-video-system/course-goblin.mp4','/course-video-system/poster.webp','The Course Goblin at work.'],
    problem:'A recorded course takes a long, repetitive path from raw footage to a finished lesson on the website.',
    built:['Transcript and a Claude edit plan','Render, Drive and YouTube','A finished Wix lesson'],
    result:'It only asks for a person when it needs one.',
    links:[['See how it works','/course-video-system']]}]},
  {id:'trent',name:'Trent Rhodes',side:-1,spot:2,color:'#7FA7B8',about:'Research on the infrastructure for apps Trent is building.',shows:[{
    title:'Infrastructure research',kind:'Research only, no build',wall:p('call-trent-meet'),
    stats:[['Research','for apps about to launch']],
    problem:'Which infrastructure suits the apps Trent is building and about to launch?',problemTitle:'The question',
    builtTitle:'What Murtaza researched',built:['AWS: CloudFront, App Runner, S3 and Bedrock','Cloudflare performance and security','TiDB, BullMQ and FAL'],
    pics:[p('call-trent-meet','A research call with Trent Rhodes.')],
    links:[['See all case studies','/case-studies']]}]},
  {id:'linkedin',name:'LinkedIn Automation',side:-1,spot:3,color:'#4C9BE8',about:'Murtaza\'s own LinkedIn work. There is no public case study here yet.',shows:[{
    title:'LinkedIn Automation',kind:'His own project',plain:true,
    stats:[['Soon','no public case study yet']],
    problem:'This room is for Murtaza\'s own LinkedIn work. When there is a result worth showing, it will be here.',problemTitle:'In this room',
    links:[['See Murtaza on LinkedIn','https://www.linkedin.com/in/murtaza-mustafa2911']]}]},
  {id:'library',name:'Learning Hub',side:1,spot:3,color:'#E8C95C',lib:true,about:'Tools and systems to try or borrow: Hollerback, and client onboarding for agencies.',shows:[{
    title:'Hollerback',kind:'A free tool he built',wall:p('thumb-hollerback'),
    stats:[['Free','no card, no account'],['Windows','and Mac (beta)']],
    problem:'Giving Claude a big task means babysitting the screen until it is done.',
    built:['Pauses your video and calls you back when Claude is done or needs you','Lets you walk away in the meantime'],
    pics:[p('thumb-hollerback','Hollerback.')],
    links:[['Get Hollerback free','/hollerback']]},{
    title:'Client onboarding for agencies',kind:'Built for Gnrich Studios',
    stats:[['1 form','starts the whole process'],['5 steps','from form to dashboard']],
    problem:'Contracts go back and forth, someone sends the checklist by hand, and the sheet that tracks it all gets forgotten.',
    built:['The new client fills in one form','The team gets an alert in Discord to approve the contract','The contract fills itself in and goes out for e-signature','A welcome email with three next steps','A dashboard that updates itself'],
    result:'Every new client goes through the same steps, and nothing waits on someone remembering.',
    pics:[p('onboarding-form','The onboarding form.'),p('onboarding-sheet','The dashboard. Client names are hidden.')],
    links:[['Watch the 3-minute walkthrough','https://www.loom.com/share/bba57e99701e4fc896fb9cb9f97edd1b'],['Read the case study','/case-studies/automated-client-onboarding']]}]},
  {id:'tarletta',name:'Tarletta Williams',side:-1,spot:4,color:'#E8604F',about:'Marketing support for Marketing Mechanix.',shows:[{
    title:'Marketing support',kind:'Marketing Mechanix',plain:true,
    stats:[['Marketing','support']],
    problem:'Murtaza has worked with Tarletta at Marketing Mechanix on marketing support. There is no public case study for this one.',problemTitle:'In this room',
    links:[['See all case studies','/case-studies']]}]},
  {id:'lounge',name:'Personal Room',side:1,spot:4,color:'#4FC9B0',about:'A place to relax, and the story of how this started.',shows:[{
    title:'It started because he was lazy',kind:'His story',plain:true,
    stats:[['Lazy','The lazy part never left']],
    problem:'Murtaza was studying for a business degree when AI tools took off, and was too lazy to do assignments the slow way. Assignments turned into automations, automations turned into full apps, and the apps turned into paying clients.',problemTitle:'The story',
    result:'He still looks at every task and asks why a person is doing it by hand.',resultTitle:'The lazy part never left',
    links:[['Read the full story','/about']]}]},
  {id:'gta',name:'GTA VI',side:1,spot:5,color:'#D86FB0',about:'The gaming room. No client work in here, just fun.',shows:[{
    title:'The gaming room',kind:'Just for fun',plain:true,
    stats:[['Play','no work in here']],
    problem:'Every good office has a room with a console. This one has no project in it.',problemTitle:'In this room',links:[]}]}
];
})();
