let session=null,sessionError='';
const signIn='<a class="btn primary" target="_top" href="/signin-with-chatgpt?return_to=%2F">Đăng nhập bằng ChatGPT</a>';
const signOut='<a class="btn" target="_top" href="/signout-with-chatgpt?return_to=%2F">Đăng xuất</a>';
async function loadSession(){
 sessionError='';
 try{
  const res=await fetch('/api/account',{cache:'no-store'});
  if(!res.ok)throw Error();
  session=await res.json();
  if(session.account){db.current='sites-'+session.actor;profile().name=session.account.display_name;store()}
 }catch{sessionError='Chưa kết nối được với hệ thống tài khoản.'}
 render();
}
function gate(){
 if(pagesSite){if(session?.account)return false;passwordScreen();return true}
 if(offlineGroups){$('#nav').innerHTML='';$('#account').style.display='none';$('#main').innerHTML=heading('TeamMatch','Tài khoản sinh viên','Đăng nhập hoặc đăng ký trên máy chủ TeamMatch.')+'<a class="btn primary" href="http://127.0.0.1:43921/">Mở TeamMatch</a>';return true}if(session?.account)return false;if(session?.passwordLogin){passwordScreen();return true}
 $('#nav').innerHTML='';$('#account').hidden=true;$('#account').style.display='none';
 const text=sessionError||(!session?'Đang kiểm tra tài khoản…':session.signedIn?'Bạn đã đăng nhập bằng ChatGPT. Đăng ký hồ sơ sinh viên để tham gia học phần.':'Đăng nhập bằng ChatGPT để mở TeamMatch. Nếu đây là lần đầu, bạn sẽ được đăng ký hồ sơ sinh viên.');
 const controls=sessionError?btn('Thử lại','loadsession'):!session?'':session.signedIn?form('register',input('Tên hiển thị','name')+'<label>Mã sinh viên<input required name="code" maxlength="24" minlength="2"></label>','Đăng ký tài khoản')+signOut:signIn;
 $('#main').innerHTML=heading('TeamMatch',session?.signedIn?'Đăng ký tài khoản sinh viên':'Đăng nhập TeamMatch',text)+'<section class="panel" style="max-width:520px">'+controls+'</section>';
 return true;
}
function accountDetails(){
 modal('Tài khoản sinh viên','<h3>'+esc(session.account.display_name)+'</h3><p>Mã sinh viên · '+esc(session.account.student_code)+'</p><div class="actions">'+btn('Chỉnh hồ sơ học tập','profile')+(session.passwordLogin?btn('Đăng xuất','signOff'):signOut)+'</div>');
}
async function register(f,data){
 const button=f.querySelector('button');button.disabled=true;
 try{
  const res=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:data.get('name').trim(),code:data.get('code').trim().toUpperCase()})});
  const result=await res.json();if(!res.ok)throw Error(result.error);
  await loadSession();
 }catch(e){modalError(f,e.message||'Chưa đăng ký được tài khoản.');button.disabled=false}
}
