const pagesSite = document.documentElement.dataset.host === 'pages';
const offlineGroups = location.protocol === 'file:' || pagesSite;
const rosterKey = 'teammatch-recruiting-v1';
let directoryState = {scope:'', teams:[], ready:false, loading:false, error:''};
let requestNumber = 0;
const courseScope = () => JSON.stringify([db.current,user().course]);
function localDirectory(){
 const raw=localStorage.getItem(rosterKey);
 const records=raw?JSON.parse(raw):[];const course=user().course;const known=new Set(records.filter(r=>r.course===course).map(r=>r.seedId));sampleGroups().forEach((g,i)=>{if(!known.has(g.id))records.push({...g,course,seedId:g.id,seedPeople:g.people,roster:[],id:'g-00000000-0000-4000-8000-'+String(course*100+i+1).padStart(12,'0')})});return records;
}
function offlineTeams(records,course,actor){
 return records.filter(r=>r.course===course).map(r=>{
  const me=r.roster.find(m=>m.actor===actor);
  const people=[...(r.seedPeople||[]),...r.roster.flatMap(m=>[m.name,...(m.companion?[m.companion]:[])])];
  const myIndex=me?(r.seedPeople?.length||0)+r.roster.slice(0,r.roster.indexOf(me)).reduce((n,m)=>n+1+Number(!!m.companion),0):-1;
  return {...r,leader:!!me&&me===r.roster[0],people,myIndex,myName:me?.name||'',custom:true,theme:'red',icon:'users'};
 });
}
function useDirectory(teams){
 directoryState.teams=teams;directoryState.ready=true;directoryState.error='';
 const c=cls(),mine=teams.find(g=>g.myIndex>=0);
 if(mine&&c.group!==mine.id){Object.assign(c,defaultClass(),{group:mine.id});store()}
 if(mine){c.tasks=mine.tasks||[];c.agreement=mine.agreement||null}
 else if(!mine&&c.group?.startsWith('g-')){Object.assign(c,defaultClass());store()}
}
async function fetchTeams(course,mutation){
 const res=await fetch('/api/groups?course='+course,mutation?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(mutation),cache:'no-store'}:{cache:'no-store'});
 const data=await res.json();
 if(!res.ok)throw new Error(data.error||'Không tải được danh sách nhóm.');
 return data.teams;
}
async function refreshTeams(){
 const scope=courseScope(),course=user().course,number=++requestNumber;
 directoryState.loading=true;
 try{
  const teams=offlineGroups?offlineTeams(localDirectory(),course,db.current):await fetchTeams(course);
  if(scope===courseScope()&&number===requestNumber)useDirectory(teams);
 }catch(e){
  if(scope===courseScope()&&number===requestNumber)directoryState.error=e.message||'Không tải được danh sách nhóm.';
 }finally{
  if(scope===courseScope()&&number===requestNumber){directoryState.loading=false;render()}
 }
}
function prepareDirectory(){
 const scope=courseScope();
 if(directoryState.scope!==scope){
  directoryState={scope,teams:[],ready:false,loading:true,error:''};
  queueMicrotask(refreshTeams);
 }
}
function recruitingSection(){
 const {teams,ready,error}=directoryState,c=cls();
 const open=teams.filter(g=>g.people.length<g.max&&g.id!==c.group);
 const content=open.length?'<div class="cards">'+open.map(card).join('')+'</div>':'<p class="panel muted">'+(ready?'Chưa có nhóm sinh viên đang tuyển trong học phần này.':'Đang tải danh sách nhóm…')+'</p>';
 return '<section><div class="secthead"><div><h2>Nhóm đang tuyển</h2><p>Nhóm do sinh viên trong học phần đăng tuyển.</p></div>'+btn('Làm mới','refresh')+'</div>'+(error?'<p class="smallinfo" role="alert">'+esc(error)+'</p>':'')+content+'</section>';
}
function createButton(){return cls().group?'':btn('Tạo nhóm','create',true)}
function recruitingForm(){
 if(cls().group){go('team');return}
 const p=profile();
 modal('Tạo nhóm',form('newgroup','<p class="smallinfo">'+esc(courses[user().course][1])+' · Bạn sẽ là thành viên đầu tiên của nhóm.</p>'+modeField()+personField()+input('Tên nhóm','title')+'<label>Nhóm muốn làm gì?<textarea name="description" required maxlength="240" rows="2"></textarea></label>'+choice('Tổng số thành viên (gồm cả bạn)','capacity',['2','3','4','5','6','7','8','9','10','11','12'],'5')+'<fieldset><legend>Kỹ năng đang tìm</legend>'+checkGroup('need',skills,[])+'</fieldset><fieldset><legend>Khung giờ họp</legend>'+hoursEditor(p)+'</fieldset>'+choice('Mục tiêu điểm','goal',goals,p.goal)+choice('Phong cách làm việc','style',styles,p.style)+companionNote(),'Tạo và đăng tuyển'));
 const f=$('#dialog-body form');f.elements.title.maxLength=60;f.dataset.id='g-'+crypto.randomUUID();
}
function personField(){
 return '<label>Tên hiển thị với nhóm<input name="person" required maxlength="60" value="'+esc(profile().name==='Sinh viên'?'':profile().name)+'" placeholder="Tên hoặc biệt danh"></label>';
}
function companionNote(){
 return cls().pair?'<p class="muted">Bạn và '+esc(waiting.find(w=>w.id===cls().pair).name)+' sẽ chiếm hai chỗ trong nhóm.</p>':'';
}
function joinRecruiting(g){
 modal('Tham gia '+g.name,form('joingroup',personField()+companionNote()+(g.approval?'<label>Lời giới thiệu<textarea name="note" maxlength="280"></textarea></label>':''),g.approval?'Gửi yêu cầu':'Xác nhận tham gia'));
 $('#dialog-body form').dataset.id=g.id;
}
function localMutation(p,course,actor){
 const records=localDirectory(),own=records.find(r=>r.course===course&&r.roster.some(m=>m.actor===actor));
 if(own&&own.id!==p.id)throw new Error('Bạn đã có nhóm trong học phần này.');
 if(!own){
  let team=records.find(r=>r.id===p.id&&r.course===course);
  if(p.action==='create'){
   if(team)throw new Error('Tên định danh đã được sử dụng. Hãy mở lại biểu mẫu.');
   team={id:p.id,course,name:p.name,desc:p.desc,max:p.max,need:p.need,times:p.times,goal:p.goal,style:p.style,roster:[]};
   records.unshift(team);
  }
  const used=team?.roster.reduce((n,m)=>n+1+Number(!!m.companion),0);
  if(!team||team.closed||used+(team.seedPeople?.length||0)+1+Number(!!p.companion)>team.max)throw new Error('Nhóm đã hết chỗ hoặc không còn trong học phần này.');
  team.roster.push({actor,name:p.person,companion:p.companion});localStorage.setItem(rosterKey,JSON.stringify(records));
 }
 return offlineTeams(records,course,actor);
}
async function submitRecruiting(f,data){
 if(f.dataset.busy)return;
 const scope=courseScope(),course=user().course,actor=db.current,action=f.dataset.form==='newgroup'?'create':'join';
 const p={action,id:f.dataset.id,person:data.get('person').trim(),companion:waiting.find(w=>w.id===cls().pair)?.name||''};
 if(!p.person){modalError(f,'Nhập tên để các thành viên nhận ra bạn.');return}
 if(action==='create'){
  Object.assign(p,{hours:readHours(f,data),name:data.get('title').trim(),desc:data.get('description').trim(),need:data.getAll('need'),times:data.getAll('times'),max:Number(data.get('capacity')),goal:data.get('goal'),style:data.get('style')});
  if(!p.name||!p.desc||!p.need.length||!p.times.length){modalError(f,'Điền tên, mô tả, ít nhất một kỹ năng và một khung giờ họp.');return}
 }
 p.approval=data.get('mode')==='Cần duyệt';if(action==='join'&&directoryState.teams.find(g=>g.id===p.id)?.approval){p.action='apply';p.note=data.get('note')||''}
 const submit=f.querySelector('button[type="submit"],button:not([type])');f.dataset.busy='1';submit.disabled=true;
 try{
  const teams=offlineGroups?(navigator.locks?await navigator.locks.request(rosterKey,()=>localMutation(p,course,actor)):localMutation(p,course,actor)):await fetchTeams(course,p);
  if(courseScope()!==scope)return;
  ++requestNumber;directoryState.loading=false;useDirectory(teams);go(p.action==='apply'?'discover':'team');
  say(p.action==='apply'?'Đã gửi yêu cầu tới trưởng nhóm.':action==='create'?'Đã tạo nhóm và mở tuyển thành viên.':'Đã tham gia nhóm.');
 }catch(e){modalError(f,e.message||'Chưa lưu được. Hãy thử lại.');void refreshTeams()}
 finally{delete f.dataset.busy;submit.disabled=false}
}
function rosterBanner(g){
 return '<div class="panel lower roster"><div><h3>'+(g.closed?'Đã đóng tuyển':g.people.length>=g.max?'Nhóm đã đủ thành viên':'Đang tuyển thành viên')+'</h3><p class="muted">'+g.people.length+'/'+g.max+' thành viên · '+esc(g.need.join(', '))+'</p></div>'+btn('Cập nhật danh sách','refresh')+teamOptions(g)+'</div>';
}
window.addEventListener('focus',()=>{if(directoryState.ready)void refreshTeams()});
window.addEventListener('storage',e=>{if(offlineGroups&&e.key===rosterKey)void refreshTeams()});
