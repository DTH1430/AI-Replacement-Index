import { useEffect, useState } from 'react';
import { ArrowDownRight, ChevronDown, FilePenLine, RefreshCcw } from 'lucide-react';
import { risk, scoreBreakdown, type Analysis, type Tone } from '../lib/analysis';
import TonePicker from './TonePicker';
import Share from './Share';
import TimeAllocation from './TimeAllocation';
import type { Allocation } from '../lib/timeWeights';

interface Props {
  result: Analysis;
  allocation: Allocation;
  weighted: number | null;
  onAllocate: (allocation: Allocation) => void;
  previous?: number;
  challenge?: number;
  demo: boolean;
  tone: Tone;
  onTone: (tone: Tone) => void;
  onReset: () => void;
  onEdit: () => void;
}

function Score({ score, adjusted }: { score: number; adjusted: boolean }) {
  const [progress, setProgress] = useState(() =>
    adjusted || matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0);
  const animate = !adjusted && progress < 1;
  useEffect(() => {
    if (!animate) {
      setProgress(1);
      return;
    }
    const start = performance.now();
    let id: number;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / 850));
      setProgress(1 - (1 - t) ** 3);
      if (t < 1) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [animate]);
  return <h1 className="score" aria-label={`Điểm rủi ro ${score} trên 100`}>{animate ? Math.round(score * progress) : score}<span>/100</span></h1>;
}

export default function ResultSection({ result, previous, demo, challenge, tone, onTone, onEdit, onReset, allocation, onAllocate, weighted }: Props) {
  const { cvShares, verdict, roadmap, skillsAnalysis } = result;
  const { shares } = allocation;
  const usingCV = !!cvShares && cvShares.every((share, i) => share === shares?.[i]);
  const { sum, score: original } = scoreBreakdown(skillsAnalysis);
  const score = weighted === null ? original : Math.round(weighted);
  const skills = [...result.skillsAnalysis].sort((a, b) => b.obsolescenceScore - a.obsolescenceScore);
  const level = risk(score);
  return <div className="results">
    <div className="summary">
      <div>
        <div className="kicker"><span className="signal"/>{demo ? 'Kết quả minh họa' : 'Rủi ro tự động hóa'}</div>
        <Score score={score} adjusted={!!shares}/>
        <strong className="level" style={{color: level.color}}>{level.label}</strong>
        <small>{shares ? `${usingCV ? 'Theo tỷ lệ trong CV' : 'Tỷ lệ tự chỉnh'} · Chia đều ${original}/100` : `Chia đều cho ${skills.length} nhóm công việc`}</small>
        <details className="formula">
          <summary>Cách tính điểm <ChevronDown size={16}/></summary>
          {shares && weighted !== null ? <>
            <div className="equation">{skillsAnalysis.map((s, i) => `${s.obsolescenceScore} × ${(shares[i] / 10).toLocaleString('vi-VN')}%`).join(' + ')} = {weighted.toLocaleString('vi-VN')}</div>
            <p>Nhân điểm mỗi nhóm với tỷ lệ thời gian, cộng lại rồi làm tròn được <strong>{score}/100</strong>. Điểm gốc khi chia đều là {original}/100.</p>
          </> : <>
            <div className="equation">({skills.map(s => s.obsolescenceScore).join(' + ')}) ÷ {skills.length}</div>
            <p>Tổng {sum} điểm chia đều cho {skills.length} kỹ năng, làm tròn đến số nguyên gần nhất được <strong>{score}/100</strong>.</p>
          </>}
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
    <TimeAllocation skills={skillsAnalysis} original={original} weighted={weighted} cvShares={cvShares} usingCV={usingCV}
      allocation={allocation} onChange={onAllocate} />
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
    <Share result={{...result, probability: score, skillsAnalysis: skills}} demo={demo} adjusted={!!shares}/>
    <div className="retry">
      {!demo && <button onClick={onEdit}><FilePenLine size={18}/>Cập nhật CV và so sánh</button>}
      <button onClick={onReset}><RefreshCcw size={17}/>Thử CV khác</button>
    </div>
  </div>;
}
