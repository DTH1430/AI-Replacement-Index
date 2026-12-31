import { useEffect, useState } from 'react';
import { ArrowDownRight, ChevronDown, FilePenLine, RefreshCcw } from 'lucide-react';
import { risk, scoreBreakdown, type Analysis, type Tone } from '../lib/analysis';
import TonePicker from './TonePicker';
import Share from './Share';

interface Props {
  result: Analysis;
  previous?: number;
  challenge?: number;
  demo: boolean;
  tone: Tone;
  onTone: (tone: Tone) => void;
  onReset: () => void;
  onEdit: () => void;
}

function Score({ score }: { score: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(score);
      return;
    }
    const start = performance.now();
    let id: number;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / 850));
      setCount(Math.round(score * (1 - (1 - t) ** 3)));
      if (t < 1) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [score]);
  return <h1 className="score" aria-label={`Điểm rủi ro ${score} trên 100`}>{count}<span>/100</span></h1>;
}

export default function ResultSection({ result, previous, demo, challenge, tone, onTone, onEdit, onReset }: Props) {
  const { probability: score, verdict, roadmap } = result;
  const skills = [...result.skillsAnalysis].sort((a, b) => b.obsolescenceScore - a.obsolescenceScore);
  const level = risk(score);
  const { sum } = scoreBreakdown(skills);
  return <div className="results">
    <div className="summary">
      <div>
        <div className="kicker"><span className="signal"/>{demo ? 'Kết quả minh họa' : 'Rủi ro tự động hóa'}</div>
        <Score score={score}/>
        <strong className="level" style={{color: level.color}}>{level.label}</strong>
        <details className="formula">
          <summary>Cách tính điểm <ChevronDown size={16}/></summary>
          <div className="equation">({skills.map(s => s.obsolescenceScore).join(' + ')}) ÷ {skills.length}</div>
          <p>Tổng {sum} điểm chia đều cho {skills.length} kỹ năng, làm tròn đến số nguyên gần nhất được <strong>{score}/100</strong>. Mỗi kỹ năng có trọng số như nhau.</p>
        </details>
      </div>
      <div className="verdict">
        <TonePicker tone={tone} onChange={onTone}/>
        <p aria-live="polite">{verdict}</p>
        <small>Ước tính mức độ tự động hóa trong 12 tháng tới. Điểm này không phải xác suất mất việc.</small>
        {previous !== undefined && <div className="notice">CV trước {previous}/100 → CV mới {score}/100. {previous === score ? 'Điểm không đổi.' : `${score < previous ? 'Giảm' : 'Tăng'} ${Math.abs(previous - score)} điểm.`} Kết quả có thể dao động giữa các lần chấm.</div>}
        {challenge !== undefined && !demo && <div className="notice">Mốc thách đấu {challenge}/100 • {score === challenge ? 'Bằng điểm' : `${score < challenge ? 'Thấp hơn' : 'Cao hơn'} ${Math.abs(score - challenge)} điểm`}</div>}
      </div>
    </div>
    <div className="details-grid">
      <section>
        <h2>Kỹ năng <span>/</span> {skills.length}</h2>
        <small>Chọn từng kỹ năng để xem lý do.</small>
        {skills.map(({ name, obsolescenceScore: value, reasoning }, index) => {
          const { label, color } = risk(value);
          return <details key={index}>
            <summary>
              <span className="skill-line"><strong>{name}</strong><span style={{color}}>{label} · {value}</span><ChevronDown size={16}/></span>
              <span className="track"><span style={{width: value + '%', background: color}}/></span>
            </summary>
            <p>{reasoning}</p>
          </details>;
        })}
      </section>
      <section className="roadmap">
        <h2>Lộ trình 90 ngày <ArrowDownRight size={32}/></h2>
        {roadmap.map(({title, description}, i) => <div key={i}>
          <span>Ngày {(i + 1) * 30}</span>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>)}
      </section>
    </div>
    <Share result={{...result, skillsAnalysis: skills}} demo={demo}/>
    <div className="retry">
      {!demo && <button onClick={onEdit}><FilePenLine size={18}/>Cập nhật CV và so sánh</button>}
      <button onClick={onReset}><RefreshCcw size={17}/>Thử CV khác</button>
    </div>
  </div>;
}
