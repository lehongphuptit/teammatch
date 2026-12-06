const slotRange=(entry,slot)=>entry.hours?.[slot]||slotHours[slots.indexOf(slot)]?.split('–')||['19:00','21:00'];
const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3));
function overlaps(g,p=profile()){
 return g.times.filter(slot=>p.times.includes(slot)).map(slot=>{
  const [a,b]=slotRange(g,slot),[c,d]=slotRange(p,slot);
  const start=a>c?a:c,end=b<d?b:d;
  return {slot,start,end,duration:minutes(end)-minutes(start)};
 }).filter(x=>x.duration>0);
}
function hoursEditor(entry){
 return '<div class="timeRows">'+slots.map((s,i)=>{
  const [a,b]=slotRange(entry,s);
  return '<div class="timeRow"><label><input type="checkbox" name="times" value="'+esc(s)+'" '+(entry.times.includes(s)?'checked':'')+'> '+esc(dayLabel(s))+'</label><label><small>Từ</small><input aria-label="'+s+' bắt đầu" name="start'+i+'" type="time" value="'+esc(a)+'"></label><label><small>Đến</small><input aria-label="'+s+' kết thúc" name="end'+i+'" type="time" value="'+esc(b)+'"></label></div>';
 }).join('')+'</div>';
}
function readHours(form,data){
 const result={};for(const s of data.getAll('times')){
  const i=slots.indexOf(s),a=data.get('start'+i),b=data.get('end'+i);
  if(!a||!b||a>=b){modalError(form,s+' cần có giờ kết thúc sau giờ bắt đầu.');return null}result[s]=[a,b];
 }return result;
}
function searchBar(count){
 const chips=[...(keyword?[['query',keyword]]:[]),...(filter.skill?[['skill',filter.skill]]:[]),...(filter.time?[['time',filter.time]]:[]),...(cls().rules||[]).map(r=>['rule',r])];
 return '<section class="panel browseSearch"><form data-form="inlineSearch"><label for="inlineQuery">Tìm nhóm theo tên hoặc đề tài</label><div class="searchRow"><input id="inlineQuery" type="text" name="query" maxlength="100" value="'+esc(keyword)+'" placeholder="Nhập tên nhóm hoặc từ khóa"><button class="btn primary">Tìm</button>'+btn(ic('filter')+' Bộ lọc','filter')+'</div></form><div class="activeFilters">'+chips.map(([key,v])=>'<button class="filterChip" data-act="removeChip" data-id="'+key+'" data-value="'+esc(v)+'" aria-label="Bỏ '+esc(v)+'">'+esc(v)+' ×</button>').join('')+'<span aria-live="polite">'+count+' nhóm</span></div></section>';
}
function removeChip(key,value){
 if(key==='query')keyword='';else if(key==='rule')cls().rules=(cls().rules||[]).filter(x=>x!==value);else filter[key]='';
 catalogPage=0;store();render();$('#inlineQuery')?.focus();
}
let pendingGroup=new URLSearchParams(location.search).get('group');
const linkedCourse=new URLSearchParams(location.search).get('course');
function routeGroup(){
 if(!pendingGroup)return false;
 const idx=courses.findIndex(c=>c[0]===linkedCourse);
 if(idx<0){pendingGroup=null;queueMicrotask(()=>say('Liên kết thiếu học phần hợp lệ.'));return false}
 if(user().course!==idx){user().course=idx;store();prepareDirectory();return true}
 if(!directoryState.ready)return false;
 const id=pendingGroup;pendingGroup=null;
 queueMicrotask(()=>{const g=directoryState.teams.find(x=>x.id===id);if(g)detail(id);else modal('Không tìm thấy nhóm','<p>Nhóm này đã được gỡ hoặc liên kết không còn hiệu lực.</p>')});return false;
}
async function copyTeam(id){
 const u=new URL(pagesSite?'./':'/',location.href);u.searchParams.set('course',courses[user().course][0]);u.searchParams.set('group',id);
 try{await navigator.clipboard.writeText(u.href);say('Đã sao chép liên kết nhóm.')}catch{modal('Liên kết nhóm','<label>Đường dẫn<input class="shareURL" readonly value="'+esc(u.href)+'"></label>');$('#dialog-body input').select()}
}


function dayLabel(slot){return slot.replace(/^Tối thứ /,'Thứ ').replace(/^Sáng thứ /,'Thứ ')}
let searchTimer;
document.addEventListener('input',e=>{
 if(e.target.id!=='inlineQuery'||e.isComposing)return;
 const el=e.target;clearTimeout(searchTimer);
 searchTimer=setTimeout(()=>{
  if(!el.isConnected)return;
  keyword=el.value;catalogPage=0;const pos=el.selectionStart,focused=document.activeElement===el;
  render();const input=$('#inlineQuery');if(input&&focused){input.focus({preventScroll:true});input.setSelectionRange(pos,pos)}
 },160);
});
