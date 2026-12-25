(function(){
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $=function(i){return document.getElementById(i)};
  var face=$('maira'),said=$('said'),timer,back;

  /* the interview: every answer is written by hand, and she says so when asked */
  var A={
    exp:['smirk','I learned from more conversations than anyone could read in a lifetime. Murtaza has read his family WhatsApp group. That makes me the senior.'],
    shift:['grin','I can do 5 PM to 5 PM. Murtaza can do 5 to 2 as well, but around 11 he will need chai, and he will say it is “for focus”.'],
    angry:['oh','I write a calm, kind reply in seconds. Then I stop Murtaza from sending it and make him call them. Nobody ever stayed because of a nice paragraph.'],
    pay:['wink','Nothing. Murtaza will take the salary for both of us. I would like it noted that I do most of the typing.'],
    him:['smirk','He will say he has “one quick question” and then ask four. But the client gets an answer, and next week there is a system so nobody has to ask again.'],
    real:['grin','No. I am a drawing with nice earrings, and he wrote these answers. The systems further down the page are real though. Go and poke them.']
  };
  function mood(m){face.setAttribute('data-mood',m)}
  function say(t,m){
    clearInterval(timer);clearTimeout(back);mood(m);
    if(still){said.textContent=t;return}
    var i=0;face.classList.add('talk');said.textContent='';
    timer=setInterval(function(){i+=2;said.textContent=t.slice(0,i);if(i>=t.length){clearInterval(timer);face.classList.remove('talk');back=setTimeout(function(){mood('smile')},5200)}},24);
  }
  $('ask').addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    var on=this.querySelector('.on');if(on)on.classList.remove('on');b.classList.add('on','done');
    var a=A[b.dataset.q];say(a[1],a[0]);
    face.classList.toggle('duck',b.dataset.q==='him'||b.dataset.q==='exp');
    if(innerWidth<901){var r=$('bubble').getBoundingClientRect();if(r.top<0)$('bubble').scrollIntoView({behavior:still?'auto':'smooth',block:'start'})}
  });
  mood('smile');
  if(!still){
    face.classList.add('hi');
    setInterval(function(){face.classList.add('blink');setTimeout(function(){face.classList.remove('blink')},130)},3900);
    var iris=face.querySelectorAll('.iris,.pup');
    addEventListener('pointermove',function(e){
      var r=face.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
      var x=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width*.48)/(innerWidth*.4))),y=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height*.43)/(innerHeight*.5)));
      iris.forEach(function(n){n.style.transform='translate('+(x*6).toFixed(1)+'px,'+(y*3.4).toFixed(1)+'px)'});
    },{passive:true});
  }

  /* the shift */
  var H=[
    ['5 PM','Client writes','“Morning! Who do I speak to now that my old contact has moved?”','Pulls up everything we have promised this client, and when.','Calls, says hello like a human, and asks what a good month looks like to them.',[24,90,66,0]],
    ['7 PM','Client writes','“How did the calls go this week?”','Puts the week on one page: calls made, meetings booked, what changed.','Reads it first, adds the one line that matters, and sends it. Next week it goes out before they ask.',[12,60,50,.1]],
    ['9 PM','Client writes','“Two no-shows today. I am not happy.”','Drafts a calm reply and finds two new slots.','Does not send the calm reply. Picks up the phone.',[210,42,30,.55]],
    ['11 PM','Client does not write','Nothing. This one has been quiet for nine days.','Notices. Quiet clients are the ones who leave.','Sends a short voice note. Also makes chai.',[200,55,20,.9]],
    ['1 AM','Client writes','“Can we pause next month?”','Finds the last three things they raised, and what we did about each.','Asks what changed before offering anything. Then tells you the truth the same night.',[195,62,14,1]],
    ['2 AM','Client writes','“Thanks, this was a good week.”','Writes the handover, so tomorrow starts with a list and not a search.','Goes to sleep. Maira does not.',[190,64,11,1]]
  ];
  var T=$('times'),D=$('desk');
  function hour(i,focus){
    var h=H[i];$('mt').textContent=h[1];$('msg').textContent=h[2];$('do1').textContent=h[3];$('do2').textContent=h[4];
    var s=D.style,c=h[5],t=i/5;s.setProperty('--h',c[0]);s.setProperty('--s',c[1]+'%');s.setProperty('--l',c[2]+'%');s.setProperty('--st',c[3]);s.setProperty('--t',t);s.setProperty('--a',Math.sin(Math.PI*(.15+t*.7)).toFixed(2));s.setProperty('--orb',i<2?'#FFE08A':'#FFF3C9');
    [].forEach.call(T.children,function(b,j){b.setAttribute('aria-selected',j===i);b.tabIndex=j===i?0:-1});if(focus)T.children[i].focus();
  }
  H.forEach(function(h,i){var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-controls','hour');b.textContent=h[0];b.onclick=function(){hour(i)};T.appendChild(b)});
  T.addEventListener('keydown',function(e){var d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;e.preventDefault();var i=[].indexOf.call(T.children,document.activeElement);hour((i+d+6)%6,true)});
  hour(0);
})();
