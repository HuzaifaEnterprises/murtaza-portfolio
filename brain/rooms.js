/* The rooms of the Brain office. Only names, places and colours live here (public code).
   Playbooks, goals, notes and reviews are private: they live in Supabase tables brain_docs and brain_playbooks, readable only after login.
   To add a project: add a line here with side (-1 left, 1 right) and spot (0, 1, 2, 3, 4..., back first).
   Also add the id to the room check on table brain_playbooks and to playbook-prompt.md. See README.md.
   lists = names of FMMM task categories whose open tasks show up inside that room. */
window.BRAIN_ROOMS=[
  {id:'crochet', name:'Crochet by FM',       side:-1,spot:0,color:'#E58BA8',lists:['FM','Crochet','Crochet by FM']},
  {id:'bbb',     name:'Bubble Bath Bar',     side:1,spot:0,color:'#5CC8E8',lists:['BBB','Bubble Bath Bar']},
  {id:'tiktok',  name:'TikTok Shop',         side:1,spot:1,color:'#F2A65A',lists:['Tiktok','TikTok','TikTok Shop']},
  {id:'huzaifa', name:'Huzaifa Enterprises', side:-1,spot:1,color:'#8F9BFF',lists:['Work','Huzaifa','Huzaifa Enterprises']},
  {id:'ceo',     name:'CEO office',          color:'#B9F12F',lists:['Murtaza'],ceo:true},
  {id:'tarot',   name:'Tarot Times',         side:1,spot:2,color:'#B58CF0',lists:['Heidi','Tarot Times','TTWH']},
  {id:'chiro',   name:'Chiropractor',        side:-1,spot:2,color:'#6FD1A0',lists:['Chiropractor','Chiro']},
  {id:'linkedin',name:'Personal LinkedIn',   side:-1,spot:3,color:'#4C9BE8',lists:['LinkedIn']},
  {id:'library', name:'Library',             side:1,spot:3,color:'#E8C95C',lists:['Study','Mindmap','Learning'],lib:true}
];
