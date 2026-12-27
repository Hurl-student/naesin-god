// 브라우저 쪽 AI 연결. 키를 모르고, 같은 주소의 /api/ai 서버에만 말을 건다.
const err = (code, m) => Object.assign(new Error(m || code), { code });
const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(b); });
async function turn(body, signal, onText) {
  let r; try { r = await fetch('/api/ai', { method: 'POST', signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); } catch (e) { throw e.name === 'AbortError' ? e : err('offline'); }
  if (!r.ok) throw err((await r.json().catch(() => ({}))).code || (r.status === 413 ? 'too_big' : 'failed'));
  const rd = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '', text = '';
  for (;;) {
    const { value, done } = await rd.read(); if (done) throw err('failed', 'cut'); buf += value;
    for (let i; (i = buf.indexOf('\n')) >= 0;) { const x = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (x.error) throw err(x.error); if (x.t) { text += x.t; onText?.({ text, delta: x.t }); } if (x.done) return x.done; }
  }
}
// 서버에 키가 준비돼 있을 때만 AI를 돌려준다
export async function serverAI() {
  if (!(await fetch('/api/ai').then(r => r.ok ? r.json() : null).catch(() => null))?.ready) return null;
  const run = async (input, o = {}) => {
    const messages = typeof input === 'string' ? [{ role: 'user', content: input }] : input.map(m => ({ ...m }));
    if (o.images?.length) { const l = messages.at(-1); l.content = [...await Promise.all(o.images.map(async b => ({ type: 'image', source: { type: 'base64', media_type: b.type || 'image/jpeg', data: await b64(b) } }))), { type: 'text', text: l.content }]; }
    const tools = o.tools?.map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema }));
    for (let n = 0; n < 8; n++) {
      const m = await turn({ messages, tools, tier: o.modelTier }, o.signal, o.onText);
      if (m.stop === 'refusal') throw err('failed', 'refusal');
      if (m.stop !== 'tool_use') return { text: m.content.filter(b => b.type === 'text').map(b => b.text).join(''), truncated: m.stop === 'max_tokens' };
      messages.push({ role: 'assistant', content: m.content });
      const out = []; for (const u of m.content.filter(b => b.type === 'tool_use')) { let c, bad = false; try { c = await o.tools.find(t => t.name === u.name).execute(u.input || {}); } catch (e) { c = String(e?.message || e); bad = true; } out.push({ type: 'tool_result', tool_use_id: u.id, content: typeof c === 'string' ? c : JSON.stringify(c ?? null), is_error: bad }); }
      messages.push({ role: 'user', content: out });
    }
    throw err('failed', 'loop');
  };
  run.json = async (input, o) => { const { text } = await run(input, o), a = text.search(/[[{]/), z = Math.max(text.lastIndexOf(']'), text.lastIndexOf('}')); try { return JSON.parse(text.slice(a, z + 1)); } catch { throw err('failed', 'json'); } };
  run.limits = async () => ({ images: true });
  return run;
}
