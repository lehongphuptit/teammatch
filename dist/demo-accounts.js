// Demo accounts stay in this browser. Each tab keeps its own signed-in session.
const demoPrefix = 'teammatch.pages.account.';
const demoSessionKey = 'teammatch.pages.session';
function enterDemoAccount(account) {
  db.current = 'pages-' + account.code;
  profile().name = account.name;
  session = {passwordLogin:true, account:{student_code:account.code, display_name:account.name}};
}
function resumeDemoAccount() {
  const code = sessionStorage.getItem(demoSessionKey);
  const raw = code && localStorage.getItem(demoPrefix + code);
  if (raw) enterDemoAccount(JSON.parse(raw));
}
async function passwordVerifier(password, salt) {
  const key = await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:Uint8Array.from(salt),iterations:600000},key,256);
  return Array.from(new Uint8Array(bits)).join('.');
}
async function demoAuthenticate(data, create) {
  const code = String(data.get('code')||'').trim().toUpperCase();
  const password = data.get('password')||'';
  const name = String(data.get('name')||'').trim();
  if (!/^[A-Z0-9_-]{2,24}$/.test(code)) throw Error('Mã sinh viên cần 2–24 ký tự gồm chữ, số, dấu gạch ngang hoặc gạch dưới.');
  if (password.length<8 || password.length>128) throw Error('Mật khẩu cần từ 8 đến 128 ký tự.');
  const key = demoPrefix + code;
  async function authenticate() {
    let account = JSON.parse(localStorage.getItem(key)||'null');
    if (create) {
      if (!name || name.length>60) throw Error('Nhập tên hiển thị từ 1 đến 60 ký tự.');
      if (account) throw Error('Mã sinh viên này đã được đăng ký trên trình duyệt.');
      const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
      account = {code,name,salt,verifier:await passwordVerifier(password,salt)};
      localStorage.setItem(key,JSON.stringify(account));
    } else if (!account || account.verifier !== await passwordVerifier(password,account.salt)) {
      throw Error('Mã sinh viên hoặc mật khẩu chưa đúng.');
    }
    sessionStorage.setItem(demoSessionKey,code);
    enterDemoAccount(account);
    store();
    registering=false;
    render();
  }
  if(navigator.locks) return navigator.locks.request(key,authenticate);
  return authenticate();
}
function demoLogout() {
  sessionStorage.removeItem(demoSessionKey);
  location.replace(new URL('./',location.href).href);
}

