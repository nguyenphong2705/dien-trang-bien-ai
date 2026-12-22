# Kế hoạch nâng cấp game

## Kiểm tra hiện trạng
- Next.js, React, Three.js; PostgreSQL lưu trạng thái JSON theo người chơi; lưu khách trong localStorage.
- Đã có bản đồ 14×14, ruộng, công trình, dân làng, nghề nghiệp, 6 Tier, giao thương và phòng thủ đơn giản.
- Renderer tạo nhiều mesh riêng và dựng lại nhóm động khi thay đổi; chưa đo FPS hay bộ nhớ.
- GameCloud gửi lưu mỗi 3 giây; backend chưa xác thực độc lập kinh tế hay giao dịch.

## Đã triển khai
- Hồ sơ màu sắc theo Tier và mốc Level; nhà chính và một số công trình có hình học procedural khác biệt.
- Không thay đổi schema dữ liệu hay tọa độ công trình cũ.

## Các giai đoạn còn lại
1. Terrain seed cố định, chunk, camera, chất lượng và hiệu ứng môi trường.
2. Factory công trình hoàn chỉnh, xem trước, nâng cấp có thời gian; lãnh thổ mở rộng và NPC có mục tiêu.
3. Mô phỏng kinh tế, dân cư, quân sự và các chức năng Tier 3–6.
4. UI, đo hiệu năng thực tế, kiểm thử tích hợp và tương thích Vercel.

## Migration và rủi ro
Chưa cần migration ở giai đoạn hiện tại: chỉ đọc rankLevel và level tùy chọn với mặc định là 1. Trước migration sau này cần sao lưu PostgreSQL và kiểm thử bản lưu cũ. Chưa có backend xác thực giao dịch nên không thể bảo đảm chống gian lận hoặc xung đột lưu đồng thời. Lưu ý chính sách nâng cấp hiện có theo yêu cầu trước: bốn tài nguyên và tự thêm dân/công trình; cần thiết kế lại trước khi áp dụng bộ điều kiện mới.
