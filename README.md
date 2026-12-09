# Giải Mã Bộ Não Máy Tính — Bộ môn Khoa học Máy tính (NTTU)

Web App tương tác trực quan phục vụ học sinh THPT tìm hiểu ngành **Khoa học Máy tính (Computer Science)** trong Ngày hội STEM – Khoa CNTT, Trường ĐH Nguyễn Tất Thành.

## 1. Cách mở nhanh (100% Offline)
- **Cách 1 (Không cần cài đặt gì):** Nhấp đúp trực tiếp file `index.html` để mở bằng Chrome / Edge.
- **Cách 2 (Chạy máy chủ LAN để chia sẻ cho điện thoại/tablet khác trong gian hàng):** Nhấp đúp `chay_web_lab.bat` hoặc chạy:
  ```bash
  python server.py 8088 --open
  ```

## 2. Cấu trúc 2 Phân khu & Kịch bản dẫn dắt 30 giây tại gian hàng

### 🎮 Tab 1: Trò chơi Thuật toán (*“Cách máy tính giải bài toán nhanh nhất”*)
1. **Đua Tìm Đường (`A*` vs `BFS / Dijkstra`):**
   - *Cho học sinh làm:* Vẽ tường chắn hoặc vùng kẹt xe, bấm Chạy.
   - *Câu chốt:* A* luôn có “la bàn” hướng thẳng đích nên quét ít ô hơn hẳn BFS và biết né kẹt xe như Google Maps / Grab.
2. **100 Rương Kho Báu (`Binary Search`):**
   - *Cho học sinh làm:* Thử tìm 1 rương trong 100 rương với chỉ 7 chìa khóa → bật **Chiến thuật Chia Đôi**.
   - *Câu chốt:* Mỗi lần chọn đúng rương chính giữa là loại ngay 50% sai sót — tìm 100 rương chỉ tối đa 7 bước, tìm 8 tỷ người cũng chỉ cần 33 bước!
3. **Đấu Trường Sắp Xếp (`Bubble Sort` vs `Quick Sort`):**
   - *Cho học sinh làm:* Bấm **Đua 2 Thuật Toán** để nghe & thấy Quick Sort về đích gấp nhiều lần, hoặc tự tay sắp 8 thanh năng lượng.
   - *Câu chốt:* Sức mạnh của chia để trị giúp Shopee, TikTok sắp xếp hàng triệu dữ liệu trong tích tắc.

### 🔬 Tab 2: Mô phỏng Hệ thống Máy tính (*“Mở hộp đen từ 0/1 đến CPU”*)
1. **Từ 0 & 1 Đến Ảnh, Tên Em & 16 Triệu Màu:**
   - *Cho học sinh làm:* Bấm bật/tắt lưới `0/1` để vẽ Pixel Art, gõ tên để xem 8 bóng đèn LED ASCII, hoặc gạt từng bit pha 16.777.216 màu RGB.
   - *Câu chốt:* Mọi hình ảnh, văn bản và video đều được ghép từ hai trạng thái Tắt (`0`) – Bật (`1`).
2. **X-Quang CPU & Cổng Logic:**
   - *Cho học sinh làm:* Chọn phép tính `3 + 5`, bấm từng bước để xem tín hiệu chạy từ `INPUT → RAM → BUS → CPU (CU/ALU) → OUTPUT`, và gạt công tắc cổng `AND / OR / XOR / Half-Adder`.
   - *Câu chốt:* Hàng tỷ công tắc logic siêu nhỏ phối hợp nhịp nhàng tạo nên bộ não của máy tính.
3. **Quầy Trà Sữa Đa Nhiệm (OS Round-Robin):**
   - *Cho học sinh làm:* Kéo thanh **Xung nhịp** từ `2 Hz` (thấy CPU đổi từng lượt) lên `45 Hz` (cả Nghe nhạc, Game, Chat chạy mượt như thật).
   - *Câu chốt:* Hệ điều hành chia nhỏ thời gian CPU nhanh đến mức mắt người tưởng mọi ứng dụng đang chạy song song.
