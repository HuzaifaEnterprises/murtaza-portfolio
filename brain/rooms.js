/* The rooms of the Brain office. Only names, places and colours live here (public code).
   Playbooks, goals, notes and reviews are private: they live in Supabase tables brain_docs and brain_playbooks, readable only after login.
   To add a project: add a line here with side (-1 left, 1 right) and spot (0, 1, 2, 3, 4..., back first).
   Also add the id to the room check on table brain_playbooks and to playbook-prompt.md. See README.md.
   The public visit at /office has its own room list, with public work only, in demo/work.js.
   lists = names of FMMM task categories whose open tasks show up inside that room.
   files = this room has files that open full screen when you walk in (files.js). */
window.BRAIN_ROOMS=[
  {id:'crochet', name:'Crochet by FM',       side:-1,spot:0,color:'#E58BA8',lists:['FM','Crochet','Crochet by FM']},
  {id:'bbb',     name:'Bubble Bath Bars',    side:1,spot:0,color:'#5CC8E8',lists:['BBB','Bubble Bath Bar','Bubble Bath Bars']},
  {id:'tiktok',  name:'TikTok Shop',         side:1,spot:1,color:'#F2A65A',lists:['Tiktok','TikTok','TikTok Shop']},
  {id:'huzaifa', name:'Huzaifa Enterprises', side:-1,spot:1,color:'#8F9BFF',lists:['Work','Huzaifa','Huzaifa Enterprises']},
  {id:'ceo',     name:'CEO Office',          color:'#B9F12F',lists:['Murtaza'],ceo:true},
  {id:'tarot',   name:'Tarot Times with Heidi',side:1,spot:2,color:'#B58CF0',lists:['Heidi','Tarot Times','TTWH']},
  {id:'chiro',   name:'Eric Smith',          side:-1,spot:2,color:'#6FD1A0',lists:['Chiropractor','Chiro','Eric Smith']},
  {id:'linkedin',name:'LinkedIn Automation', side:-1,spot:3,color:'#4C9BE8',lists:['LinkedIn']},
  {id:'library', name:'Learning Hub',        side:1,spot:3,color:'#E8C95C',lists:['Study','Mindmap','Learning','Learning Hub'],lib:true},
  {id:'tarletta',name:'Tarletta Williams',   side:-1,spot:4,color:'#E8604F',lists:['Tarletta','Tarletta Williams','Marketing Mechanic']},
  {id:'lounge',  name:'Personal Room',       side:1,spot:4,color:'#4FC9B0',lists:['Fun','Fun Lounge','Break','Personal','Personal Room']},
  {id:'trent',   name:'Trent Rhodes',        side:-1,spot:5,color:'#7FA7B8',lists:['Trent','Trentt','Trent Rhodes','Trentt Rhodes']},
  {id:'gta',     name:'GTA VI',              side:1,spot:5,color:'#D86FB0',lists:['GTA','GTA VI','GTA 6','Gaming']},
  {id:'content', name:'Content Creation Murtaza',side:-1,spot:6,color:'#E3A857',lists:['Content','Content Creation','Content Creation Murtaza','Reels']},
  {id:'gwadar',  name:'Gwadar Plan',         side:1,spot:6,color:'#3FA7A0',lists:['Gwadar','Gwadar Plan'],files:true},
  {id:'aey',     name:'Alifya Early Years',  side:-1,spot:7,color:'#F0876A',lists:['AEY','Alifya','Alifya Early Years']}
];
