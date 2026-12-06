// Both online and offline groups use the same validation and board changes.
function changeTeam(state, action, payload, leader, people) {
 const text=(v,max)=>typeof v==='string'&&v.trim().length&&v.length<=max;
 const next={...state,tasks:[...(state.tasks||[])]};
 if(action==='edit' || action==='recruit'){
  if(!leader)throw Error('Chỉ trưởng nhóm có thể sửa thông tin tuyển.');
  if(action==='edit'){
   if(!text(payload.name,60)||!text(payload.desc,240)||!Number.isInteger(payload.max)||payload.max<Math.max(2,people.length)||payload.max>12)throw Error('Kiểm tra tên, đề tài và số chỗ của nhóm.');
   if(!Array.isArray(payload.need)||!payload.need.length||!payload.need.every(s=>['Nghiên cứu','Thiết kế','Thuyết trình','Viết báo cáo','Lập trình','Phân tích'].includes(s))||!Array.isArray(payload.times)||!payload.times.length||!payload.times.every(t=>['Tối thứ 2','Tối thứ 4','Tối thứ 6','Sáng thứ 7','Thứ 3','Thứ 5','Chủ nhật'].includes(t)))throw Error('Chọn kỹ năng và lịch họp hợp lệ.');
   if(!validHours(payload.hours,payload.times))throw Error('Giờ họp không hợp lệ.');next.hours=payload.hours||state.hours||{};next.approval=payload.approval===true;next.need=payload.need;next.times=payload.times;next.name=payload.name.trim();next.desc=payload.desc.trim();next.max=payload.max;
  }else next.closed=payload.closed===true;
 }else if(action==='agreement'){
  if(!['meet','channel','rule'].every(k=>text(payload[k],100)))throw Error('Điền đầy đủ thỏa thuận.');
  next.agreement={meet:payload.meet,channel:payload.channel,rule:payload.rule};
 }else if(action==='task'){
  if(!text(payload.name,100)||!people.includes(payload.owner)||!/^\d{4}-\d{2}-\d{2}$/.test(payload.due)||!text(payload.taskId,60))throw Error('Kiểm tra người phụ trách và hạn việc.');
  if(!next.tasks.some(t=>t.id===payload.taskId))next.tasks.push({id:payload.taskId,name:payload.name,owner:payload.owner,due:payload.due,status:'Chưa bắt đầu'});
 }else if(action==='status'){
  if(!['Chưa bắt đầu','Đang làm','Hoàn thành'].includes(payload.status)||!next.tasks.some(t=>t.id===payload.taskId))throw Error('Công việc không hợp lệ.');
  next.tasks=next.tasks.map(t=>t.id===payload.taskId?{...t,status:payload.status}:t);
 }else throw Error('Thao tác không hợp lệ.');
 return next;
}
async function manageTeam(db,course,actor,p){
 const memberWhere='course=? AND group_id=? AND participant=?';
 if(p.action==='leave'){
  await db.batch([db.prepare("DELETE FROM join_requests WHERE group_id=? AND (actor=? OR (EXISTS(SELECT 1 FROM recruiting_members WHERE course=? AND group_id=? AND participant=?) AND (SELECT COUNT(*) FROM recruiting_members WHERE group_id=?)=1))").bind(p.id,actor,course,p.id,actor,p.id),
   db.prepare('DELETE FROM recruiting_members WHERE '+memberWhere).bind(course,p.id,actor),
   db.prepare("UPDATE recruiting_groups SET preferences=json_set(preferences,'$.closed',0,'$.tasks',json('[]'),'$.agreement',NULL,'$.poll',NULL,'$.log',json('[]'),'$.approval',0) WHERE course=? AND id=? AND json_extract(preferences,'$.seedId') IS NOT NULL AND NOT EXISTS(SELECT 1 FROM recruiting_members WHERE group_id=?)").bind(course,p.id,p.id),
   db.prepare('DELETE FROM recruiting_groups WHERE course=? AND id=? AND json_extract(preferences,\'$.seedId\') IS NULL AND NOT EXISTS(SELECT 1 FROM recruiting_members WHERE group_id=?)').bind(course,p.id,p.id)]);
  return directory(db,course,actor);
 }
 for(let attempt=0;attempt<4;attempt++){
  const row=await db.prepare('SELECT * FROM recruiting_groups WHERE course=? AND id=?').bind(course,p.id).first();
  const roster=(await db.prepare('SELECT participant,display_name,companion FROM recruiting_members WHERE course=? AND group_id=? ORDER BY rowid').bind(course,p.id).all()).results;
  if(!row||!roster.some(m=>m.participant===actor))return respond({error:'Bạn cần là thành viên nhóm.'},403);
  const people=[...(JSON.parse(row.preferences).seedPeople||[]),...roster.flatMap(m=>[m.display_name,...(m.companion?[m.companion]:[])])];
  const state=JSON.parse(row.preferences);
  let next;try{next=['poll','vote','finalize'].includes(p.action)?pollChange(state,p,actor,actor===roster[0].participant):changeTeam(state,p.action,p,actor===roster[0].participant,people);
  if(['task','status'].includes(p.action)&&JSON.stringify(next.tasks)!==JSON.stringify(state.tasks||[])){
   const task=next.tasks.find(t=>t.id===p.taskId);
   next.log=[...(state.log||[]),{by:roster.find(m=>m.participant===actor).display_name,at:Date.now(),message:p.action==='task'?'giao “'+task.name+'” cho '+task.owner:'chuyển “'+task.name+'” sang '+task.status}];
  }}catch(e){return respond({error:e.message},400)}
  const update=await db.prepare(`UPDATE recruiting_groups SET preferences=?,title=?,description=?,capacity=? WHERE course=? AND id=? AND preferences=?
   AND EXISTS(SELECT 1 FROM recruiting_members WHERE ${memberWhere})
   AND (SELECT COALESCE(SUM(1+(companion<>'')),0) FROM recruiting_members WHERE group_id=?)+COALESCE(json_array_length(preferences,'$.seedPeople'),0)<=?`)
   .bind(JSON.stringify(next),next.name??row.title,next.desc??row.description,next.max??row.capacity,course,p.id,row.preferences,course,p.id,actor,p.id,next.max??row.capacity).run();
  if(update.meta.changes)return directory(db,course,actor);
 }
 return respond({error:'Nhóm vừa thay đổi. Hãy thử lại.'},409);
}

function validHours(hours,times){if(hours===undefined)return true;if(!hours||Array.isArray(hours)||typeof hours!=='object'||!Array.isArray(times))return false;return Object.entries(hours).every(([day,pair])=>times.includes(day)&&Array.isArray(pair)&&pair.length===2&&pair.every(v=>typeof v==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v))&&pair[0]<pair[1])}
