import { risk, type Analysis } from './analysis';

// A fixed-size export is independent of viewport size, expanded rows and scroll position.
export function drawPoster(canvas: HTMLCanvasElement, data: Analysis, demo: boolean, name: string, adjusted = false) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const white = '#fafafa', red = '#ff343f', gray = '#b8b8c0';
  const draw = (text: string, x: number, y: number, size: number, color = white, weight = 700, max = 950) => {
    ctx.font = `${weight} ${size}px "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y, max);
  };
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const { probability, skillsAnalysis, verdict } = data;
  const level = risk(probability);
  rect(0, 0, 1080, 1350, '#09090b');
  rect(0, 0, 1080, 15, red);
  draw('AI REPLACEMENT INDEX', 65, 98, 36, white, 900);
  draw(demo ? 'CV MẪU' : '12 THÁNG', 825, 98, 30, red);
  rect(65, 139, 950, 2, '#444449');
  draw(name.trim() || 'Điểm rủi ro tự động hóa', 65, 225, 46);
  draw(String(probability), 52, 480, 288, white, 900, 520);
  draw('/100', 616, 410, 86, red, 900);
  draw(level.label.toUpperCase(), 622, 474, 42, level.color, 800);
  const words = verdict.trim().split(/\s+/);
  ctx.font = '500 39px "Segoe UI", Arial, sans-serif';
  for (let i = 0; i < 3 && words.length; i++) {
    let line = words.shift()!;
    while (words.length && ctx.measureText(line + ' ' + words[0]).width <= 935) line += ' ' + words.shift();
    draw(line + (i === 2 && words.length ? '…' : ''), 65, 572 + i * 51, 39, white, 500);
  }
  const top = skillsAnalysis.slice(0, 5);
  draw(`RỦI RO THEO KỸ NĂNG  •  ${top.length}/${skillsAnalysis.length} ĐIỂM CAO NHẤT`, 65, 766, 28, gray);
  top.forEach(({ name, obsolescenceScore: value }, i) => {
    const y = 838 + i * 86;
    const { color } = risk(value);
    draw(name, 65, y, 36, white, 650, 815);
    draw(String(value), 937, y, 36, color);
    rect(65, y + 18, 950, 9, '#303035');
    rect(65, y + 18, 9.5 * value, 9, color);
  });
  draw(adjusted ? 'Điểm tính theo tỷ lệ thời gian • Chỉ mang tính tham khảo.' :
    'Ước tính tham khảo • Điểm càng thấp, rủi ro càng nhỏ.', 65, 1291, 29, gray, 500);
}
