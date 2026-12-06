# TeamMatch

Ứng dụng ghép nhóm bài tập lớn theo kỹ năng và lịch rảnh. Sinh viên có thể đăng ký, tìm hoặc tạo nhóm, duyệt thành viên, bình chọn lịch họp và theo dõi phân công.

## Chạy trên máy

Cài Node.js 24 trở lên. Trong thư mục dự án, chạy:

```sh
node build.mjs
node local-server.mjs
```

Mở http://127.0.0.1:43921/ trong trình duyệt và đăng ký tài khoản. Máy chủ tạo cơ sở dữ liệu SQLite trên máy ở lần chạy đầu tiên. Sau khi sửa giao diện hoặc mã máy chủ, chạy lại lệnh build và khởi động lại máy chủ.

## Mã nguồn

- `dist/` chứa HTML, CSS, JavaScript giao diện và ảnh.
- `worker.mjs`, `team-operations.mjs`, `collaboration-api.mjs` xử lý học phần và hoạt động nhóm.
- `local-server.mjs` và `password-auth.mjs` chạy máy chủ cục bộ và xác thực tài khoản.
- `drizzle/` chứa các bước tạo cơ sở dữ liệu và danh sách nhóm khởi tạo.
