import { tones, type Tone } from '../lib/analysis';

export default function TonePicker({ tone, onChange }: { tone: Tone; onChange: (tone: Tone) => void }) {
  return <div className="tones" role="group" aria-label="Giọng điệu nhận xét">
    {tones.map(t => <button type="button" key={t} aria-pressed={tone === t} onClick={() => onChange(t)}>{t}</button>)}
  </div>;
}
