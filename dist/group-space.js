const slotHours=['19:00–21:00','19:00–21:00','19:00–21:00','08:00–10:00','19:00–21:00','19:00–21:00','09:00–11:00'];
function weekView(g){
 const weekdays=['T2','T3','T4','T5','T6','T7','CN'],days=[0,2,4,5,1,3,6];
 return '<h3>Lịch rảnh trong tuần</h3><div class="weekGrid">'+weekdays.map((day,i)=>{
  const index=days.indexOf(i),slot=slots[index],open=g.times.includes(slot),both=open&&overlaps(g).some(x=>x.slot===slot);
  return '<div><b>'+day+'</b>'+(open?'<button type="button" class="'+(both?'overlap':'')+'" data-act="slot" data-id="'+index+'" data-group="'+esc(g.id)+'">'+slotRange(g,slot)[0]+(both?' ✓':'')+'</button>':'<span>—</span>')+'</div>';
 }).join('')+'</div><p id="slotInfo" class="muted">Dấu ✓ là buổi trùng lịch. Chọn một buổi để xem khung giờ.</p>';
}
const modeField=g=>choice('Cách nhận thành viên','mode',['Vào ngay','Cần duyệt'],g?.approval?'Cần duyệt':'Vào ngay');
const when=s=>s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4)+' · '+s.slice(11,16);
function requestInbox(){
 const labels={pending:'Đang chờ duyệt',rejected:'Đã từ chối',approved:'Đã duyệt'};
 const mine=directoryState.teams.filter(g=>g.myRequest);
 return mine.length?'<section class="panel"><h3>Yêu cầu của tôi</h3>'+mine.map(g=>'<p>'+esc(g.name)+' · '+labels[g.myRequest]+'</p>').join('')+'</section>':'';
}
function groupSpace(g){
 if(!g.custom)return '';
 const p=g.poll,requests=g.requests||[];
 const candidates=requests.map(r=>'<div class="requestRow"><b>'+esc(r.person)+'</b><p>'+esc(r.note||'Chưa có lời giới thiệu')+'</p><div class="actions">'+btn('Duyệt','approve',true,'data-id="'+r.id+'"')+btn('Từ chối','reject',false,'data-id="'+r.id+'"')+'</div></div>').join('');
 const pollContent=!p?'<p class="muted">Đề xuất 2–3 giờ để cả nhóm chọn lịch.</p>':p.final?'<p class="meetingTime">Đã chốt · '+when(p.final)+'</p>':p.options.map((s,i)=>'<div class="voteLine"><b>'+when(s)+'</b><span>'+p.counts[i]+' phiếu</span></div>').join('');
 const controls=!p||p.final?btn('Đề xuất lịch họp','poll'):btn('Chọn giờ rảnh','vote',true)+(g.leader?btn('Chốt lịch','finalize'):'');
 const log=g.log||[];
 return '<div class="spaceGrid"><section class="panel"><h3>Lịch họp nhóm</h3>'+pollContent+'<div class="actions">'+controls+'</div></section><section class="panel"><h3>Nhật ký đóng góp</h3><div class="activityList">'+(log.length?log.slice().reverse().map(e=>'<p><b>'+esc(e.by)+'</b> '+esc(e.message)+'<small>'+esc(new Date(e.at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}))+'</small></p>').join(''):'<p class="muted">Các lần giao việc và cập nhật trạng thái sẽ hiện ở đây.</p>')+'</div></section></div>'+(g.leader&&(g.approval||requests.length)?'<section class="panel applications"><h3>Yêu cầu tham gia ('+requests.length+')</h3>'+(candidates||'<p class="muted">Chưa có yêu cầu đang chờ.</p>')+'</section>':'');
}
function spaceAction(act,id){
 if(act==='slot'){$('#slotInfo').textContent=dayLabel(slots[id])+' · '+slotRange(allGroups().find(x=>x.id===$('#dialog-body [data-group]').dataset.group),slots[id]).join('–')+' (giờ Việt Nam)';return}
 const g=myTeam();if(!g)return;
 if(act==='approve'||act==='reject'){void teamWrite({action:act,requestId:id});return}
 if(act==='poll'){
  const fields=[1,2,3].map(i=>'<label>Phương án '+i+(i===3?' (tùy chọn)':'')+'<input name="option" type="datetime-local" '+(i<3?'required':'')+'></label>').join('');
  modal('Đề xuất lịch họp',form('poll','<p class="muted">Theo giờ Việt Nam.</p>'+fields,'Mở bình chọn'));return;
 }
 if(!g.poll||g.poll.final)return;
 const fields=g.poll.options.map((s,i)=>'<label><input type="'+(act==='vote'?'checkbox':'radio')+'" name="selected" value="'+s+'" '+(act==='vote'&&g.poll.selected.includes(s)?'checked':'')+(act==='finalize'?' required':'')+'>'+when(s)+' · '+g.poll.counts[i]+' phiếu</label>').join('');
 modal(act==='vote'?'Chọn giờ rảnh':'Chốt lịch họp',form(act,'<div class="form">'+fields+'</div>',act==='vote'?'Lưu lựa chọn':'Xác nhận chốt lịch'));
 $('#dialog-body form').dataset.pollId=g.poll.id;
}
