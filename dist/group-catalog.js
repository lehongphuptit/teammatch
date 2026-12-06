// Mỗi chủ đề có một nhánh đề tài ứng với từng hướng làm bài.
const projectTopics = [
  ['Thư viện', 'mượn và trả sách'],
  ['Ký túc xá', 'đăng ký phòng ký túc xá'],
  ['Câu lạc bộ', 'tuyển thành viên câu lạc bộ'],
  ['Học liệu', 'chia sẻ tài liệu ôn thi'],
  ['Xe buýt', 'tra cứu chuyến xe buýt đến trường'],
  ['Căng tin', 'đặt suất ăn tại căng tin'],
  ['Gia sư', 'đăng ký học cùng gia sư sinh viên'],
  ['Sự kiện', 'đăng ký tham gia sự kiện'],
  ['Thực tập', 'tìm và nộp hồ sơ thực tập'],
  ['Phòng học', 'đặt phòng tự học']
];
const projectApproaches = [
  ['Khảo sát thói quen', 'Phỏng vấn người dùng về', 'Lập bản đồ trải nghiệm', 'Đề xuất cách rút ngắn quy trình', 'Thiết kế bản mẫu cho', 'Thử nghiệm giao diện hỗ trợ', 'Tìm rào cản tiếp cận khi', 'So sánh hai phương án', 'Đánh giá mức hài lòng khi', 'Tổ chức buổi đồng thiết kế về'],
  ['Thiết kế giao diện di động cho việc', 'Làm trang hướng dẫn', 'Xây biểu mẫu phục vụ việc', 'Thiết kế trang quản trị cho quy trình', 'Xây hệ thống gửi nhắc lịch cho việc', 'Phát triển API cho quy trình', 'Xây trang thống kê về việc', 'Kiểm thử khả năng tiếp cận của website hỗ trợ', 'Tối ưu tốc độ trang web hỗ trợ', 'Làm công cụ tiếp nhận phản hồi về việc'],
  ['Mô hình hóa dữ liệu cho việc', 'Chuẩn hóa lược đồ dữ liệu về việc', 'Xây bộ truy vấn thống kê cho việc', 'Thiết kế phân quyền dữ liệu cho việc', 'Kiểm tra toàn vẹn dữ liệu trong quy trình', 'Tối ưu chỉ mục cho hệ thống', 'Thiết kế lịch sử thay đổi dữ liệu cho việc', 'Viết giao dịch xử lý đồng thời cho việc', 'Thiết kế kho dữ liệu phân tích việc', 'Xây bộ kiểm thử dữ liệu cho quy trình']
];
const teamNames = ['Cánh Diều','Đom Đóm','Chân Trời','Sao Mai','Mầm Xanh','La Bàn','Hải Đăng','Đường Chân Trời','Bình Minh','Tia Chớp'];
const studentNames = ['An Nhiên','Trung Kiên','Minh Hà','Khánh Linh','Đức Anh','Tuệ Minh','Phương Vy','Hải Đăng','Ngọc Anh','Thảo My','Thanh Tùng','Hà Phương','Nhật Anh','Hoàng Long','Mai Hương','Quỳnh Anh','Bảo Châu'];
function additionalGroups(course){
  return Array.from({length:97},(_,i)=>{
    const topic=projectTopics[i%10], approach=Math.floor(i/10);
    const base=groups[i%groups.length];
    const size=2+(i%3);
    const firstSkill=(approach+course+i%10)%skills.length;
    const firstSlot=(i+approach)%slots.length;
    return {...base,id:'sample-'+(i+4),name:teamNames[approach]+' · '+topic[0],
      desc:projectApproaches[course][approach]+' '+topic[1]+'.',
      people:Array.from({length:size},(_,j)=>studentNames[(3*i+j)%studentNames.length]),
      max:size+1+(i%2),need:[skills[firstSkill],skills[(firstSkill+1+i%4)%skills.length]],
      times:[slots[firstSlot],slots[(firstSlot+1+approach%3)%slots.length]],
      goal:goals[(i+approach)%goals.length],style:styles[(i+course)%styles.length]};
  });
}
let catalogPage=0;
function catalog(list){
  if(!list.length)return '';
  const size=9,pages=Math.ceil(list.length/size);
  catalogPage=Math.min(catalogPage,pages-1);
  const start=catalogPage*size;
  const previous=btn('Trang trước','prevCatalog',false,catalogPage===0?'disabled':'');
  const next=btn('Trang sau','nextCatalog',false,catalogPage+1===pages?'disabled':'');
  return '<section id="catalog" tabindex="-1"><div class="secthead"><div><h2>Danh sách nhóm</h2><p>'+list.length+' nhóm theo lựa chọn hiện tại · '+esc(courses[user().course][1])+'</p></div></div><div class="cards">'+list.slice(start,start+size).map(card).join('')+'</div><div class="actions">'+previous+'<span aria-live="polite">Trang '+(catalogPage+1)+' / '+pages+'</span>'+next+'</div></section>';
}
