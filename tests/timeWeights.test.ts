import test from 'node:test';
import assert from 'node:assert/strict';
import { displayedShares, initialAllocation, redistribute, timeScore, TOTAL } from '../src/lib/timeWeights.ts';
import { risk } from '../src/lib/analysis.ts';

const skills = (values: number[]) => values.map(obsolescenceScore => ({ name: 'Nhóm', obsolescenceScore, reasoning: '' }));

test('Chấm theo thời gian của 5 CV và chỉ làm tròn khi đã cộng xong', () => {
  const cases: [number[], number[], number][] = [
    [[90,85,80,85,35], [40,20,15,15,10], 81.25],
    [[90,75,85,15,45], [25,20,15,15,25], 63.75],
    [[90,85,50,30,95], [20,15,30,25,10], 62.75],
    [[65,15,90,10,25], [20,45,10,15,10], 32.75],
    [[15,45,10,30,85], [25,20,30,15,10], 28.75],
  ];
  for (const [values, percentages, expected] of cases) {
    const { locked } = initialAllocation(values.length);
    let shares = displayedShares(initialAllocation(values.length));
    percentages.slice(0, -1).forEach((percentage, index) => {
      shares = redistribute(shares, locked, index, percentage);
      locked[index] = true;
    });
    assert.deepEqual(shares, percentages.map(percent => percent * 10));
    assert.equal(timeScore(skills(values), shares), expected);
  }
  assert.equal(risk(Math.round(timeScore(skills([0, 100]), [605,395]))).label, 'Cảnh báo');
  assert.equal(risk(Math.round(timeScore(skills([0, 100]), [205,795]))).label, 'Nguy hiểm');
});

test('Cân bằng đúng 100% và giữ nguyên nhóm đã khóa với 1–12 nhóm', () => {
  for (let count = 1; count <= 12; count++) {
    const allocation = initialAllocation(count);
    const base = displayedShares(allocation);
    assert.equal(base.reduce((a,b) => a+b), TOTAL);
    assert.ok(Math.max(...base) - Math.min(...base) <= 1);
    for (let index = 0; index < count; index++) {
      const locked = allocation.locked.map((_, i) => i < index);
      for (const percent of [-10, 0, 0.1, 17.5, 55, 99.9, 100, 120]) {
        const next = redistribute(base, locked, index, percent);
        assert.equal(next.reduce((a,b) => a+b), TOTAL);
        assert.ok(next.every((value, i) => Number.isInteger(value) && value >= 0 && (!locked[i] || value === base[i])));
        if (index === count - 1) assert.deepEqual(next, base);
      }
    }
  }
});

test('Kéo đến 100% và trở lại, kể cả khi các nhóm còn lại bằng 0', () => {
  const locked = [false, false, false];
  assert.deepEqual(redistribute([200,300,500], locked, 0, 60), [600,150,250]);
  assert.deepEqual(redistribute([600,150,250], locked, 0, 100), [1000,0,0]);
  assert.deepEqual(redistribute([1000,0,0], locked, 0, 50), [500,250,250]);
  assert.deepEqual(redistribute([200,300,500], [true,false,false], 1, 100), [200,800,0]);
  assert.deepEqual(redistribute([200,300,500], [true,false,false], 0, 0), [200,300,500]);
});

test('Từ chối phân bổ sai tổng, giá trị âm, không hữu hạn hoặc lệch nhóm', () => {
  const rows = skills([30, 80]);
  for (const invalid of [[1000], [0,0], [-1,1001], [NaN,1000], [0.5,999.5]]) {
    assert.throws(() => timeScore(rows, invalid));
  }
});
