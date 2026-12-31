import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Check, FileText, Flame, LoaderCircle, LockKeyhole, Upload, X } from 'lucide-react';
import { MAX_TEXT, tones, type Tone, type Analysis } from '../lib/analysis';
import { readCV } from '../lib/files';
import { requestAnalysis } from '../lib/request';
import { demoAnalysis, sample } from '../lib/demo';
import TonePicker from './TonePicker';
import AnalysisProgress from './AnalysisProgress';

export interface Draft { text: string; tone: Tone; }
interface Props {
  initial?: Draft;
  challenge?: number;
  onResult: (result: Analysis, draft: Draft, demo: boolean) => void;
}

export default function UploadSection({ initial, challenge, onResult }: Props) {
  const [text, setText] = useState(initial?.text ?? '');
  const [tone, setTone] = useState<Tone>(initial?.tone ?? tones[1]);
  const [paste, setPaste] = useState(!!initial);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);
  const [phase, setPhase] = useState<'waiting' | 'checking' | null>(null);
  const loading = phase !== null;
  const controller = useRef<AbortController | null>(null);
  const busy = reading || loading;
  const isDemo = text.trim() === sample;
  const tooLong = text.length > MAX_TEXT;

  useEffect(() => () => controller.current?.abort(), []);

  function clear() {
    controller.current?.abort();
    setText('');
    setFileName('');
    setReading(false);
    setError('');
  }

  async function choose(file?: File) {
    if (!file || loading) return;
    clear();
    const task = new AbortController();
    controller.current = task;
    setPaste(false);
    setFileName(file.name);
    setReading(true);
    try {
      const value = await readCV(file, task.signal);
      if (task.signal.aborted) return;
      setText(value);
      setPaste(true);
    } catch (err) {
      if (task.signal.aborted) return;
      setFileName('');
      setError(err instanceof Error ? err.message : 'Không thể đọc tệp. Vui lòng thử lại.');
    } finally {
      if (!task.signal.aborted) setReading(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !paste || !text.trim() || tooLong) return;
    setError('');
    if (!isDemo) setPhase('waiting');
    const task = new AbortController();
    controller.current = task;
    try {
      const result = isDemo ? demoAnalysis(tone) : await requestAnalysis(text, tone, task.signal, () => {
        if (!task.signal.aborted) setPhase('checking');
      });
      if (task.signal.aborted) return;
      onResult(result, { text, tone }, isDemo);
    } catch (err) {
      if (task.signal.aborted) return;
      setError(err instanceof Error ? err.message : 'Phân tích chưa thành công. Hãy thử lại.');
      setPhase(null);
    }
  }

  return <div className="entry">
    <section className="intro">
      <div className="kicker"><span className="signal" /> Đánh giá rủi ro • 12 tháng</div>
      <h1>Bao giờ AI<br/><span>cướp việc bạn?</span></h1>
      <p>Khám phá những kỹ năng AI có thể thay thế và nhận lộ trình 90 ngày để bạn đi trước một bước.</p>
      <button className="sample" disabled={busy} onClick={() => {
        if (text.trim() && !isDemo && !window.confirm('Thay nội dung bạn đang nhập bằng CV mẫu?')) return;
        clear(); setText(sample); setPaste(true);
      }}><FileText size={17}/> Thử với CV mẫu <ArrowRight size={16}/></button>
      <SignalGraph />
    </section>
    <form className="panel" onSubmit={submit} aria-label="Phân tích CV"
      onDragOver={e => { e.preventDefault(); if (!loading) setDragging(true); }}
      onDragLeave={e => { if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget))) setDragging(false); }}
      onDrop={e => { e.preventDefault(); setDragging(false); void choose(e.dataTransfer.files[0]); }}>
      {challenge !== undefined && <p className="notice">Bạn được thách đấu với mốc {challenge}/100. Điểm càng thấp, rủi ro càng nhỏ.</p>}
      {phase && <AnalysisProgress checking={phase === 'checking'}/>}
      <fieldset disabled={loading} hidden={loading}>
        <div className="tabs">
          <button type="button" aria-pressed={!paste} onClick={() => setPaste(false)}><Upload size={17}/>Tải tệp</button>
          <button type="button" aria-pressed={paste} onClick={() => { if (reading) clear(); setPaste(true); }}><FileText size={17}/>Dán nội dung</button>
        </div>
        {paste ? <div className="editor">
          <div className="file-meta">
            <span>{isDemo ? 'CV mẫu • Dữ liệu minh họa' : fileName || 'Nội dung CV'}</span>
            <button type="button" aria-label="Xóa nội dung" onClick={clear}><X size={17}/></button>
          </div>
          <textarea aria-label="Nội dung CV" autoFocus placeholder="Dán kinh nghiệm, công việc và kỹ năng của bạn…" value={text}
            onChange={e => { setText(e.target.value); setError(''); }}/>
          <small className={tooLong ? 'danger' : ''}>{text.length.toLocaleString('vi-VN')} / 24.000 ký tự</small>
        </div> : <div className="dropzone">
          {reading ? <><LoaderCircle className="spin" /><span className="filename">Đang đọc {fileName}</span><button type="button" onClick={clear}>Hủy đọc</button></> :
          <><label>
            <input type="file" className="file-input" accept=".pdf,.txt" aria-label="Chọn tệp CV" onChange={e => {
              void choose(e.target.files?.[0]); e.target.value = '';
            }}/>
            <Upload size={29} strokeWidth={1.7} />
            <strong>Kéo và thả CV vào đây</strong>
            <small>PDF hoặc TXT • Tối đa 5 MB</small>
            <span className="select-file">Chọn tệp</span>
          </label></>}
        </div>}
        {!paste && text && <button type="button" className="file-meta" onClick={() => setPaste(true)}><Check size={15}/> Xem lại nội dung đang chọn</button>}
        <div className="tone-label"><Flame size={17}/> Giọng điệu nhận xét</div>
        <TonePicker tone={tone} onChange={setTone}/>
      </fieldset>
      {!loading && <p className="privacy"><LockKeyhole size={15}/>{isDemo ? 'CV mẫu dùng kết quả minh họa ngay trên thiết bị. Chỉnh sửa nội dung sẽ chuyển sang phân tích qua Gemini.' :
        'Khi bạn bấm phân tích, văn bản CV sẽ được gửi đến Gemini. Hãy xóa thông tin riêng tư trước khi gửi.'}</p>}
      <div role="alert">{(error || tooLong) && <p className="error"><AlertCircle size={17}/>{error || 'Hãy rút gọn CV còn tối đa 24.000 ký tự.'}</p>}</div>
      <button className="primary" disabled={busy || !paste || !text.trim() || tooLong} type="submit">
        {loading ? <><LoaderCircle className="spin"/> Đang phân tích…</> : <>{isDemo ? 'Xem kết quả mẫu' : initial ? 'Phân tích và so sánh' : 'Phân tích CV'} <ArrowRight size={20}/></>}
      </button>
      {dragging && <div className="dragging">Thả CV để đọc tệp</div>}
    </form>
  </div>;
}

function SignalGraph() {
  return <svg className="graph" viewBox="0 0 540 125" aria-hidden="true">
    <defs>
      <pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="0.85" fill="#414145"/></pattern>
      <linearGradient id="fade"><stop stopColor="#ed242e" stopOpacity=".1"/><stop offset=".6" stopColor="#ff303c"/><stop offset="1" stopColor="#ff303c" stopOpacity=".18"/></linearGradient>
    </defs>
    <rect width="540" height="125" fill="url(#grid)"/>
    {Array.from({length: 19}, (_, i) => <path key={i} fill="none" stroke="url(#fade)" strokeWidth="1.1"
      d={`M0 ${88-i} Q55 ${96-i*3} 119 ${77+i} T240 ${77-i*2} C303 ${80-i*3} 303 ${-48+i*7} 368 ${35+i*3} S450 ${108-i*6} 540 ${73-i}`}/>)}
  </svg>;
}
