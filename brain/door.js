/* The sign-in page of /brain: first the name or email, then a password or a code.
   People hired into the office get their code by email from the edge function office-door, and pick their own password after it (firstTime in member.js).
   The owner and Fatema go straight to the password. If the function does not answer, everyone gets the password box, so nobody is locked out by it. */
window.DOOR=(function(){
var esc=MM.esc,HOME=['murtaza','fatema','demo'];
function view(c){ /* c: sb, msg, words {label,title,text,note}, guest(name,password), open() */
  var w=c.words,step='name',user='',busy=false;
  MM.root.innerHTML='<div class="login"><form class="lcard door" id="lf" autocomplete="on"><span class="label">'+w.label+'</span><h1><span class="accent-word">'+w.title+'</span></h1><p id="dt" aria-live="polite"></p>'+
    '<div class="field"><label class="label" for="un">Your name or email</label><input id="un" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="120" required></div>'+
    '<div class="field" id="dp" hidden><label class="label" for="pw">Password</label><input id="pw" type="password" autocomplete="current-password"></div>'+
    '<div class="field" id="dc" hidden><label class="label" for="cd">Code</label><input id="cd" autocomplete="one-time-code" autocapitalize="none" spellcheck="false" maxlength="40"></div>'+
    '<button class="btn full" id="lb">Continue</button><div class="err" id="er" role="alert">'+esc(c.msg||'')+'</div><div class="dmore"><button type="button" id="ds" hidden></button><button type="button" id="dw" hidden></button></div>'+w.note+'</form></div>';
  function el(id){return document.getElementById(id)}
  var f=el('lf'),un=el('un'),b=el('lb');
  function name(){return un.value.trim().toLowerCase().replace(/\s+/g,'')}
  function mail(){return user?user+c.domain:name().indexOf('@')>0?name():name()+c.domain}
  function say(m){el('er').textContent=m||'';if(m){f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')}}
  function work(on,t){busy=on;b.disabled=on;el('ds').disabled=el('dw').disabled=on;b.textContent=on?t:step==='name'?'Continue':step==='pass'?'Sign in':'Open my room'}
  function to(s,text){
    step=s;el('dp').hidden=s!=='pass';el('dc').hidden=s!=='code';el('pw').required=s==='pass';el('cd').required=s==='code';
    el('dt').textContent=text||(s==='name'?w.text:s==='pass'?'Now your password.':'');
    el('ds').hidden=s==='name'||!user;el('ds').textContent=s==='code'?'Send me a new code':'First time, or forgot it? Send me a code';
    el('dw').hidden=s!=='code';el('dw').textContent='I already have a password';
    work(false);if(s!=='name')el(s==='pass'?'pw':'cd').focus()}
  async function ask(body){ /* the answer, or null when there is none within 15 seconds */
    try{var r=await Promise.race([c.sb.functions.invoke('office-door',{body:body}),new Promise(function(y){setTimeout(function(){y({error:1})},15000)})]);return r.error?null:r.data}catch(e){return null}}
  async function start(send){
    say('');work(true,send?'Sending…':'One moment…');var was=name(),r=await ask({action:'start',name:un.value,send:send});
    if(!el('lf')||was!==name())return work(false);
    if(!r){if(send){work(false);return say('Could not send a code. Try again in a minute.')}return to('pass')}
    user=r.user||'';if(r.step!=='code')return to('pass');
    to('code',r.sent?'We sent a code to your email. It works for 10 minutes. Look in Spam too.':r.wait>60?'Too many codes for now. Use the last one, or try again in an hour.':r.wait?'A code was sent a moment ago. Look in your email, and in Spam.':'Type the code that Murtaza sent you. No code? Ask Murtaza for one.')}
  un.oninput=function(){if(step!=='name'){user='';el('pw').value=el('cd').value='';say('');to('name')}};
  el('ds').onclick=function(){if(!busy)start(true)};el('dw').onclick=function(){say('');to('pass')};
  f.onsubmit=async function(e){
    e.preventDefault();if(busy)return;
    if(step==='name'){if(!name())return;if(HOME.indexOf(name().split('@')[0])>-1&&!/@(?!mm-couple\.app$)/.test(name())){say('');return to('pass')}return start(false)}
    var pw=step==='pass'?el('pw').value:el('cd').value.trim();if(step==='pass'&&c.guest(name(),pw))return;
    say('');work(true,'Opening…');
    /* a code from an email is checked first. A code made in the Team window is the password itself, so that is tried either way */
    if(step==='code'){pw=pw.replace(/\s+/g,'');if(/^\d{10}$/.test(pw))await ask({action:'check',name:un.value,code:pw})}
    var r=await c.sb.auth.signInWithPassword({email:mail(),password:pw});
    if(r.error){work(false);return say(r.error.name==='AuthRetryableFetchError'?'No connection. Try again.':step==='code'?'That code is not right, or it has run out.':'That name or password is not right.')}
    c.open()};
  to('name');if(matchMedia('(hover:hover)').matches)un.focus()}
return {view:view};
})();
