import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { CircleHelp, X } from 'lucide-react';
import UploadSection, { type Draft } from './components/UploadSection';
import { buildAnalysis, type Analysis } from './lib/analysis';

const Results = lazy(() => import('./components/ResultSection'));

function challengeScore() {
  const value = new URLSearchParams(location.search).get('challenge');
  return value && /^(100|[1-9]?\d)$/.test(value) ? Number(value) : undefined;
}

export default function App() {
  const [report, setReport] = useState<{ data: Analysis; draft: Draft; demo: boolean }>();
  const [editing, setEditing] = useState(false);
  const [previous, setPrevious] = useState<number>();
  const [challenge, setChallenge] = useState(challengeScore);
  const help = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);
  const showResult = report && !editing;

  function reset() {
    setReport(undefined);
    setPrevious(undefined);
    setEditing(false);
    setChallenge(undefined);
    history.replaceState(null, '', location.pathname);
  }

  useEffect(() => {
    window.scrollTo(0, 0);
    if (report || document.activeElement === document.body) main.current?.focus({ preventScroll: true });
  }, [report, editing]);

  return <div className="shell">
    <header className="topbar">
      <div className="brand"><i aria-hidden="true"/> AI Replacement Index</div>
      <button className="help" onClick={() => help.current?.showModal()}><CircleHelp size={17}/> Cơ chế hoạt động</button>
    </header>
    <main ref={main} tabIndex={-1}>
      {showResult ? <Suspense fallback={<p role="status">Đang mở kết quả…</p>}>
        <Results result={report.data} demo={report.demo} previous={previous} challenge={challenge}
          tone={report.draft.tone} onTone={tone => setReport({
            ...report, draft: { ...report.draft, tone }, data: buildAnalysis(report.data, tone),
          })}
          onReset={reset} onEdit={() => setEditing(true)} />
      </Suspense> : <>
        {editing && <button className="back" onClick={() => setEditing(false)}>← Quay lại kết quả trước</button>}
        <UploadSection initial={report?.draft} challenge={challenge} onResult={(data, draft, demo) => {
          setPrevious(report && !report.demo && !demo ? report.data.probability : undefined);
          setReport({ data, draft, demo });
          setEditing(false);
        }}/>
      </>}
    </main>
    <footer><span>AI Replacement Index</span><span>Điểm số do AI ước tính, chỉ mang tính tham khảo.</span></footer>
    <dialog ref={help} aria-labelledby="guide-title">
      <button className="close" aria-label="Đóng hướng dẫn" onClick={() => help.current?.close()}><X /></button>
      <h2 id="guide-title">Cơ chế hoạt động</h2>
      <h3>01 / Đọc CV</h3>
      <p>Trình duyệt đọc PDF hoặc TXT ngay trên thiết bị. Bạn có thể sửa nội dung trước khi gửi. Khi bấm phân tích, máy chủ chuyển văn bản đến Google Gemini. Ứng dụng không lưu CV vào cơ sở dữ liệu.</p>
      <h3>02 / Ước tính rủi ro</h3>
      <p>Gemini ước tính mức độ tự động hóa của từng kỹ năng trong 12 tháng tới. Điểm tổng là trung bình cộng của tất cả điểm kỹ năng, làm tròn đến số nguyên gần nhất. Mỗi kỹ năng có trọng số như nhau, bất kể thời gian bạn dành cho nó.</p>
      <p>0–39 là an toàn, 40–79 là cảnh báo, 80–100 là nguy hiểm. Đây là ước tính tham khảo, không phải xác suất mất việc. Đổi giọng nhận xét giữ nguyên điểm. Phân tích lại có thể cho kết quả khác.</p>
      <h3>03 / Lập kế hoạch</h3>
      <p>Chọn từng kỹ năng để xem lý do, thử lộ trình 90 ngày rồi cập nhật CV và so sánh ngay trong phiên này. Tải lại trang sẽ xóa kết quả. Liên kết thách đấu chỉ chứa điểm số.</p>
      <button className="primary" onClick={() => help.current?.close()}>Đã hiểu</button>
    </dialog>
  </div>;
}
