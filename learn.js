// 학습 계산: 개념별 기억 상자, 준비도, 오늘의 항로, AI 없이 만드는 기본 문제
import {get,put,all,subs,mats,points,due,wrongs,prof,gap,today,addD} from './app.js';
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const key=t=>String(t??'').toLowerCase().replace(/[\s.,·()'"‘’]/g,'').slice(0,60),GAPS=[0,1,3,7,14,30];
const memo=sid=>get('mem-'+sid)?.c||{};
// 맞히면 상자가 올라가 간격이 1·3·7·14·30일로 늘고, 시험 전날에는 한 번 더 나온다
export function learn(sid,list){const s=get(sid);if(!s||!list.length)return;const c={...memo(sid)};for(const [name,ok] of list){const k=key(name);if(!k)continue;const m={b:0,...c[k]};m.b=ok?Math.min(5,m.b+1):0;m.due=addD(today(),GAPS[m.b]);if(s.exam&&gap(s.exam)>1&&m.due>=s.exam)m.due=addD(s.exam,-1);c[k]=m}put({id:'mem-'+sid,k:'mem',sid,c,demo:!!prof().demo})}
export const cardDue=sid=>points(mats(sid)).filter(p=>{const m=memo(sid)[key(p.t)];return !m||m.due<=today()});
export function readiness(sid){const ms=mats(sid),ps=points(ms),c=memo(sid),done=all('set').filter(x=>x.sid===sid&&x.score!=null).sort((a,b)=>b.at-a.at).slice(0,3),w=wrongs(sid).length;
 const read=ms.length?ms.filter(m=>m.read).length/ms.length:0,mem=ps.length?ps.reduce((n,p)=>n+Math.min(1,(c[key(p.t)]?.b||0)/4),0)/ps.length:0,test=done.length?done.reduce((n,x)=>n+x.score,0)/done.length/100:0,fix=done.length?1/(1+w*.15):0;
 return {all:Math.round((read*.25+mem*.4+test*.25+fix*.1)*100),parts:[['자료 읽기',read],['개념 암기',mem],['최근 시험',test],['오답 정리',fix]]}}
export function route(){const r=[],w=due();if(w.length)r.push({a:'mode',v:'wrong',s:get(w[0].sid),t:`오답 ${w.length}개 다시 풀기`,min:Math.max(3,Math.ceil(w.length*1.3))});
 const l=subs().filter(s=>mats(s.id).length&&!(s.exam&&s.exam<today())).map(s=>({s,r:readiness(s.id).all,d:s.exam?gap(s.exam):40})).sort((a,b)=>(100-b.r)/(b.d+4)-(100-a.r)/(a.d+4));
 l.slice(0,2).forEach(({s})=>{const m=mats(s.id).find(x=>!x.read),c=cardDue(s.id).length;if(m)r.push({a:'mat',v:m.id,s,t:m.title+' 읽기',min:Math.max(3,Math.ceil((m.text?.length||0)/350+(m.points?.length||0)*.5))});if(c)r.push({a:'deck',v:s.id,s,t:`카드 ${Math.min(20,c)}장 돌리기`,min:Math.max(2,Math.ceil(Math.min(20,c)*.35))});r.push({a:'quick',v:s.id,s,t:'AI 새 문제 5개',min:6})});return r.slice(0,5)}
export const nearest=(ps,t)=>{const k=key(t);return ps.find(p=>key(p.t)===k)?.t||[...ps].sort((a,b)=>b.t.length-a.t.length).find(p=>k.includes(key(p.t)))?.t||String(t).slice(0,30)};
export function localQs(ps, mode, n, form) {
  const P = [...new Map(ps.map(p => [p.t, p])).values()], out = [], pool = shuf(P);
  const kinds = mode === 'ox' ? ['ox'] : form === '주관식' ? ['short'] : form === '섞어서' ? ['term', 'short', 'wrong', 'combo'] : ['term', 'def', 'wrong', 'combo'];
  const others = p => shuf(P.filter(x => x.t !== p.t && x.d !== p.d));
  for (let i = 0; out.length < n && i < n * 3; i++) {
    const p = pool[i % pool.length]; if (!p) break; if (i >= pool.length * kinds.length) break;
    let k = kinds[(i + (i / pool.length | 0)) % kinds.length]; const o = others(p), base = { concept: p.t, why: `${p.t}: ${p.d}`, box: '' };
    if ((k === 'term' || k === 'def' || k === 'wrong') && o.length < 4) k = o.length >= 2 ? 'combo' : 'short';
    if (k === 'combo' && o.length < 2) k = 'short';
    if (k === 'ox') { const yes = !o.length || Math.random() < .5; out.push({ ...base, type: 'ox', q: `${p.t}: ${yes ? p.d : o[0].d}`, choices: ['맞다', '틀리다'], a: yes ? 0 : 1 }); }
    else if (k === 'short') out.push({ ...base, type: 'short', q: '다음 설명에 해당하는 용어를 쓰시오.', box: p.d, a: p.t });
    else if (k === 'term') { const c = shuf([p, ...o.slice(0, 4)]); out.push({ ...base, type: 'mc', q: '다음 설명에 해당하는 것으로 가장 적절한 것은?', box: p.d, choices: c.map(x => x.t), a: c.indexOf(p) }); }
    else if (k === 'def') { const c = shuf([p, ...o.slice(0, 4)]); out.push({ ...base, type: 'mc', q: `‘${p.t}’에 대한 설명으로 옳은 것은?`, choices: c.map(x => x.d), a: c.indexOf(p) }); }
    else if (k === 'wrong') { const c = shuf([{ t: p.t, d: o[0].d, x: 1 }, ...o.slice(1, 5).map(x => ({ t: x.t, d: x.d }))]); if (c.length < 5) continue; out.push({ ...base, why: `${p.t}의 바른 뜻은 ‘${p.d}’이에요. 선지의 설명은 ‘${o[0].t}’의 뜻이에요.`, type: 'mc', q: '용어와 설명의 연결이 옳지 않은 것은?', choices: c.map(x => `${x.t}: ${x.d}`), a: c.findIndex(x => x.x) }); }
    else { // ㄱㄴㄷ 조합
      const t = shuf([p, o[0], o[1]]), ok = t.map(() => Math.random() < .5); if (!ok.some(Boolean)) ok[Math.random() * 3 | 0] = true;
      const st = t.map((x, j) => `${'ㄱㄴㄷ'[j]}. ${x.t}: ${ok[j] ? x.d : t[(j + 1) % 3].d}`), sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]], nm = s => s.map(j => 'ㄱㄴㄷ'[j]).join(', ');
      const right = ok.map((v, j) => v ? j : -1).filter(j => j >= 0), pick = shuf(sets.filter(s => nm(s) !== nm(right))).slice(0, 4).concat([right]).sort((a, b) => a.length - b.length || a[0] - b[0] || (a[1] ?? 0) - (b[1] ?? 0));
      out.push({ ...base, type: 'mc', q: '<보기>에서 옳은 것만을 있는 대로 고른 것은?', box: '<보기>\n' + st.join('\n'), choices: pick.map(nm), a: pick.indexOf(right), why: t.map((x, j) => `${'ㄱㄴㄷ'[j]}. ${ok[j] ? '옳아요' : `틀려요. ${x.t}: ${x.d}`}`).join('\n') });
    }
  }
  return out.slice(0, n);
}

