import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { createApi } from '../server/api.ts';
import { createAnalyzer } from '../server/gemini.ts';
import { buildAnalysis, isAnalysis, MAX_TEXT, risk, scoreBreakdown, tones } from '../src/lib/analysis.ts';
import { demoAnalysis } from '../src/lib/demo.ts';

const tone = tones[1];
const input = { text: 'CV giả lập', tone };
const valid = demoAnalysis(tone);
const assessment = { verdicts: valid.verdicts, roadmap: valid.roadmap, skillsAnalysis: valid.skillsAnalysis };

test('Điểm bằng trung bình cộng làm tròn của tất cả kỹ năng', () => {
  const skills = (values: number[]) => values.map(obsolescenceScore => ({ ...valid.skillsAnalysis[0], obsolescenceScore }));
  assert.deepEqual(scoreBreakdown(skills([80, 75, 45, 30, 20])), { sum: 250, score: 50 });
  assert.equal(scoreBreakdown(skills([0, 79])).score, 40);
  assert.equal(scoreBreakdown(skills([80, 79])).score, 80);
  assert.equal(scoreBreakdown(skills([1, 1, 2])).score, 1);
  assert.equal(scoreBreakdown(skills([100])).score, 100);
  assert.throws(() => scoreBreakdown([]));
  assert.equal(isAnalysis({ ...valid, probability: 10 }), false);
});

test('Đổi giọng chỉ thay nhận xét, kể cả khi máy chủ nhận thêm điểm tổng từ mô hình', async () => {
  await withApi(async () => ({ ...assessment, probability: 99 }), async post => {
    const comments = new Set<string>();
    for (const choice of tones) {
      const res = await post({ ...input, tone: choice });
      const result = await res.json();
      assert.deepEqual(result, buildAnalysis(assessment, choice));
      assert.equal(result.probability, 61);
      comments.add(result.verdict);
    }
    assert.equal(comments.size, 3);
  });
});

test('Từ chối tiêu đề ngoài danh sách tiếng Việt hoặc nhận xét thiếu, trùng', async () => {
  const roadmap = valid.roadmap.map(step => ({ ...step, title: 'Product Engineering Transition' }));
  await withApi(async () => ({ ...assessment, roadmap }), async post => assert.equal((await post(input)).status, 502));
  for (const roast of [undefined, '', 12, valid.verdicts.direct]) {
    assert.equal(isAnalysis({ ...valid, verdicts: { ...valid.verdicts, roast } }), false);
  }
});

test('Màu và nhãn dùng cùng các mốc điểm', () => {
  for (const n of [0, 39]) assert.equal(risk(n).label, 'An toàn');
  for (const n of [40, 75, 76, 79]) assert.equal(risk(n).label, 'Cảnh báo');
  for (const n of [80, 100]) assert.equal(risk(n).label, 'Nguy hiểm');
});

test('Chỉ nhận điểm hợp lệ, kỹ năng có giải thích và đủ ba mốc', () => {
  for (const choice of tones) assert.ok(isAnalysis(demoAnalysis(choice)));
  for (const value of [null, {}, { ...valid, probability: 101 }, { ...valid, probability: '15' },
    { ...valid, skillsAnalysis: [] }, { ...valid, skillsAnalysis: [null] },
    { ...valid, skillsAnalysis: [{ ...valid.skillsAnalysis[0], obsolescenceScore: -1 }] },
    { ...valid, verdict: '  ' }, { ...valid, roadmap: valid.roadmap.slice(1) }]) {
    assert.equal(isAnalysis(value), false);
  }
});

async function withApi(analyze: Parameters<typeof createApi>[0], run: (post: (body: unknown) => Promise<Response>) => Promise<void>) {
  const server = createApi(analyze).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const { port } = server.address() as AddressInfo;
    await run(body => fetch('http://127.0.0.1:' + port + '/api/analyze', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }));
  } finally {
    server.close();
  }
}

test('Chặn đầu vào sai trước khi gọi Gemini', async () => {
  let calls = 0;
  await withApi(async () => { calls++; return valid; }, async post => {
    for (const text of ['', 77, ' '.repeat(24), 'A'.repeat(MAX_TEXT + 1)]) {
      assert.equal((await post({ text, tone })).status, 400);
    }
    assert.equal((await post({ ...input, tone: 'khác' })).status, 400);
    assert.equal((await post({ text: 'x'.repeat(150000), tone })).status, 413);
    assert.equal(calls, 0);
  });
});

test('Phản hồi thành công không cache, giới hạn theo IP', async () => {
  await withApi(async () => valid, async post => {
    const first = await post(input);
    assert.equal(first.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await first.json(), valid);
    for (let i = 1; i < 6; i++) assert.equal((await post(input)).status, 200);
    assert.equal((await post(input)).status, 429);
  });
});

test('Xử lý thiếu cấu hình, phản hồi trống và lỗi phía nhà cung cấp', async () => {
  await withApi(undefined, async post => assert.equal((await post(input)).status, 503));
  await withApi(async () => null, async post => assert.equal((await post(input)).status, 502));
  await withApi(async () => { throw new Error(input.text); }, async post => {
    const res = await post(input);
    assert.equal(res.status, 502);
    assert.ok(!(await res.text()).includes(input.text));
  });
});

test('Cùng CV tạo yêu cầu Gemini mới với cấu hình chấm điểm nhất quán', async t => {
  const requests: unknown[] = [];
  t.mock.method(globalThis, 'fetch', async (resource: RequestInfo | URL, init?: RequestInit) => {
    const body = await new Request(resource, init).json();
    requests.push(body);
    assert.equal(body.generationConfig.temperature, 0);
    assert.equal(body.generationConfig.seed, 42);
    assert.equal(body.generationConfig.responseSchema.propertyOrdering[0], 'skillsAnalysis');
    return Response.json({
      candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(assessment) }] } }],
    });
  });
  const analyze = createAnalyzer('local-test-only', 'gemini-3-flash-preview')!;
  for (let i = 0; i < 2; i++) assert.deepEqual(await analyze(input.text), assessment);
  assert.equal(requests.length, 2);
  assert.deepEqual(requests[0], requests[1]);
});
