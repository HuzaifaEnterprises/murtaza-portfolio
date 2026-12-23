/* Your own photo in the CEO office. It lives in the private Supabase storage bucket "brain-private", in a folder only your login can read.
   It is never in this repository, and the visitor demo does not load this file. The picture is only made smaller, never edited. */
window.BrainPhoto=(function(){
var BUCKET='brain-private';
function path(){return MM.me.user_id+'/ceo.jpg'}
function show(scene,blob){return createImageBitmap(blob).then(function(b){scene.setPhoto(b)})}
return {
  load:async function(sb,scene){try{var r=await sb.storage.from(BUCKET).download(path());if(r.data&&r.data.size)await show(scene,r.data)}catch(e){}},
  pick:function(sb,getScene){
    var i=document.createElement('input');i.type='file';i.accept='image/*';
    i.onchange=async function(){var f=i.files[0];if(!f)return;
      try{var b=await createImageBitmap(f),k=Math.min(1,1000/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=Math.round(b.width*k);c.height=Math.round(b.height*k);var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(b,0,0,c.width,c.height);
        var out=await new Promise(function(ok){c.toBlob(ok,'image/jpeg',.88)});var r=await sb.storage.from(BUCKET).upload(path(),out,{contentType:'image/jpeg',upsert:true});if(r.error)throw r.error;
        var s=getScene();if(s)await show(s,out);MM.toast('Your photo is on the wall. Only your login can see it.')}
      catch(e){MM.toast('Could not save the photo. Try a JPG or PNG.')}};
    i.click()}};
})();
