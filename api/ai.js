// AI 서버. API 키는 서버의 환경 변수(ANTHROPIC_API_KEY)에만 있고 브라우저로 나가지 않는다.
import Anthropic from '@anthropic-ai/sdk';
export const config = { maxDuration: 300 };
const MODEL = process.env.AI_MODEL || 'claude-opus-5-6';
const PER_10MIN = +(process.env.AI_LIMIT_PER_10MIN || 60), MAX_BODY = 4_300_000;
const SYSTEM = '너는 한국 중고등학생의 내신 공부 앱 "내신의 신"의 학습 도우미다. 학교 공부, 시험 준비, 공부 일정과 관련된 일만 돕는다. 관련 없는 요청은 짧게 거절한다. 자연스러운 한국어로 답하고, 확실하지 않은 사실은 지어내지 않는다.';
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const hits = new Map();
function limited(ip) {
  const now = Date.now(), l = (hits.get(ip) || []).filter(t => now - t < 600_000);
  if (hits.size > 5000) hits.clear();
  if (l.length >= PER_10MIN) return true;
  l.push(now); hits.set(ip, l); return false;
}
const codeOf = e => e instanceof Anthropic.RateLimitError ? 'rate_limited' : e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError ? 'bad_key' : e instanceof Anthropic.BadRequestError && /credit/i.test(e.message) ? 'no_credit' : 'failed';

export function GET() { return json({ ready: !!process.env.ANTHROPIC_API_KEY }); }

export async function POST(req) {
  if (!process.env.ANTHROPIC_API_KEY) return json({ code: 'no_key' }, 503);
  // 다른 사이트가 이 서버를 가져다 쓰지 못하게 한다
  let from = ''; try { from = new URL(req.headers.get('origin')).host; } catch {}
  if (from !== (req.headers.get('x-forwarded-host') || req.headers.get('host'))) return json({ code: 'failed' }, 403);
  if (limited((req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim())) return json({ code: 'rate_limited' }, 429);
  const raw = await req.text(); if (raw.length > MAX_BODY) return json({ code: 'too_big' }, 413);
  let b; try { b = JSON.parse(raw); } catch { return json({ code: 'failed' }, 400); }
  if (!Array.isArray(b?.messages) || !b.messages.length || b.messages.length > 60 || b.messages.some(m => m?.role !== 'user' && m?.role !== 'assistant')) return json({ code: 'failed' }, 400);
  const tools = Array.isArray(b.tools) ? b.tools.slice(0, 20).map(t => ({ name: String(t.name), description: String(t.description || ''), input_schema: { required: [], ...t.input_schema, type: 'object' } })) : [];
  const stream = new Anthropic().beta.messages.stream({
    model: MODEL, max_tokens: tools.length ? 8000 : 24000, system: SYSTEM, messages: b.messages,
    output_config: { effort: b.tier === 'complex' ? 'medium' : 'low' }, ...(tools.length ? { tools } : {}),
    betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
  }, { signal: req.signal });
  const enc = new TextEncoder();
  return new Response(new ReadableStream({
    async start(c) {
      const send = o => { try { c.enqueue(enc.encode(JSON.stringify(o) + '\n')); } catch {} };
      const beat = setInterval(() => send({ wait: 1 }), 5000);
      stream.on('text', t => send({ t }));
      try { const m = await stream.finalMessage(); send({ done: { content: m.content, stop: m.stop_reason } }); }
      catch (e) { console.error('AI', e?.status, e?.message); send({ error: codeOf(e) }); }
      clearInterval(beat); try { c.close(); } catch {}
    },
    cancel() { stream.abort(); },
  }), { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store, no-transform' } });
}
