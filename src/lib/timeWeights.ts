import type { Skill } from './analysis';

// Tenths of a percentage point keep the total exact, including after repeated edits.
export const TOTAL = 1000;
export type Allocation = {
  shares: number[] | null;
  locked: boolean[];
};

export function initialAllocation(count: number, shares: number[] | null = null): Allocation {
  return { shares, locked: Array(count).fill(false) };
}

// Assign leftover tenths to the largest fractional remainders, in CV order for ties.
export function distribute(budget: number, shares: number[]) {
  const total = shares.reduce((a, b) => a + b, 0);
  const divisor = total || shares.length;
  const parts = shares.map(value => budget * (total ? value : 1));
  const allocated = parts.map(part => Math.floor(part / divisor));
  const remaining = budget - allocated.reduce((a, b) => a + b, 0);
  const order = parts.map((_, i) => i).sort((i, j) => (parts[j] % divisor) - (parts[i] % divisor));
  for (const i of order.slice(0, remaining)) allocated[i]++;
  return allocated;
}

export function displayedShares({ shares, locked }: Allocation) {
  return shares ?? distribute(TOTAL, locked.map(() => 1));
}

export function redistribute(base: number[], locked: boolean[], index: number, percent: number) {
  const others = base.map((_, i) => i).filter(i => !locked[i] && i !== index);
  if (locked[index] || !others.length || !Number.isFinite(percent)) return base;
  const available = others.reduce((sum, i) => sum + base[i], base[index]);
  const next = [...base];
  next[index] = Math.min(available, Math.max(0, Math.round(percent * 10)));
  const rest = distribute(available - next[index], others.map(i => base[i]));
  others.forEach((i, k) => { next[i] = rest[k]; });
  return next;
}

export function validShares(shares: unknown, count: number): shares is number[] {
  return Array.isArray(shares) && shares.length === count
    && shares.every(s => Number.isInteger(s) && s >= 0)
    && shares.reduce((sum, s) => sum + s, 0) === TOTAL;
}

export function timeScore(skills: Skill[], shares: number[]) {
  if (!validShares(shares, skills.length)) {
    throw new Error('Tỷ lệ thời gian phải khớp với các nhóm công việc và có tổng bằng 100%.');
  }
  return skills.reduce((sum, skill, i) => sum + skill.obsolescenceScore * shares[i], 0) / TOTAL;
}
