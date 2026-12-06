const rules=['Trùng ít nhất một buổi rảnh','Cần kỹ năng tôi có','Cùng mục tiêu điểm'];
function eligibility(g){
 const f=fit(g),ok=[f.matching.length>0,f.needed.length>0,g.goal===profile().goal];
 return (cls().rules||[]).every(r=>ok[rules.indexOf(r)]);
}
function reasons(g){
 const f=fit(g),p=profile();
 return '<p class="matchNotes">'+esc([f.matching.length?overlaps(g).map(x=>'Trùng '+x.duration+' phút · '+dayLabel(x.slot)+' '+x.start+'–'+x.end).join('; '):'Lệch lịch rảnh',f.needed.length?'Cần '+f.needed.join(', '):'Cần kỹ năng khác',g.goal===p.goal?'Cùng mục tiêu '+g.goal:'Mục tiêu nhóm '+g.goal+' (bạn '+p.goal+')'].join(' · '))+'</p>';
}
function savedGroups(){return cls().saved??=[]}
function saveGroup(id){
 const list=savedGroups(),idx=list.indexOf(id);
 if(idx>=0)list.splice(idx,1);else if(list.length<3)list.push(id);else{say('Bạn đã lưu 3 nhóm. Bỏ chọn một nhóm để thay thế.');return}
 store();render();
}
function compareGroups(){
 const list=savedGroups().map(id=>allGroups().find(g=>g.id===id)).filter(Boolean);
 if(!list.length){say('Bấm Lưu so sánh trên thẻ nhóm để chọn tối đa 3 nhóm.');return}
 const rows=[['Lịch họp',g=>g.times.map(s=>dayLabel(s)+' '+slotRange(g,s).join('–')).join(', ')],['Kỹ năng cần',g=>g.need.join(', ')],['Mục tiêu điểm',g=>g.goal],['Chỗ trống',g=>g.max-g.people.length],['Phù hợp',g=>fit(g).score+'%']];
 modal('So sánh nhóm','<div style="overflow:auto"><table class="compareTable"><thead><tr><th>Tiêu chí</th>'+list.map(g=>'<th>'+esc(g.name)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([label,value])=>'<tr><th>'+label+'</th>'+list.map(g=>'<td>'+esc(value(g))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><div class="actions">'+list.map(g=>btn('Bỏ '+esc(g.name),'unsave',false,'data-id="'+g.id+'"')).join('')+'</div>');
}
function personalTasks(g){
 const name=g.myName||profile().name, tasks=cls().tasks.filter(t=>t.owner===name).sort((a,b)=>(a.status==='Hoàn thành')-(b.status==='Hoàn thành')||(a.due||'9999').localeCompare(b.due||'9999'));
 return '<section class="panel" style="margin:16px 0"><h2>Việc của tôi</h2>'+(tasks.length?tasks.map(t=>'<div class="task row"><div><b>'+esc(t.name)+'</b><div class="muted">'+(t.due?'Hạn '+esc(t.due):'Chưa đặt hạn')+'</div></div><select aria-label="Trạng thái '+esc(t.name)+'" data-task="'+esc(t.id)+'">'+options(taskStates,t.status)+'</select></div>').join(''):'<p>Bạn chưa được giao công việc.</p>')+'</section>';
}
let registering=false;
function passwordScreen(){
 $('#account').style.display='none';$('#nav').innerHTML='';
 const name=registering?'<label>Tên hiển thị<input name="name" required maxlength="60" autocomplete="name"></label>':'';
 const repeat=registering?'<label>Nhập lại mật khẩu<input name="repeat" type="password" required autocomplete="new-password"></label>':'';
 const title=registering?'Đăng ký':'Đăng nhập';
 $('#main').innerHTML='<div class="authLayout"><aside class="authPhoto"><img src="'+(pagesSite?'./dist/hero.jpg':'hero.jpg')+'" alt="Sinh viên cùng làm bài tập lớn"><h2>Tìm đồng đội cho bài tập lớn.</h2></aside><div class="authForm">'+heading('TeamMatch',title,pagesSite?'Tài khoản demo được lưu trên trình duyệt này. Hãy dùng mã và mật khẩu dành riêng cho demo.':registering?'Tạo tài khoản sinh viên để tìm nhóm học tập.':'Nhập mã sinh viên và mật khẩu để vào không gian học tập.')+'<section class="panel" style="max-width:460px">'+form('password',name+'<label>Mã sinh viên<input required name="code" minlength="2" maxlength="24" autocomplete="username"></label><label>Mật khẩu<input required type="password" name="password" minlength="8" maxlength="128" autocomplete="'+(registering?'new-password':'current-password')+'"></label>'+repeat,title)+'<div class="actions">'+btn(registering?'Đã có tài khoản? Đăng nhập':'Chưa có tài khoản? Đăng ký','switchAuth')+'</div></section></div></div>';
}
async function passwordSubmit(f,data){
 if(registering&&data.get('password')!==data.get('repeat')){modalError(f,'Hai mật khẩu chưa trùng nhau.');return}
 const b=f.querySelector('button');b.disabled=true;
 try{if(pagesSite){await demoAuthenticate(data,registering);return}const r=await fetch('/auth/'+(registering?'register':'login'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(data))});const result=await r.json();if(!r.ok)throw Error(result.error);await loadSession()}catch(e){modalError(f,e.message)}finally{b.disabled=false}
}
async function signOff(){
 if(pagesSite){demoLogout();return}
 try{const r=await fetch('/auth/logout',{method:'POST',headers:{'Content-Type':'application/json'}});if(!r.ok)throw Error();location.replace('/')}catch{say('Chưa đăng xuất được. Hãy thử lại.')}
}
