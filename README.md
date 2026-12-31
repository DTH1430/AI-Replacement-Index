# AI Replacement Index

Ứng dụng React và Express phân tích rủi ro tự động hóa từ CV tiếng Việt. Điểm từ 0 đến 100 là ước tính của Gemini, không biểu thị xác suất mất việc đã được kiểm định. Có thể dùng **Thử với CV mẫu** mà không cần khóa API.

## Cách tính điểm và nhận xét

Gemini cho điểm từng kỹ năng từ 0 đến 100. Điểm gốc là trung bình cộng của các điểm kỹ năng. Mở **Cách tính điểm** để xem phép tính của CV hiện tại. Các lần phân tích khác nhau có thể chọn kỹ năng hoặc cho điểm khác nhau.

### Phân bổ thời gian

Nếu CV ghi rõ phần trăm thời gian cho từng nhóm (ví dụ “Soạn bài 40% thời gian, giảng dạy 60%”), Gemini ghép mỗi nhóm với một tỷ lệ trong văn bản ngay trong lần phân tích CV. Máy chủ đối chiếu từng vị trí, kiểm tra đủ nhóm, không dùng lại cùng một vị trí và yêu cầu tổng đúng 100%. Nếu thiếu, mơ hồ hoặc sai tổng, ứng dụng chia đều và dùng trung bình cộng chính xác. Các tỷ lệ hiển thị có độ chính xác 0,1%.

Kéo thanh trượt hoặc nhập phần trăm thời gian cho từng nhóm trong một tuần điển hình. Khóa nhóm đã chỉnh đúng để giữ nguyên tỷ lệ đó. Phần còn lại được phân bổ theo tỷ lệ hiện có giữa các nhóm chưa khóa, hoặc chia đều nếu các nhóm đó đều bằng 0. Tổng luôn bằng 100%. **Chia đều** khôi phục điểm gốc. **Theo CV** khôi phục tỷ lệ đã nhận diện nếu có. Cả hai thao tác đều bỏ khóa.

Điểm theo thời gian bằng tổng các tích giữa điểm nhóm và tỷ lệ thời gian của nhóm. Chỉ làm tròn kết quả cuối cùng đến số nguyên gần nhất, với 0,5 làm tròn lên. Chẳng hạn, nếu công việc 80 điểm chiếm 25% và công việc 20 điểm chiếm 75%, điểm mới là 35/100.

Trình duyệt cập nhật điểm, nhãn rủi ro, ảnh và liên kết thách đấu mà không gọi lại Gemini. Nhận xét và lộ trình giữ nguyên. Khi phân tích CV mới để so sánh, ứng dụng ghi nhận điểm đang hiển thị của CV cũ và xác định lại tỷ lệ từ CV mới. Tỷ lệ đã chỉnh chỉ tồn tại trong phiên xem kết quả.

Để giảm dao động, Gemini nhóm các tác vụ theo đầu ra, chấm điểm trước khi viết nhận xét và dùng chung tiêu chí về mức độ tự chủ của AI. Với `gemini-3-flash-preview`, máy chủ đặt `temperature` bằng 0 và `seed` bằng 42. Mỗi lần gửi CV thật đều gọi API mới. Cấu hình này không bảo đảm kết quả giống hệt nhau khi thay đổi mô hình hoặc khi nhà cung cấp cập nhật dịch vụ.

Một yêu cầu Gemini trả về cả ba giọng nhận xét và một lộ trình chung. Đổi giọng trên trang kết quả cũng cập nhật nội dung ảnh chia sẻ và không gọi lại API. Các tiêu đề lộ trình được chọn từ danh sách tiếng Việt, còn phần mô tả được viết riêng theo CV. Trong lúc chờ, bộ đếm hiển thị thời gian thực tế kể từ lúc gửi.

## Chạy trên máy

Dùng Node.js 22.13 trở lên và npm. Tạo `.env.local` theo `.env.example` nếu chưa có rồi đặt `GEMINI_API_KEY` ở đó. Không thêm tiền tố `VITE_` cho biến này.

```sh
npm ci
npm run dev
```

Mở [trang chạy thử](http://localhost:3000). Khi phát triển, Vite phục vụ cùng API với bản chạy thật. Khởi động lại sau khi đổi cấu hình.

## Kiểm thử và triển khai

```sh
npm run lint
npm test
npm run build
npm start
```

`npm run lint` kiểm tra kiểu TypeScript. Bộ test dùng phản hồi giả lập và không tiêu tốn hạn mức Gemini. Lệnh `npm start` chạy Express, phục vụ thư mục `dist` và `POST /api/analyze` trên cổng `PORT` (mặc định 3000). Cần môi trường chạy Node hoặc chuyển tiếp đường dẫn API tới máy chủ Express nếu dùng dịch vụ lưu trữ tĩnh. Đặt khóa ở biến môi trường máy chủ. Nếu khóa từng xuất hiện trong bản build đã phát hành, hãy thay khóa.

Giới hạn mặc định là 6 yêu cầu mỗi phút cho một IP trên một tiến trình. Khi đặt sau reverse proxy hoặc chạy nhiều bản sao, cấu hình giới hạn theo IP tại cổng vào và xác định rõ proxy tin cậy để tránh tính chung hạn mức. Máy chủ không tin cậy tùy ý header chuyển tiếp IP.

## Dữ liệu và chia sẻ

- Trình duyệt đọc PDF có văn bản hoặc TXT tối đa 5 MB. Người dùng có thể sửa tối đa 24.000 ký tự trước khi gửi văn bản và giọng điệu cho API. PDF dạng ảnh cần chuyển thành văn bản trước.
- API gửi nội dung đến Gemini. Mã ứng dụng không ghi CV vào cơ sở dữ liệu hay nhật ký. Khi triển khai, tránh ghi nội dung yêu cầu ở proxy và hệ thống theo dõi lỗi.
- CV mẫu dùng kết quả cố định. Chỉnh sửa nội dung mẫu sẽ dùng API như CV thường. So sánh hai lần chấm CV thật trong cùng phiên bằng nút **Cập nhật CV và so sánh**. Tải lại trang hoặc chọn **Thử CV khác** để xóa kết quả trong ứng dụng.
- Liên kết thách đấu dùng tham số `challenge` từ 0 đến 100. Ảnh PNG 1080 × 1350 hiển thị tối đa 5 kỹ năng rủi ro cao nhất, một đoạn nhận xét và biệt danh tùy chọn. Kiểm tra trước khi chia sẻ.
