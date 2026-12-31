import { timeScore, validShares } from './timeWeights.ts';

export const MAX_TEXT = 24_000;
export const MAX_FILE = 5 * 1024 * 1024;
export const tones = ['Nhẹ nhàng', 'Thẳng thắn', 'Cà khịa'] as const;
export type Tone = typeof tones[number];
export const toneKeys = {
  'Nhẹ nhàng': 'gentle',
  'Thẳng thắn': 'direct',
  'Cà khịa': 'roast',
} as const;

export const roadmapTitles = [
  'Tự động hóa tác vụ lặp lại', 'Đo hiệu quả công việc', 'Tìm điểm nghẽn trong quy trình',
  'Kiểm tra chất lượng dữ liệu', 'Kiểm chứng kết quả của AI', 'Xử lý tình huống ngoại lệ',
  'Thiết kế hệ thống', 'Cải thiện hiệu năng', 'Tìm hiểu nhu cầu người dùng',
  'Thử nghiệm giải pháp mới', 'Phối hợp với các nhóm', 'Hướng dẫn đồng nghiệp',
  'Đo tác động thực tế', 'Trình bày đề xuất', 'Hoàn thiện dự án thực hành',
] as const;

export interface Skill {
  name: string;
  obsolescenceScore: number;
  reasoning: string;
}

export interface Assessment {
  /** Tenths of a percent in skillsAnalysis order, only for a complete CV allocation. */
  cvShares?: number[];
  verdicts: Record<typeof toneKeys[Tone], string>;
  skillsAnalysis: Skill[];
  roadmap: { title: typeof roadmapTitles[number]; description: string }[];
}

export interface Analysis extends Assessment {
  probability: number;
  verdict: string;
}

export function scoreBreakdown(skills: Skill[]) {
  if (!skills.length) throw new Error('Thiếu điểm kỹ năng');
  const sum = skills.reduce((total, skill) => total + skill.obsolescenceScore, 0);
  return { sum, score: Math.round(sum / skills.length) };
}

function initialScore(skills: Skill[], cvShares?: number[]) {
  return cvShares ? Math.round(timeScore(skills, cvShares)) : scoreBreakdown(skills).score;
}

export function buildAnalysis({ skillsAnalysis, roadmap, verdicts, cvShares }: Assessment, tone: Tone): Analysis {
  return {
    skillsAnalysis, roadmap, verdicts,
    ...(cvShares && { cvShares }),
    probability: initialScore(skillsAnalysis, cvShares),
    verdict: verdicts[toneKeys[tone]],
  };
}

export function risk(score: number) {
  if (score >= 80) return { label: 'Nguy hiểm', color: '#ff4249' };
  if (score >= 40) return { label: 'Cảnh báo', color: '#ffc451' };
  return { label: 'An toàn', color: '#49dba0' };
}

function validString(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max;
}

function validScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100;
}

export function isAssessment(value: unknown): value is Assessment {
  const data = value as Partial<Assessment> | null;
  const comments = tones.map(t => data?.verdicts?.[toneKeys[t]]);
  return !!data && comments.every(text => validString(text, 600))
    && new Set(comments.map(text => text.trim())).size === tones.length
    && Array.isArray(data.skillsAnalysis) && data.skillsAnalysis.length >= 1 && data.skillsAnalysis.length <= 12
    && (data.cvShares === undefined || validShares(data.cvShares, data.skillsAnalysis.length))
    && data.skillsAnalysis.every(s => validString(s?.name, 100) && validScore(s.obsolescenceScore)
      && validString(s.reasoning, 1000))
    && Array.isArray(data.roadmap) && data.roadmap.length === 3
    && data.roadmap.every(s => roadmapTitles.includes(s?.title) && validString(s.description, 1200));
}

export function isAnalysis(value: unknown): value is Analysis {
  if (!isAssessment(value)) return false;
  const data = value as Partial<Analysis>;
  return data.probability === initialScore(value.skillsAnalysis, value.cvShares)
    && tones.some(tone => value.verdicts[toneKeys[tone]] === data.verdict);
}
