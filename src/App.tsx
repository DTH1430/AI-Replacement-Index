import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { CircleHelp, X } from 'lucide-react';
import UploadSection, { type Draft } from './components/UploadSection';
import { buildAnalysis, scoreBreakdown, type Analysis } from './lib/analysis';
import { initialAllocation, timeScore, type Allocation } from './lib/timeWeights';

const Results = lazy(() => import('./components/ResultSection'));

function challengeScore() {
  const value = new URLSearchParams(location.search).get('challenge');
  return value && /^(100|[1-9]?\d)$/.test(value) ? Number(value) : undefined;
}

export default function App() {
  const [report, setReport] = useState<{ data: Analysis; draft: Draft; demo: boolean; allocation: Allocation }>();
  const [editing, setEditing] = useState(false);
  const [previous, setPrevious] = useState<number>();
  const [challenge, setChallenge] = useState(challengeScore);
  const help = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);
  const showResult = report && !editing;
  const weighted = report?.allocation.shares
    ? timeScore(report.data.skillsAnalysis, report.allocation.shares)
    : null;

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
  }, [report?.data.skillsAnalysis, editing]);

  return <div className="shell">
    <header className="topbar">
      <div className="brand"><i aria-hidden="true"/> AI Replacement Index</div>
      <button className="help" onClick={() => help.current?.showModal()}><CircleHelp size={17}/> Cơ chế hoạt động</button>
    </header>
    <main ref={main} tabIndex={-1}>
      {showResult ? <Suspense fallback={<p role="status">Đang mở kết quả…</p>}>
        <Results result={report.data} demo={report.demo} previous={previous} challenge={challenge}
          weighted={weighted} allocation={report.allocation} onAllocate={allocation => setReport({ ...report, allocation })}
          tone={report.draft.tone} onTone={tone => setReport({
            ...report, draft: { ...report.draft, tone }, data: buildAnalysis(report.data, tone),
          })}
          onReset={reset} onEdit={() => setEditing(true)} />
      </Suspense> : <>
        {editing && <button className="back" onClick={() => setEditing(false)}>← Quay lại kết quả trước</button>}
        <UploadSection initial={report?.draft} challenge={challenge} onResult={(data, draft, demo) => {
          setPrevious(report && !report.demo && !demo
            ? Math.round(weighted ?? scoreBreakdown(report.data.skillsAnalysis).score) : undefined);
          setReport({ data, draft, demo, allocation: initialAllocation(data.skillsAnalysis.length, data.cvShares) });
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
      <p>Gemini ước tính mức độ tự động hóa của từng nhóm công việc trong 12 tháng tới. Nếu CV ghi rõ tỷ lệ thời gian cho từng nhóm và tổng bằng 100%, ứng dụng dùng các tỷ lệ đó. Nếu thiếu hoặc chưa rõ, ứng dụng chia đều. Điểm là tổng điểm từng nhóm nhân với tỷ lệ thời gian tương ứng, làm tròn đến số nguyên gần nhất.</p>
      <p>Khóa các tỷ lệ bạn muốn giữ. Những nhóm chưa khóa tự cân bằng để tổng luôn bằng 100%. Bạn có thể chia đều lại bất cứ lúc nào. Việc chỉnh tỷ lệ diễn ra trên thiết bị, không gửi lại CV.</p>
      <p>0–39 là an toàn, 40–79 là cảnh báo, 80–100 là nguy hiểm. Đây là ước tính tham khảo, không phải xác suất mất việc. Đổi giọng nhận xét giữ nguyên điểm. Phân tích lại có thể cho kết quả khác.</p>
      <h3>03 / Lập kế hoạch</h3>
      <p>Chọn từng kỹ năng để xem lý do, thử lộ trình 90 ngày rồi cập nhật CV và so sánh ngay trong phiên này. Tải lại trang sẽ xóa kết quả. Liên kết thách đấu chỉ chứa điểm số.</p>
      <button className="primary" onClick={() => help.current?.close()}>Đã hiểu</button>
    </dialog>
  </div>;
}
