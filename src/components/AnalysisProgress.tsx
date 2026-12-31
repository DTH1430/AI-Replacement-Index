import { useEffect, useRef, useState } from 'react';
import { Check, Circle, LoaderCircle } from 'lucide-react';

export default function AnalysisProgress({ checking }: { checking: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest' });
    const start = performance.now();
    const timer = window.setInterval(() => {
      setSeconds(Math.floor((performance.now() - start) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const stages = ['Đã đọc nội dung CV', 'Chờ Gemini phân tích', 'Kiểm tra kết quả'];
  const current = checking ? 2 : 1;
  return <div className="progress-panel" ref={panel}>
    <div className="scanner" aria-hidden="true">
      <svg viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M16 4H4V16 M104 4H116V16 M4 104V116H16 M104 116H116V104" stroke="var(--red)" />
        <path d="M24 13H77L96 32V107H24Z M77 13V32H96" fill="#17171c"/>
        <circle cx="43" cy="36" r="6"/><path d="M33 52Q43 38 53 52 M61 43H85 M61 51H79"/>
        <path d="M34 65H86 M34 75H74 M34 85H86 M34 95H61" stroke="#888890"/>
      </svg>
    </div>
    <div className="elapsed" role="timer">Đã chờ {seconds} giây</div>
    <ol>{stages.map((step, i) => <li key={step} aria-current={i === current ? 'step' : undefined}>
      {i < current ? <Check size={17}/> : i === current ? <LoaderCircle className="spin" size={17}/> : <Circle size={15}/>}
      {step}
    </li>)}</ol>
    <div role="status" aria-live="polite">
      {checking ? 'Đã nhận phản hồi từ máy chủ.' : seconds >= 15
        ? 'Gemini đang mất nhiều thời gian hơn dự kiến. Hãy giữ trang này mở.'
        : 'Bạn sẽ nhận được điểm từng kỹ năng và lộ trình 90 ngày.'}
    </div>
  </div>;
}
