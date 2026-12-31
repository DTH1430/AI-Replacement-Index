import { buildAnalysis, type Tone, type Analysis } from './analysis';

export const sample = `Chuyên viên phân tích dữ liệu • 3 năm kinh nghiệm
Tổng hợp dữ liệu bán hàng hàng tuần bằng Excel và SQL, tự động hóa kiểm tra dữ liệu với Python. Xây dựng dashboard Power BI, trao đổi với các phòng ban để xác định chỉ số và trình bày khuyến nghị cho quản lý.`;

export function demoAnalysis(tone: Tone): Analysis {
  return buildAnalysis({
    verdicts: {
      gentle: 'Khả năng đặt câu hỏi đúng cho từng phòng ban là lợi thế của bạn. Hãy thử dùng AI cho một phần báo cáo tuần để dành thêm thời gian trao đổi với họ.',
      direct: 'Báo cáo tuần là phần dễ tự động hóa nhất. Hãy ưu tiên chọn chỉ số và giải thích các biến động.',
      roast: 'Bảng tính của bạn sắp có đồng nghiệp làm ca đêm miễn phí. Hãy giải thích vì sao doanh thu giảm trước khi sếp hỏi.',
    },
    skillsAnalysis: [
      { name: 'Excel', obsolescenceScore: 86, reasoning: 'Tổng hợp dữ liệu theo mẫu hàng tuần dễ tự động hóa. Bạn cần kiểm tra những dòng thiếu và sai định dạng.' },
      { name: 'SQL', obsolescenceScore: 74, reasoning: 'AI viết nhanh truy vấn cơ bản. Kiểm chứng cách nối bảng và phát hiện đếm trùng vẫn cần hiểu dữ liệu.' },
      { name: 'Power BI', obsolescenceScore: 63, reasoning: 'AI có thể dựng biểu đồ từ dữ liệu có sẵn. Chọn chỉ số phù hợp cho từng phòng ban cần kinh nghiệm.' },
      { name: 'Python', obsolescenceScore: 55, reasoning: 'AI tạo được đoạn mã kiểm tra dữ liệu nhưng bạn cần xác định các trường hợp ngoại lệ trong thực tế.' },
      { name: 'Tư vấn nghiệp vụ', obsolescenceScore: 26, reasoning: 'Để thống nhất cách đo hiệu quả giữa các phòng ban, bạn cần hiểu lợi ích và mục tiêu của từng nhóm.' },
    ],
    roadmap: [
      { title: 'Tự động hóa tác vụ lặp lại', description: 'Chọn báo cáo bán hàng tuần. Ghi lại thời gian xử lý, tự động hóa bước tổng hợp và đối chiếu 4 tuần dữ liệu.' },
      { title: 'Kiểm tra chất lượng dữ liệu', description: 'Viết 5 phép kiểm tra bằng SQL hoặc Python để phát hiện số liệu thiếu, trùng và sai lệch trước khi cập nhật Power BI.' },
      { title: 'Đo tác động thực tế', description: 'Cùng bộ phận kinh doanh thử một đề xuất từ báo cáo. Sau 2 tuần, trình bày tác động bằng một chỉ số đã thống nhất.' },
    ],
  }, tone);
}
