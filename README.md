# Điền Trang An Yên

## Chạy dự án

1. Cài Node.js và PostgreSQL. Sao chép `.env.example` thành `.env.local`.
2. Tạo cơ sở dữ liệu PostgreSQL rỗng, điền `DATABASE_URL` vào `.env.local`. Bảng lưu trò chơi được tạo tự động khi đăng nhập.
3. Tạo OAuth client loại Web application trong Google Cloud Console. Thêm URI chuyển hướng `http://localhost:3000/api/auth/callback/google`, điền `AUTH_GOOGLE_ID` và `AUTH_GOOGLE_SECRET` vào `.env.local`. Với ứng dụng OAuth ở chế độ thử nghiệm, thêm tài khoản Google vào danh sách test users.
4. Tạo `AUTH_SECRET` ngẫu nhiên bằng `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
5. Chạy `npm install`, sau đó `npm run dev`; mở http://localhost:3000. Khởi động lại máy chủ sau khi thay đổi biến môi trường.

Có thể dùng PostgreSQL qua Docker: tạo tệp `.env` chứa `POSTGRES_PASSWORD=<mật khẩu riêng>`, chạy `docker compose up -d`, và đặt cùng mật khẩu trong `DATABASE_URL` của `.env.local`. Không đưa tệp chứa bí mật lên Git.

Trò chơi tự lưu vào PostgreSQL mỗi 5 giây sau khi tải bản lưu của tài khoản; khi kết nối lỗi, giao diện báo lỗi và thử lại. Có bản sao dự phòng trên trình duyệt. Mỗi ngày trong game dài 60 phút thực; đồng hồ tính thời gian kể cả khi đóng trò chơi.
