import test from 'node:test';
import assert from 'node:assert/strict';
import { markPercentages, resolveShares } from '../server/timeEvidence.ts';
import { createAnalyzer } from '../server/gemini.ts';
import { buildAnalysis, isAnalysis, tones } from '../src/lib/analysis.ts';
import { demoAnalysis } from '../src/lib/demo.ts';

test('Ghép đúng thứ tự nhóm, hỗ trợ số thập phân và tỷ lệ bằng nhau ở các vị trí khác nhau', () => {
  const { values } = markPercentages('Thời gian A 33,35 %, B 33.35%, C 33,3 phần trăm.');
  assert.deepEqual(values, [33.35, 33.35, 33.3]);
  assert.deepEqual(resolveShares([3, 1, 2], values), [333, 334, 333]);
  assert.deepEqual(resolveShares([2, 1], [20, 80]), [800, 200]);
  assert.deepEqual(markPercentages('Soạn bài,60% thời gian. Giảng dạy,40%.').values, [60, 40]);
});

test('Từ chối tham chiếu trùng, thiếu, sai kiểu, sai tổng và khoảng giá trị', () => {
  for (const refs of [[1, 1], [0, 2], [1, null], ['1', 2], [1, 3], [1], [1.5, 2]]) {
    assert.equal(resolveShares(refs, [50, 50]), undefined);
  }
  for (const values of [[30, 60], [80, 30], [50, 49.99]]) {
    assert.equal(resolveShares([1, 2], values), undefined);
  }
  assert.deepEqual(markPercentages('Tăng 40%, giảm 60% thời gian. A 20–30%, B 70% đến 80%.').values, []);
  assert.deepEqual(markPercentages('Tăng doanh thu 40%, giảm chi phí 60%.').values, []);
});

test('SDK chỉ trả tỷ lệ từ CV, giữ kết quả chia đều nếu Gemini không ghép đủ', async t => {
  const { verdicts, roadmap, skillsAnalysis } = demoAnalysis(tones[0]);
  const skills = [80, 20].map((obsolescenceScore, i) => ({ ...skillsAnalysis[i], obsolescenceScore }));
  let refs = [2, 1];
  t.mock.method(globalThis, 'fetch', async (resource: RequestInfo | URL, init?: RequestInit) => {
    const body = await new Request(resource, init).json();
    const schema = body.generationConfig.responseSchema.properties.skillsAnalysis.items;
    assert.ok(schema.required.includes('timeRef'));
    assert.equal(schema.properties.timeRef.maximum, 2);
    assert.equal(JSON.parse(body.contents[0].parts[0].text).cv, 'Thời gian B 75%[P1], A 25%[P2].');
    const text = JSON.stringify({ verdicts, roadmap, cvShares: [999, 1],
      skillsAnalysis: skills.map((s, i) => ({ ...s, timeRef: refs[i] })) });
    return Response.json({ candidates: [{ content: { role: 'model', parts: [{ text }] } }] });
  });
  const analyze = createAnalyzer('local-test-only', 'gemini-3-flash-preview')!;
  const text = 'Thời gian B 75%, A 25%.';
  const result = buildAnalysis(await analyze(text), tones[0]);
  assert.deepEqual(result.skillsAnalysis, skills);
  assert.deepEqual(result.cvShares, [250, 750]);
  assert.equal(result.probability, 35);
  assert.ok(isAnalysis(result));
  assert.ok(isAnalysis(buildAnalysis(result, tones[2])));
  assert.ok(!isAnalysis({ ...result, probability: 50 }));
  assert.ok(!isAnalysis({ ...result, cvShares: [250, 749] }));
  for (refs of [[2, 0], [0, 0], [2], [2, 2], [25, 75]]) {
    const fallback = buildAnalysis(await analyze(text), tones[0]);
    assert.equal(fallback.cvShares, undefined);
    assert.equal(fallback.probability, 50);
    assert.ok(isAnalysis(fallback));
  }
});
