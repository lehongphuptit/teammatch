async function accountAPI(req,db){
 const actor=req.headers.get('oai-authenticated-user-id');
 if(!actor)return req.method==='GET'?respond({signedIn:false}):respond({error:'Cần đăng nhập bằng ChatGPT.'},401);
 const lookup=()=>db.prepare('SELECT student_code,display_name FROM student_accounts WHERE actor=?').bind(actor).first();
 if(req.method==='GET')return respond({signedIn:true,actor,account:await lookup()});
 if(req.method!=='POST')return respond({error:'Phương thức không hợp lệ.'},405);
 if(!req.headers.get('content-type')?.startsWith('application/json')||(req.headers.has('origin')&&req.headers.get('origin')!==new URL(req.url).origin))return respond({error:'Yêu cầu không hợp lệ.'},403);
 let p;try{p=await req.json()}catch{return respond({error:'Dữ liệu không hợp lệ.'},400)}
 if(typeof p?.name!=='string'||!p.name.trim()||p.name.length>60||typeof p.code!=='string'||!/^[A-Z0-9_-]{2,24}$/.test(p.code))return respond({error:'Nhập tên tối đa 60 ký tự và mã sinh viên gồm 2–24 chữ, số hoặc dấu gạch.'},400);
 const result=await db.prepare('INSERT OR IGNORE INTO student_accounts(actor,student_code,display_name) VALUES(?,?,?)').bind(actor,p.code,p.name.trim()).run();
 if(!result.meta.changes&&!(await lookup()))return respond({error:'Mã sinh viên này đã được đăng ký.'},409);
 return respond({signedIn:true,actor,account:await lookup()});
}
