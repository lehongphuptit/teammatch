import {randomBytes,randomUUID,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
const hashPassword=promisify(scrypt);
const digest=s=>createHash('sha256').update(s).digest('hex');
const cookie=(req,key)=>String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(key+'='))?.slice(key.length+1)||'';
const setCookie=(token,age)=>'tm_session='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(process.env.TEAMMATCH_PUBLIC_ORIGIN?'; Secure':'');
export function passwords(db){
 db.exec('CREATE TABLE IF NOT EXISTS credentials(actor TEXT PRIMARY KEY,salt TEXT NOT NULL,hash TEXT NOT NULL); CREATE TABLE IF NOT EXISTS login_sessions(token TEXT PRIMARY KEY,actor TEXT NOT NULL,expires INTEGER NOT NULL)');
 const failures=new Map();
 const actor=req=>db.prepare('SELECT actor FROM login_sessions WHERE token=? AND expires>?').get(digest(cookie(req,'tm_session')),Date.now())?.actor;
 async function handle(req,res,path,origin){
  const send=(status,data,headers={})=>res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store',...headers}).end(JSON.stringify(data));
  if(req.method!=='POST'||req.headers.origin&&req.headers.origin!==origin||!req.headers['content-type']?.startsWith('application/json'))return send(403,{error:'Yêu cầu không hợp lệ.'});
  if(path==='/auth/logout'){db.prepare('DELETE FROM login_sessions WHERE token=?').run(digest(cookie(req,'tm_session')));return send(200,{}, {'Set-Cookie':setCookie('',0)})}
  if(!['/auth/login','/auth/register'].includes(path))return send(404,{});
  let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>4096)return send(413,{error:'Dữ liệu quá dài.'})}
  let p;try{p=JSON.parse(raw)}catch{return send(400,{error:'Dữ liệu không hợp lệ.'})}
  const code=String(p?.code||'').trim().toUpperCase(),pw=p?.password;
  if(!/^[A-Z0-9_-]{2,24}$/.test(code)||typeof pw!=='string'||pw.length<8||pw.length>128)return send(400,{error:'Kiểm tra mã sinh viên và mật khẩu (8–128 ký tự).'});
  const old=db.prepare('SELECT a.actor,c.hash,c.salt FROM student_accounts a LEFT JOIN credentials c ON c.actor=a.actor WHERE student_code=?').get(code);
  let id;
  if(path==='/auth/register'){
   const name=String(p.name||'').trim();if(!name||name.length>60)return send(400,{error:'Nhập tên từ 1 đến 60 ký tự.'});
   if(old&&(old.hash||cookie(req,'tm_demo')!==old.actor))return send(409,{error:'Mã sinh viên đã được đăng ký. Nếu chuyển tài khoản cũ, hãy dùng trình duyệt đã đăng ký mã này.'});
   id=old?.actor||randomUUID();const salt=randomBytes(16).toString('hex'),hash=(await hashPassword(pw,salt,64)).toString('hex');
   db.exec('BEGIN');try{if(!old)db.prepare('INSERT INTO student_accounts(actor,student_code,display_name) VALUES(?,?,?)').run(id,code,name);db.prepare('INSERT INTO credentials VALUES(?,?,?)').run(id,salt,hash);db.exec('COMMIT')}catch{db.exec('ROLLBACK');return send(409,{error:'Tài khoản đã được đăng ký.'})}
  }else{
   const key=req.socket.remoteAddress+':'+code,hit=failures.get(key);
   if(hit?.until>Date.now()&&hit.count>=8)return send(429,{error:'Hãy thử lại sau 5 phút.'});
   const hash=await hashPassword(pw,old?.salt||'teammatch-missing-account',64);
   if(!old?.hash||!timingSafeEqual(hash,Buffer.from(old.hash,'hex'))){failures.set(key,{count:(hit?.until>Date.now()?hit.count:0)+1,until:Date.now()+300000});return send(401,{error:'Mã sinh viên hoặc mật khẩu chưa đúng.'})}
   failures.delete(key);id=old.actor;
  }
  const token=randomBytes(32).toString('hex');db.prepare('DELETE FROM login_sessions WHERE expires<=?').run(Date.now());db.prepare('INSERT INTO login_sessions VALUES(?,?,?)').run(digest(token),id,Date.now()+7*86400000);
  send(200,{}, {'Set-Cookie':[setCookie(token,604800),'tm_demo=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict']});
 }
 return {actor,handle};
}
