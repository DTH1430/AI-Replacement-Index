import { MAX_FILE, MAX_TEXT } from './analysis';

export async function readCV(file: File, signal: AbortSignal) {
  if (!file.size) throw new Error('Tệp trống. Hãy chọn tệp khác.');
  if (file.size > MAX_FILE) throw new Error('Tệp quá lớn. Hãy chọn tệp tối đa 5 MB.');
  let text = '';
  if (/\.txt$/i.test(file.name)) {
    text = await file.text().catch(() => { throw new Error('Không đọc được tệp văn bản. Hãy thử dán nội dung.'); });
  } else if (/\.pdf$/i.test(file.name)) {
    const { getDocument, GlobalWorkerOptions } = await import('pdfjs-dist');
    GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
    const data = await file.arrayBuffer();
    signal.throwIfAborted();
    const task = getDocument({ data });
    const destroy = () => { void task.destroy().catch(() => {}); };
    signal.addEventListener('abort', destroy, { once: true });
    try {
      const pdf = await task.promise;
      for (let i = 1; i <= pdf.numPages && text.length <= MAX_TEXT; i++) {
        signal.throwIfAborted();
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        text += content.items.map(item => 'str' in item ? item.str : '').join(' ') + '\n';
        page.cleanup();
      }
    } catch {
      throw new Error('Không đọc được PDF. Hãy kiểm tra mật khẩu, chọn tệp khác hoặc dán nội dung.');
    } finally {
      signal.removeEventListener('abort', destroy);
      if (!signal.aborted) destroy();
    }
  } else {
    throw new Error('Chỉ hỗ trợ tệp PDF hoặc TXT. Bạn cũng có thể dán nội dung CV.');
  }
  text = text.trim();
  if (!text) throw new Error('Không tìm thấy văn bản. Nếu CV là ảnh quét, hãy chuyển ảnh thành chữ rồi dán vào đây.');
  if (text.length > MAX_TEXT) throw new Error('CV quá dài. Hãy dán phần kinh nghiệm và kỹ năng, tối đa 24.000 ký tự.');
  return text;
}
