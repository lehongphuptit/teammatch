async function requestMembership(db,course,actor,p){
 const whereLeader='(SELECT participant FROM recruiting_members WHERE group_id=g.id ORDER BY rowid LIMIT 1)=?';
 if(p.action==='apply'){
  if(!validText(p.person,60)||!pairs.includes(p.companion)||typeof p.note!=='string'||p.note.length>280)return respond({error:'Kiểm tra tên và lời giới thiệu (tối đa 280 ký tự).'},400);
  const result=await db.prepare(`INSERT INTO join_requests(id,group_id,actor,person,companion,note,status)
   SELECT ?,g.id,?,?,?,?,'pending' FROM recruiting_groups g WHERE g.id=? AND g.course=? AND json_extract(g.preferences,'$.approval')=1
   AND COALESCE(json_extract(g.preferences,'$.closed'),0)=0
   AND g.capacity>=?+COALESCE(json_array_length(g.preferences,'$.seedPeople'),0)+(SELECT COALESCE(SUM(1+(companion<>'')),0) FROM recruiting_members WHERE group_id=g.id)
   AND NOT EXISTS(SELECT 1 FROM recruiting_members WHERE course=? AND participant=?)
   ON CONFLICT(group_id,actor) DO UPDATE SET note=excluded.note,person=excluded.person,companion=excluded.companion,status='pending'`)
   .bind(crypto.randomUUID(),actor,p.person,p.companion,p.note,p.id,course,1+Number(!!p.companion),course,actor).run();
  if(!result.meta.changes)return respond({error:'Nhóm hiện chưa thể nhận yêu cầu.'},409);
 }else{
  const base=` FROM join_requests j JOIN recruiting_groups g ON g.id=j.group_id WHERE j.id=? AND g.id=? AND g.course=? AND j.status='pending' AND ${whereLeader}`;
  const args=[p.requestId,p.id,course,actor];
  if(p.action==='reject'){
   const r=await db.prepare("UPDATE join_requests SET status='rejected' WHERE id IN(SELECT j.id"+base+")").bind(...args).run();
   if(!r.meta.changes)return respond({error:'Không có yêu cầu để xử lý.'},409);
  }else{
   const [r]=await db.batch([db.prepare("INSERT OR IGNORE INTO recruiting_members(course,participant,group_id,display_name,companion) SELECT g.course,j.actor,g.id,j.person,j.companion"+base+
    " AND COALESCE(json_extract(g.preferences,'$.closed'),0)=0 AND g.capacity>=1+(j.companion<>'')+COALESCE(json_array_length(g.preferences,'$.seedPeople'),0)+(SELECT COALESCE(SUM(1+(companion<>'')),0) FROM recruiting_members WHERE group_id=g.id)").bind(...args),
    db.prepare("UPDATE join_requests SET status='approved' WHERE id=? AND EXISTS(SELECT 1 FROM recruiting_members m WHERE m.group_id=join_requests.group_id AND m.participant=join_requests.actor)").bind(p.requestId)]);
   if(!r.meta.changes)return respond({error:'Không thể duyệt. Kiểm tra số chỗ, trạng thái tuyển và tư cách thành viên.'},409);
  }
 }
 return directory(db,course,actor);
}
function pollChange(state,p,actor,leader){
 if(p.action==='poll'){
  if(state.poll&&!state.poll.final)throw Error('Nhóm đang có bình chọn mở.');
  if(!Array.isArray(p.options)||p.options.length<2||p.options.length>3||new Set(p.options).size!==p.options.length||!p.options.every(s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'+07:00'))&&Date.parse(s+'+07:00')>Date.now()))throw Error('Chọn 2–3 giờ họp khác nhau trong tương lai.');
  return {...state,poll:{id:crypto.randomUUID(),options:p.options,votes:{},final:null}};
 }
 const poll=state.poll;if(!poll||poll.id!==p.pollId||poll.final)throw Error('Bình chọn đã thay đổi. Hãy mở lại.');
 if(p.action==='vote'){
  if(!Array.isArray(p.selected)||!p.selected.every(s=>poll.options.includes(s)))throw Error('Giờ họp không hợp lệ.');
  return {...state,poll:{...poll,votes:{...poll.votes,[actor]:[...new Set(p.selected)]}}};
 }
 if(!leader||!poll.options.includes(p.final))throw Error('Chỉ trưởng nhóm được chốt giờ họp.');
 return {...state,poll:{...poll,final:p.final}};
}
function showPoll(poll,actor){return poll?{id:poll.id,options:poll.options,final:poll.final,selected:poll.votes[actor]||[],counts:poll.options.map(o=>Object.values(poll.votes).filter(v=>v.includes(o)).length)}:null}

