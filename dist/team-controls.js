let keyword='';
const normalizeSearch=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
function matchesQuery(g){return normalizeSearch(g.name+' '+g.desc).includes(normalizeSearch(keyword.trim()))}
function searchGroups(){
 modal('Tìm nhóm',form('search','<label>Tên nhóm hoặc đề tài<input name="query" maxlength="100" value="'+esc(keyword)+'"></label>','Tìm kiếm'));
}
function myTeam(){return directoryState.teams.find(g=>g.id===cls().group)}
function teamOptions(g){
 return '<div class="actions">'+btn('Sao chép liên kết','copyTeam',false,'data-id="'+g.id+'"')+(g.leader?btn('Sửa tin tuyển','editTeam')+btn(g.closed?'Mở lại tuyển':'Đóng tuyển','toggleRecruit'):'')+btn('Rời nhóm','leaveTeam')+'</div>';
}
function teamAction(action){
 const g=myTeam();
 if(action==='leaveTeam'){modal('Rời nhóm?', '<p>Bạn sẽ có thể chọn một nhóm khác trong học phần này.'+(g?.leader?' Thành viên tiếp theo sẽ quản lý nhóm. Nếu nhóm trống, tin tuyển sẽ được gỡ.':'')+'</p>'+btn('Xác nhận rời nhóm','confirmLeave',true));return}
 if(action==='confirmLeave'&&!g){Object.assign(cls(),defaultClass());store();go('discover');return}
 if(!g)return;
 if(action==='editTeam'){modal('Sửa tin tuyển',form('edit',input('Tên nhóm','name',g.name)+input('Đề tài','desc',g.desc)+modeField(g)+'<fieldset><legend>Kỹ năng đang tìm</legend>'+checkGroup('need',skills,g.need)+'</fieldset><fieldset><legend>Khung giờ họp</legend>'+hoursEditor(g)+'</fieldset>'+input('Tổng số chỗ','max',g.max,'type="number" min="'+Math.max(2,g.people.length)+'" max="12"'),'Lưu thay đổi'));return}
 void teamWrite({action:action==='confirmLeave'?'leave':'recruit',closed:!g.closed});
}
async function teamWrite(payload){
 const scope=courseScope(),g=myTeam();if(!g)return;
 const p={...payload,id:g.id};
 try{
  let teams;
  if(offlineGroups){
   const save=()=>{
    const records=localDirectory(),r=records.find(x=>x.id===g.id),idx=r?.roster.findIndex(m=>m.actor===db.current);
    if(!r||idx<0)throw Error('Bạn chưa tham gia nhóm.');
    if(p.action==='leave'){r.roster.splice(idx,1);if(!r.roster.length&&r.seedId)Object.assign(r,{closed:false,tasks:[],agreement:null});if(!r.roster.length&&!r.seedId)records.splice(records.indexOf(r),1)}
    else Object.assign(r,changeTeam(r,p.action,p,idx===0,[...(r.seedPeople||[]),...r.roster.flatMap(m=>[m.name,...(m.companion?[m.companion]:[])])]));
    localStorage.setItem(rosterKey,JSON.stringify(records));return offlineTeams(records,user().course,db.current);
   };teams=navigator.locks?await navigator.locks.request(rosterKey,save):save();
  }else teams=await fetchTeams(user().course,p);
  if(scope!==courseScope())return;
  ++requestNumber;useDirectory(teams);closeDialog();if(p.action==='leave')go('discover');else render();say('Đã cập nhật nhóm.');
 }catch(e){say(e.message);void refreshTeams()}
}
setInterval(()=>{if(!offlineGroups&&session?.account&&!document.hidden&&!dlg.open&&document.activeElement?.id!=='inlineQuery'&&directoryState.ready&&!directoryState.loading)void refreshTeams()},12000);
