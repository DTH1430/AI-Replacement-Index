import { useRef, useState } from 'react';
import { LockKeyhole, LockKeyholeOpen, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { risk, type Skill } from '../lib/analysis';
import { displayedShares, initialAllocation, redistribute, type Allocation } from '../lib/timeWeights';

interface Props {
  skills: Skill[];
  cvShares?: number[];
  usingCV: boolean;
  original: number;
  weighted: number | null;
  allocation: Allocation;
  onChange: (next: Allocation) => void;
}

export default function TimeAllocation({ skills, original, weighted, allocation, onChange, cvShares, usingCV }: Props) {
  const { locked } = allocation;
  const shares = displayedShares(allocation);
  const score = weighted === null ? original : Math.round(weighted);
  const delta = score - original;
  const level = risk(score);
  const free = locked.filter(value => !value).length;
  const available = shares.reduce((sum, share, i) => locked[i] ? sum : sum + share, 0) / 10;
  const single = skills.length === 1;
  // Rebalance against the start of the gesture so rounding never accumulates while dragging.
  const start = useRef<number[]>(shares);
  const [empty, setEmpty] = useState<number | null>(null);

  function update(index: number, value: number) {
    const next = redistribute(start.current, locked, index, value);
    onChange({ shares: next, locked });
  }

  function toggle(index: number) {
    onChange({ ...allocation, locked: locked.map((value, i) => i === index ? !value : value) });
  }

  return <section className="allocation" aria-labelledby="allocation-title">
    <div className="allocation-intro">
      <h2 id="allocation-title"><SlidersHorizontal size={23}/>Phân bổ thời gian</h2>
      <p>{single ? 'CV có một nhóm công việc nên toàn bộ thời gian được tính cho nhóm này.' : <>
        {usingCV ? 'Đang dùng tỷ lệ thời gian Gemini đọc từ CV.' : weighted !== null
          ? 'Đang dùng tỷ lệ bạn tự chỉnh.' : cvShares ? 'Đang chia đều thời gian.' : 'Chưa xác định đủ tỷ lệ từ CV nên thời gian được chia đều.'}
        {' '}Kéo thanh trượt hoặc nhập tỷ lệ mới. Khóa các nhóm muốn giữ để những nhóm còn lại tự cân bằng.
      </>}</p>
    </div>
    <div className="allocation-live">
      <div className="time-score" aria-live="polite" aria-atomic="true">
        <div><strong>{score}</strong><span>/100</span></div>
        <div>
          <b style={{ color: level.color }}>{level.label}</b>
          <span>Chia đều {original}{delta !== 0 && ` · ${delta > 0 ? '+' : '−'}${Math.abs(delta)} điểm`}</span>
        </div>
      </div>
      <div className="allocation-meta">
        <span>Tổng 100%</span>
        {!single && cvShares && <button type="button" disabled={usingCV && free === skills.length}
          onClick={() => onChange(initialAllocation(skills.length, cvShares))}>Theo CV</button>}
        {!single && <button type="button" disabled={weighted === null && free === skills.length}
          onClick={() => onChange(initialAllocation(skills.length))}><RotateCcw size={15}/>Chia đều</button>}
      </div>
      {!single && free < 2 && <small role="status">Cần ít nhất hai nhóm chưa khóa để điều chỉnh.</small>}
      {free >= 2 && free < skills.length && <small>{available
        ? `Còn ${available.toLocaleString('vi-VN')}% cho ${free} nhóm chưa khóa.`
        : 'Đã khóa 100% thời gian. Mở khóa một nhóm để phân bổ lại.'}</small>}
    </div>
    <div className="allocation-rows">
      {skills.map(({ name, obsolescenceScore }, i) => {
        const current = shares[i] / 10;
        const fixed = locked[i] || free < 2 || !available;
        const max = fixed ? 100 : available;
        return <div className="time-row" key={i}>
          <div className="time-label">
            <label htmlFor={`time-${i}`}>{name}</label>
            <span>{obsolescenceScore}/100</span>
          </div>
          <div className="time-controls">
            <input type="range" min={0} max={max} step={0.1} disabled={fixed}
              aria-label={`Tỷ lệ thời gian cho ${name}`} aria-valuetext={`${current.toLocaleString('vi-VN')}%`}
              value={current} style={{ backgroundSize: `${100 * current / max}% 4px` }}
              onFocus={() => { start.current = shares; }}
              onPointerDown={() => { start.current = shares; }}
              onChange={e => update(i, e.target.valueAsNumber)} />
            <div className="percent-field">
              <input type="number" inputMode="decimal" id={`time-${i}`} min={0} max={max} step={0.1}
                aria-label={`Phần trăm thời gian cho ${name}`} disabled={fixed}
                value={empty === i ? '' : current}
                onFocus={e => { start.current = shares; e.target.select(); }}
                onBlur={() => setEmpty(null)}
                onChange={e => {
                  if (!e.target.value) { setEmpty(i); return; }
                  setEmpty(null);
                  update(i, e.target.valueAsNumber);
                }}/>
              <span>%</span>
            </div>
            {!single && <button type="button" aria-label={`${locked[i] ? 'Mở khóa' : 'Khóa'} tỷ lệ ${name}`}
              className={locked[i] ? 'locked' : ''} onClick={() => toggle(i)}
              title={locked[i] ? 'Mở khóa tỷ lệ' : 'Giữ nguyên tỷ lệ'}>
              {locked[i] ? <LockKeyhole size={17}/> : <LockKeyholeOpen size={17}/>}
            </button>}
          </div>
        </div>;
      })}
      <small>{weighted === null ? `Đang chia đều cho ${skills.length} nhóm. Tỷ lệ hiển thị được làm tròn.` :
        `Điểm theo thời gian trước khi làm tròn là ${weighted.toLocaleString('vi-VN')}/100. Nhận xét và lộ trình vẫn dựa trên CV ban đầu.`}</small>
    </div>
  </section>;
}
