const respond=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'private, no-store'}});
const skills=['Nghiên cứu','Thiết kế','Thuyết trình','Viết báo cáo','Lập trình','Phân tích'];
const times=['Tối thứ 2','Tối thứ 4','Tối thứ 6','Sáng thứ 7','Thứ 3','Thứ 5','Chủ nhật'];
const goals=['7+','8+','9+'];
const styles=['Chia việc độc lập','Cùng làm trực tiếp','Kết hợp online'];
const pairs=['','Bạn học 01','Bạn học 02','Bạn học 03'];
const validText=(s,max)=>typeof s==='string'&&s.trim().length>0&&s.length<=max;
const choices=(a,opts)=>Array.isArray(a)&&a.length>0&&a.length<=opts.length&&new Set(a).size===a.length&&a.every(x=>opts.includes(x));
async function directory(db,course,actor){
 const [groups,members,requests]=await db.batch([
  db.prepare('SELECT * FROM recruiting_groups WHERE course=? ORDER BY created_at DESC, id').bind(course),
  db.prepare('SELECT group_id,display_name,companion,participant=? AS mine FROM recruiting_members WHERE course=? ORDER BY rowid').bind(actor,course),
  db.prepare('SELECT j.id,j.group_id,j.person,j.note,j.status,j.actor=? AS mine FROM join_requests j JOIN recruiting_groups g ON g.id=j.group_id WHERE g.course=? AND (j.actor=? OR ?=(SELECT participant FROM recruiting_members WHERE group_id=g.id ORDER BY rowid LIMIT 1)) ORDER BY j.rowid DESC').bind(actor,course,actor,actor)
 ]);
 const teams=groups.results.map(g=>{
  const roster=members.results.filter(m=>m.group_id===g.id);
  const me=roster.find(m=>m.mine);
  const incoming=requests.results.filter(r=>r.group_id===g.id);const {poll,log,tasks,agreement,...publicPrefs}=JSON.parse(g.preferences);return {id:g.id,name:g.title,desc:g.description,max:g.capacity, ...publicPrefs,myRequest:incoming.find(r=>r.mine)?.status,requests:me&&me===roster[0]?incoming.filter(r=>r.status==='pending'):[],...(me?{poll:showPoll(poll,actor),log:log||[],tasks:tasks??[],agreement:agreement??null}:{}),
   leader:!!me&&me===roster[0],people:[...(publicPrefs.seedPeople||[]),...roster.flatMap(m=>[m.display_name,...(m.companion?[m.companion]:[])])],myName:me?.display_name||'',myIndex:me?(publicPrefs.seedPeople?.length||0)+roster.slice(0,roster.indexOf(me)).reduce((sum,m)=>sum+1+Number(!!m.companion),0):-1,custom:true,theme:'red',icon:'users'};
 });
 return respond({teams});
}
export async function api(req,db){
 const url=new URL(req.url);
 const actor=req.headers.get('oai-authenticated-user-id');
 if(!actor)return respond({error:'Hãy đăng nhập để mở danh sách nhóm của lớp.'},401);
 const param=url.searchParams.get('course'),course=Number(param);
 if(!['0','1','2'].includes(param))return respond({error:'Học phần không hợp lệ.'},400);
 if(req.method==='GET')return directory(db,course,actor);
 if(req.method!=='POST')return respond({error:'Phương thức không hợp lệ.'},405);
 if(!req.headers.get('content-type')?.startsWith('application/json')||(req.headers.has('origin')&&req.headers.get('origin')!==url.origin))return respond({error:'Yêu cầu không hợp lệ.'},403);
 let p;try{p=await req.json()}catch{return respond({error:'Dữ liệu không hợp lệ.'},400)}
 if(p&&['apply','approve','reject'].includes(p.action))return requestMembership(db,course,actor,p);
 if(p&&['poll','vote','finalize','leave','edit','recruit','task','status','agreement'].includes(p.action))return manageTeam(db,course,actor,p);
 if(!p||!validText(p.person,60)||!pairs.includes(p.companion)||!/^g-[a-f0-9-]{36}$/.test(p.id))return respond({error:'Kiểm tra tên hiển thị và thông tin nhóm.'},400);
 if(!['create','join'].includes(p.action))return respond({error:'Thao tác không hợp lệ.'},400);
 if(p.action==='create'&&(!validHours(p.hours,p.times)||!validText(p.name,60)||!validText(p.desc,240)||!Number.isInteger(p.max)||p.max<2||p.max>12||!choices(p.need,skills)||!choices(p.times,times)||!goals.includes(p.goal)||!styles.includes(p.style)))return respond({error:'Kiểm tra thông tin nhóm, kỹ năng và lịch họp.'},400);
 const mine=()=>db.prepare('SELECT group_id FROM recruiting_members WHERE course=? AND participant=?').bind(course,actor).first();
 const existing=await mine();
 if(existing)return existing.group_id===p.id?directory(db,course,actor):respond({error:'Bạn đã có nhóm trong học phần này.'},409);
 const member=db.prepare(`INSERT INTO recruiting_members(course,participant,group_id,display_name,companion)
 SELECT ?,?,id,?,? FROM recruiting_groups g WHERE g.id=? AND g.course=?
 AND (?='create' OR COALESCE(json_extract(g.preferences,'$.approval'),0)=0) AND COALESCE(json_extract(g.preferences,'$.closed'),0)=0 AND g.capacity >= COALESCE(json_array_length(g.preferences,'$.seedPeople'),0) + ? + (SELECT COALESCE(SUM(1 + (companion <> '')),0) FROM recruiting_members WHERE group_id=g.id)`)
 .bind(course,actor,p.person.trim(),p.companion,p.id,course,p.action,1+Number(!!p.companion));
 try{
  if(p.action==='create'){
   const insert=db.prepare('INSERT INTO recruiting_groups(id,course,title,description,capacity,preferences,created_at) VALUES(?,?,?,?,?,?,?)')
    .bind(p.id,course,p.name.trim(),p.desc.trim(),p.max,JSON.stringify({hours:p.hours||{},approval:p.approval===true,need:p.need,times:p.times,goal:p.goal,style:p.style}),Date.now());
   await db.batch([insert,member]);
  }else{
   const changed=await member.run();if(!changed.meta.changes)return respond({error:'Nhóm đã hết chỗ hoặc không còn trong học phần này.'},409);
  }
 }catch(error){
  const after=await mine();if(after?.group_id===p.id)return directory(db,course,actor);
  if(after)return respond({error:'Bạn đã có nhóm trong học phần này.'},409);
  throw error;
 }
 return directory(db,course,actor);
}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname;
 if(path==='/api/account'){try{return await accountAPI(req,env.DB)}catch{return respond({error:'Chưa kết nối được hệ thống tài khoản.'},503)}}
 if(path==='/api/groups'){try{const actor=req.headers.get('oai-authenticated-user-id');if(!actor||!await env.DB.prepare('SELECT 1 FROM student_accounts WHERE actor=?').bind(actor).first())return respond({error:'Cần đăng nhập và đăng ký hồ sơ sinh viên.'},403);return await api(req,env.DB)}catch{return respond({error:'Chưa tải được danh sách nhóm. Vui lòng thử lại.'},503)}}
 if((path==='/'||path==='/index.html')&&['GET','HEAD'].includes(req.method))return new Response(req.method==='HEAD'?null:SITE_HTML,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-cache'}});
 return new Response('Không tìm thấy trang',{status:404});
}};
