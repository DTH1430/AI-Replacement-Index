import { distribute, TOTAL } from '../src/lib/timeWeights.ts';

// Gemini identifies the task for each marker. Only the server reads the number.
export function markPercentages(text: string) {
  const values: number[] = [];
  const cv = text.replace(/\[P\d+\]/gi, '').replace(
    /(?<!\d)(?<!\d[.,])(\d{1,3}(?:[.,]\d+)?)\s*(?:[%％]|phần\s+trăm|percent\b)/giu,
    (match, number: string, offset: number, source: string) => {
      const before = source.slice(Math.max(0, offset - 60), offset);
      const after = source.slice(offset + match.length, offset + match.length + 30);
      // Reject ranges and common performance metrics even if the model cites them.
      const range = /(?:\d\s*%?\s*(?:[-–—~]|đến|tới|to)|[<>~≈+])\s*$/iu.test(before)
        || /^\s*(?:[-–—~]|đến|tới|to)\s*\d/iu.test(after);
      const metric = /(?:tăng|giảm|tiết kiệm|increased?|reduced?|saved?)(?:\s+[\p{L}]+){0,4}\s*$/iu.test(before);
      if (range || metric) return match;
      const value = Number(number.replace(',', '.'));
      if (value > 100) return match;
      values.push(value);
      return match + '[P' + values.length + ']';
    },
  );
  return { cv, values };
}

export function resolveShares(refs: unknown[], values: number[]) {
  if (!refs.length || new Set(refs).size !== refs.length) return;
  const percentages: number[] = [];
  for (const ref of refs) {
    if (typeof ref !== 'number' || !Number.isInteger(ref) || ref < 1 || ref > values.length) return;
    percentages.push(values[ref - 1]);
  }
  const sum = percentages.reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 100) > 1e-9) return;
  // Round only after checking the original total, preserving exactly 100% in the UI.
  return distribute(TOTAL, percentages.map(p => Math.round(p * 1e6)));
}
