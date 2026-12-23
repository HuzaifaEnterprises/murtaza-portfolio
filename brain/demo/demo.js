/* The visitor demo at /office. It runs the same page as /brain, but with no database behind it:
   this file stands in for the Supabase script, answers every question from the invented data below,
   and keeps changes in memory only, so a reload puts everything back.
   The owner approved showing the client names below. Everything else must stay invented: no real tasks, results,
   prices, links, contact details or quotes. */
(function(){
var USER='demo',PASS='126'; /* public on purpose: it opens sample data only */
var KEY='office-demo';
window.BRAIN_DEMO={
  home:'/case-studies/virtual-office',
  sample:'Demo with sample data. The staff, tasks and playbooks are made up, not real client work.',
  intro:'Every project has its own room. The names are real, everything inside the rooms is made up.',
  hello:'Welcome to Murtaza AI Automation. Take the tour, or click any room to walk in.',
  login:{label:'Virtual office',title:'Murtaza AI Automation',text:'A 3D office where every project has its own room. Visitors: username <b>demo</b>, password <b>126</b>.',
    note:'<p class="lnote">Sample data only. Nothing you change here is saved.</p>'}
};
window.BRAIN_ROOMS=[
  {id:'chiro',   name:'Eric Smith',          side:-1,spot:0,color:'#6FD1A0',lists:['Clinics'],about:'Automations for chiropractic clinics: reminders, follow-ups and intake.'},
  {id:'bbb',     name:'Bubble Bath Bars',    side:1,spot:0,color:'#5CC8E8',lists:['Product'],about:'Stock, orders and event stalls for handmade bath products.'},
  {id:'tiktok',  name:'TikTok Shop',         side:1,spot:1,color:'#F2A65A',lists:['TikTok'],about:'Creators, samples and livestreams for online shops.'},
  {id:'huzaifa', name:'Huzaifa Enterprises', side:-1,spot:1,color:'#8F9BFF',lists:['Import'],about:'Operations for an importer: suppliers, shipping papers and invoices.'},
  {id:'ceo',     name:'CEO Office',          color:'#B9F12F',lists:['Management'],ceo:true,about:'The start of the day: what is due, the goals for 2027, and the last review.'},
  {id:'tarot',   name:'Tarot Times with Heidi',side:1,spot:2,color:'#B58CF0',lists:['Courses'],about:'Video editing, workbooks and publishing for online courses.'},
  {id:'trent',   name:'Trent Rhodes',        side:-1,spot:2,color:'#7FA7B8',lists:['Research'],about:'Research on the systems that apps run on.'},
  {id:'linkedin',name:'LinkedIn Automation', side:-1,spot:3,color:'#4C9BE8',lists:['LinkedIn'],about:'Post ideas, drafts and a steady posting rhythm.'},
  {id:'library', name:'Learning Hub',        side:1,spot:3,color:'#E8C95C',lists:['Learning'],lib:true,about:'Courses, notes and new skills.'},
  {id:'tarletta',name:'Tarletta Williams',   side:-1,spot:4,color:'#E8604F',lists:['Marketing'],about:'Marketing support: campaigns, follow-ups and reports.'},
  {id:'lounge',  name:'Personal Room',       side:1,spot:4,color:'#4FC9B0',lists:['Personal'],about:'A place to switch off and relax.'},
  {id:'gta',     name:'GTA VI',              side:1,spot:5,color:'#D86FB0',lists:['Gaming'],about:'The gaming room.'}
];

/* ---------- invented data; dates are counted from today so it never looks old ---------- */
function at(n){return new Date(Date.now()+n*864e5)}
function day(n){var d=at(n);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
var n=0;
function task(list,title,due,o){return Object.assign({id:'t'+(++n),title:title,list_name:list,due_date:due==null?null:day(due),status:'todo',priority:2,progress:0,tracked_seconds:0,timer_started_at:null,completed_at:null},o)}
function done(list,title,ago){return task(list,title,-ago,{status:'done',completed_at:at(-ago).toISOString()})}
function doc(room,kind,title,o){return Object.assign({id:'d'+(++n),room:room,kind:kind,title:title,body:'',status:'open',due_date:null,created_at:at(-12).toISOString()},o)}
function book(room,title,body){return {id:'p'+(++n),room:room,version:1,title:title,body:body,is_current:true,source:'demo',created_at:at(-4).toISOString()}}
var DB={
  couple_profiles:[{user_id:'demo',display_name:'Visitor'}],
  todo_tasks:[
    task('Management','Plan next week',0),task('Management','Read the monthly numbers',2),
    task('Product','Count stock before the weekend stall',-1),task('Product','Choose two new scents',4),
    task('TikTok','Send samples to five creators',0,{status:'doing'}),task('TikTok','Check last week\'s livestream sales',1),
    task('Import','Chase the overdue invoice',-2),task('Import','Check the shipping papers',1),task('Import','Compare two supplier quotes',5),
    task('Courses','Edit lesson four',0),task('Courses','Write the workbook for lesson three',3),
    task('Clinics','Test the reminder message',1),task('Clinics','Add a follow-up for missed visits',6),
    task('LinkedIn','Draft a post about one small fix',0),task('LinkedIn','Reply to comments',1),
    task('Learning','Finish chapter two',2),task('Learning','Try one new automation tool',null),
    task('Marketing','Prepare the monthly report',3),task('Marketing','Write two follow-up emails',1),
    task('Personal','Take a real break',0),task('Personal','Choose a film for Friday',2),
    task('Research','Compare two hosting options',0),task('Research','Draw a map of the system',4),
    task('Gaming','Pick a time to play',2),task('Gaming','Charge the controllers',null),
    done('Management','Write the weekly review',1),done('Import','Send four invoices',1),done('Courses','Publish lesson two',2),
    done('TikTok','Reply to creators',3),done('Clinics','Fix the booking form',4),done('LinkedIn','Publish a case study',5),done('Product','Order new labels',6)],
  brain_docs:[
    doc('ceo','goal','Finish every project on its promised date'),doc('ceo','goal','Review the business every 10 days',{status:'done'}),
    doc('linkedin','goal','Post once a week all year'),doc('library','goal','Read 12 books'),doc('bbb','goal','Open an online store'),
    doc('ceo','priority','Clear everything that is late',{due_date:day(2)}),doc('huzaifa','priority','Get overdue invoices paid'),doc('tarot','priority','Publish one lesson a week'),
    doc('tarletta','priority','Report results every month'),doc('chiro','priority','Fewer missed appointments'),doc('tiktok','priority','Work with ten steady creators'),
    doc('trent','priority','Keep the plan simple'),doc('lounge','note','Idea list',{body:'- A short walk after lunch\n- Music, no screens'}),doc('library','note','How I take notes',{body:'One page per idea, in my own words.'}),
    doc('ceo','review','Sample review',{created_at:at(-3).toISOString(),body:'**Went well**\n- Seven tasks finished\n\n**To improve**\n- Start with what is late\n\n**Next 7 to 10 days**\n- Clear the overdue list'})],
  brain_playbooks:[
    book('huzaifa','Sample import playbook','# Sample import playbook\n_Invented for this demo. It is not a real client process._\n## Overview\n- Goods are ordered from suppliers, cleared, delivered and invoiced\n## How things work\n1. Compare quotes\n2. Confirm the order\n3. Check the shipping papers\n4. Send the invoice the same day\n5. Follow up when a payment is late\n\n| When | Do this |\n|---|---|\n| 1 day late | Friendly reminder |\n| 7 days late | Phone call |\n## Open tasks\n- [x] Send four invoices\n- [ ] Chase the overdue invoice'),
    book('tarot','Sample course playbook','# Sample course playbook\n_Invented for this demo. It is not a real client process._\n## How things work\n1. Edit the recording\n2. Make the transcript\n3. Write the workbook\n4. Publish the lesson\n## Lessons\n- Improve a recording before deciding to record it again'),
    book('linkedin','Sample LinkedIn playbook','# Sample LinkedIn playbook\n_Invented for this demo. It is not a real client process._\n## How things work\n1. Collect ideas during the week\n2. Turn the best one into a draft\n3. A person reads it before it goes out')]
};

/* ---------- a tiny stand-in for the Supabase client, with only what the page uses ---------- */
function copy(x){return JSON.parse(JSON.stringify(x))}
function from(name){
  var tests=[],sorts=[],op=null,val=null,q={
    select:function(){return q},
    order:function(k,o){sorts.push([k,o&&o.ascending===false?-1:1]);return q},
    eq:function(k,v){tests.push(function(r){return r[k]===v});return q},
    neq:function(k,v){tests.push(function(r){return r[k]!==v});return q},
    gte:function(k,v){tests.push(function(r){return r[k]!=null&&r[k]>=v});return q},
    update:function(v){op='update';val=v;return q},insert:function(v){op='insert';val=v;return q},delete:function(){op='delete';return q},
    then:function(ok,no){
      var all=DB[name]||(DB[name]=[]),hit=all.filter(function(r){return tests.every(function(t){return t(r)})});
      if(op==='update')hit.forEach(function(r){Object.assign(r,val)});
      if(op==='insert')all.push(Object.assign({id:'n'+(++n),status:'open',body:'',created_at:new Date().toISOString()},val));
      if(op==='delete')DB[name]=all.filter(function(r){return hit.indexOf(r)<0});
      sorts.forEach(function(s){hit.sort(function(a,b){return (a[s[0]]>b[s[0]]?1:a[s[0]]<b[s[0]]?-1:0)*s[1]})});
      return Promise.resolve({data:op?null:copy(hit),error:null}).then(ok,no)}};
  return q}
function rpc(name,p){
  if(name!=='brain_save_playbook')return Promise.resolve({data:null,error:{message:'not in the demo'}});
  var old=DB.brain_playbooks.filter(function(b){return b.room===p.p_room});old.forEach(function(b){b.is_current=false});
  DB.brain_playbooks.push(Object.assign(book(p.p_room,p.p_title||'Playbook',p.p_body),{version:old.length+1,created_at:new Date().toISOString()}));
  return Promise.resolve({data:null,error:null})}
function inside(){try{return sessionStorage.getItem(KEY)==='1'}catch(e){return open}}
var open=false;
var auth={
  getSession:function(){return Promise.resolve({data:{session:open||inside()?{user:{id:'demo'}}:null}})},
  signInWithPassword:function(c){
    if(c.email.split('@')[0]!==USER||c.password!==PASS)return Promise.resolve({error:{message:'wrong login'}});
    open=true;try{sessionStorage.setItem(KEY,'1')}catch(e){}return Promise.resolve({error:null})},
  signOut:function(){open=false;try{sessionStorage.removeItem(KEY)}catch(e){}return Promise.resolve({error:null})}};
window.supabase={createClient:function(){return {from:from,rpc:rpc,auth:auth}}};
})();
