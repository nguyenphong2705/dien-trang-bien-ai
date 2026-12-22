# Kiến trúc đồ họa

GameCanvas3D dùng Three.js, camera trực giao, mesh procedural và material dùng chung theo màu. engine/visualProfile.ts ánh xạ rankLevel vào 6 bảng màu và 4 mốc Level. Renderer nhận rankLevel, cấp công trình, dựng hình nhà chính, mái, tháp, chợ, lò rèn và pháo đài. Các hình học được giải phóng khi dựng lại và khi đóng cảnh.

Chưa có factory độc lập, terrain seed/chunk, instancing, LOD, chất lượng tự động, minimap, môi trường hoặc đo hiệu năng. Renderer vẫn rebuild toàn bộ nhóm động khi signature đổi; cần tách nhóm và tái sử dụng geometry trước khi mở rộng bản đồ.
