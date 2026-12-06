// Both online and offline groups use the same validation and board changes.
function changeTeam(state, action, payload, leader, people) {
 const text=(v,max)=>typeof v==='string'&&v.trim().length&&v.length<=max;
 const next={...state,tasks:[...(state.tasks||[])]};
 if(action==='edit' || action==='recruit'){
  if(!leader)throw Error('Chỉ trưởng nhóm có thể sửa thông tin tuyển.');
  if(action==='edit'){
   if(!text(payload.name,60)||!text(payload.desc,240)||!Number.isInteger(payload.max)||payload.max<Math.max(2,people.length)||payload.max>12)throw Error('Kiểm tra tên, đề tài và số chỗ của nhóm.');
   if(!Array.isArray(payload.need)||!payload.need.length||!payload.need.every(s=>['Nghiên cứu','Thiết kế','Thuyết trình','Viết báo cáo','Lập trình','Phân tích'].includes(s))||!Array.isArray(payload.times)||!payload.times.length||!payload.times.every(t=>['Tối thứ 2','Tối thứ 4','Tối thứ 6','Sáng thứ 7'].includes(t)))throw Error('Chọn kỹ năng và lịch họp hợp lệ.');
   next.need=payload.need;next.times=payload.times;next.name=payload.name.trim();next.desc=payload.desc.trim();next.max=payload.max;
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
