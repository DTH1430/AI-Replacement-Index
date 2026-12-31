import { useEffect, useRef, useState } from 'react';
import { Download, Facebook, Link, Linkedin, Share2, X } from 'lucide-react';
import type { Analysis } from '../lib/analysis';
import { drawPoster } from '../lib/poster';

export default function Share({ result, demo, adjusted }: { result: Analysis; demo: boolean; adjusted: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [name, setName] = useState('');
  const [status, setStatus] = useState('');
  const [posterStatus, setPosterStatus] = useState('');
  const [manual, setManual] = useState(false);
  const [failed, setFailed] = useState(false);
  const url = new URL(location.pathname, location.origin);
  if (!demo) url.searchParams.set('challenge', String(result.probability));
  const message = demo ? 'Thử phân tích CV với AI Replacement Index' :
    `Điểm rủi ro tự động hóa của tôi${adjusted ? ' theo thời gian làm việc' : ''} là ${result.probability}/100. Bạn có thể thấp hơn không?`;
  const link = encodeURIComponent(url.href);

  useEffect(() => {
    setStatus('');
    setManual(false);
  }, [result.probability]);

  function renderPreview(displayName: string) {
    try {
      drawPoster(canvas.current!, result, demo, displayName, adjusted);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url.href);
      setManual(false);
      setStatus('Đã sao chép liên kết.');
    } catch {
      setManual(true);
      setStatus('Hãy sao chép đường dẫn bên dưới.');
    }
  }

  async function exportImage(share: boolean) {
    try {
      const blob = await new Promise<Blob | null>(resolve => canvas.current!.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error();
      const file = new File([blob], 'AI-Replacement-Index.png', { type: blob.type });
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: message + ' ' + url.href });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
        setPosterStatus(share ? 'Thiết bị chưa hỗ trợ chia sẻ ảnh trực tiếp. Ảnh đã được tải xuống.' : 'Đã tạo ảnh PNG.');
      }
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setPosterStatus('Không thể xuất ảnh. Hãy thử tải lại ảnh.');
    }
  }

  return <section className="sharing">
    <h2>{demo ? 'Chia sẻ bản mẫu' : 'Thách đấu bạn bè'}</h2>
    <small>{demo ? 'Liên kết mở trang phân tích CV.' : 'Liên kết chỉ chứa điểm số của bạn. Điểm càng thấp, rủi ro càng nhỏ.'}</small>
    <div className="actions">
      <button className="primary" onClick={() => { setPosterStatus(''); renderPreview(name); dialog.current?.showModal(); }}><Share2 size={18}/>Tạo ảnh kết quả</button>
      <button onClick={copy}><Link size={17}/>Sao chép liên kết</button>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${link}`} target="_blank" rel="noreferrer" aria-label="Chia sẻ liên kết lên Facebook"><Facebook size={19}/></a>
      <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${link}`} target="_blank" rel="noreferrer" aria-label="Chia sẻ liên kết lên X">X</a>
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${link}`} target="_blank" rel="noreferrer" aria-label="Chia sẻ liên kết lên LinkedIn"><Linkedin size={19}/></a>
    </div>
    <div role="status">{status}</div>
    {manual && <input readOnly value={url.href} onFocus={e => e.target.select()} aria-label="Liên kết chia sẻ"/>}
    <dialog ref={dialog} className="poster" aria-labelledby="poster-title">
      <button className="close" aria-label="Đóng ảnh" onClick={() => dialog.current?.close()}><X/></button>
      <h2 id="poster-title">Ảnh kết quả</h2>
      <label>Tên trên ảnh (tùy chọn)<input value={name} onChange={e => { setName(e.target.value); renderPreview(e.target.value); }} maxLength={34} placeholder="Tên hoặc biệt danh"/></label>
      <canvas ref={canvas} width={1080} height={1350} aria-label="Xem trước ảnh kết quả"/>
      <small>Kiểm tra thông tin trên ảnh trước khi chia sẻ.</small>
      <div className="actions">
        <button className="primary" disabled={failed} onClick={() => exportImage(false)}><Download size={17}/> Tải ảnh PNG</button>
        {typeof navigator.share === 'function' && <button disabled={failed} onClick={() => exportImage(true)}>Chia sẻ ảnh</button>}
      </div>
      <div role="status">{failed ? 'Trình duyệt không hỗ trợ tạo ảnh.' : posterStatus}</div>
    </dialog>
  </section>;
}
