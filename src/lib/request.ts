import { isAnalysis, type Analysis, type Tone } from './analysis';

export async function requestAnalysis(text: string, tone: Tone, signal: AbortSignal, onResponse: () => void): Promise<Analysis> {
  let res: Response;
  try {
    res = await fetch('/api/analyze', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, tone }), signal: AbortSignal.any([signal, AbortSignal.timeout(55_000)]),
    });
  } catch {
    throw new Error('Chưa kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
  }
  if (res.status === 429) throw new Error('Đã đạt giới hạn phân tích. Hãy đợi khoảng một phút rồi thử lại.');
  if (res.status === 503) throw new Error('Máy chủ chưa cấu hình Gemini. Bạn có thể thử với CV mẫu.');
  if (res.status === 400 || res.status === 413) throw new Error('Kiểm tra lại nội dung CV và giới hạn 24.000 ký tự.');
  if (res.ok) onResponse();
  const result: unknown = await res.json().catch(() => null);
  if (!res.ok || !isAnalysis(result)) throw new Error('Chưa nhận được kết quả hợp lệ. CV vẫn ở đây, bạn có thể thử lại.');
  return result;
}
