/* 맨 아래의 한마디. 가까이 내려왔을 때만 불러오고, 남의 글은 언제나 글자 그대로만 넣는다 */
(() => {
  const sec = document.querySelector('#note'); if (!sec) return;
  const $ = s => sec.querySelector(s), API = sec.dataset.src, SITE = sec.dataset.key, form = $('form'), say = $('#note-say'), who = $('#note-who'), left = $('.n-left'), list = $('ol'), older = $('.n-older'), msg = $('.n-msg'), send = $('form button'), MINE = 'notes-mine', FIRST = 8;
  const WHY = { empty: '닉네임과 한마디를 모두 적어 주세요.', long: '닉네임은 12자, 한마디는 60자까지 적을 수 있어요.', link: '링크는 남길 수 없어요.', contact: '전화번호나 메일 같은 연락처는 남길 수 없어요.', swear: '거친 말은 빼고 다시 적어 주세요.', often: '조금 쉬었다가 다시 남겨 주세요.', same: '같은 한마디를 이미 남기셨어요.', full: '오늘은 한마디가 가득 찼어요. 내일 다시 들러 주세요.', closed: '지금은 한마디를 받지 않고 있어요.', human: '사람인지 확인하지 못했어요. 잠시 뒤 다시 눌러 주세요.' }, DOWN = '지금은 연결이 되지 않아요. 잠시 뒤 다시 해 주세요.';
  const mine = () => { try { return JSON.parse(localStorage.getItem(MINE)) || {}; } catch { return {}; } }, keep = m => { try { localStorage.setItem(MINE, JSON.stringify(m)); } catch { } };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, size = s => [...s.trim()].length;
  const when = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  let rest = [], last = 0, more = false;
  const line = (n, i = 0, held) => {
    const li = el('li'), f = el('i', 'n-face'), m = el('p', 'n-m'), t = el('time', '', when.format(n.at)); f.style.setProperty('--c', n.doll % 9); f.style.setProperty('--r', Math.floor(n.doll / 9)); li.style.setProperty('--i', i); t.dateTime = new Date(n.at).toISOString(); m.append(el('b', '', n.name), t); if (held) m.append(el('span', '', '살펴본 뒤 모두에게 보여요'));
    if (mine()[n.id]) { const x = el('button', '', '지우기'); x.type = 'button'; x.onclick = async () => { if (!x.dataset.sure) { x.dataset.sure = 1; x.textContent = '정말 지울까요?'; setTimeout(() => { delete x.dataset.sure; x.textContent = '지우기'; }, 4000); return; } x.disabled = true; const m = mine(), r = await fetch(API + n.id, { method: 'DELETE', headers: { 'x-key': m[n.id] } }).catch(() => null); if (r?.ok) { delete m[n.id]; keep(m); li.remove(); blank(); } else { x.disabled = false; msg.textContent = DOWN; } }; m.append(x); }
    li.append(f, el('p', 'n-b', n.body), m); return li;
  };
  const hint = body => { const li = line({ id: '', at: Date.now(), name: '', body, doll: 10 }); li.className = 'n-none'; li.lastChild.remove(); list.replaceChildren(li); };
  const blank = () => { const e = $('.n-none'); if (list.children.length > (e ? 1 : 0)) e?.remove(); else if (!e) hint('아직 조용하네요. 첫 한마디를 들려주세요.'); };
  const reveal = n => { rest.splice(0, n).forEach((x, i) => list.append(line(x, i))); older.hidden = !rest.length && !more; };
  const load = async () => { let d = null; for (let i = 0; i < 2 && !d; i++) { if (i) await new Promise(r => setTimeout(r, 2500)); const r = await fetch(API + (last ? '?before=' + last : '')).catch(() => null); d = r?.ok ? await r.json().catch(() => null) : null; } if (!d) { if (last) msg.textContent = DOWN; else hint('지금은 한마디를 불러오지 못했어요.'); return null; } rest.push(...d.notes); more = d.more; last = d.notes.at(-1)?.at ?? last; return d; };
  older.onclick = async () => { older.disabled = true; if (rest.length < FIRST && more) await load(); reveal(FIRST); older.disabled = false; };
  /* 사람인지 확인(Cloudflare Turnstile)은 글을 쓰기 시작할 때만 불러온다 */
  let guard; const wake = () => guard ??= !SITE ? Promise.resolve(null) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = () => ok(window.turnstile); s.onerror = () => { guard = null; no(); }; document.head.append(s); });
  const token = async () => { const T = await wake(); if (!T) return ''; const box = $('.n-guard'); box.replaceChildren(el('div')); return new Promise((ok, no) => { const id = T.render(box.firstChild, { sitekey: SITE, appearance: 'interaction-only', language: 'ko', callback: t => { ok(t); setTimeout(() => { T.remove(id); box.replaceChildren(); }, 0); }, 'error-callback': () => { no(); return true; } }); }); };
  /* 확인은 몇 초 걸리므로 적는 동안 미리 끝내 둔다. 확인표는 한 번만 쓸 수 있고 5분이면 낡는다 */
  let got = null; const ready = () => { if (got && Date.now() - got.at < 24e4) return got.t; const g = got = { at: Date.now(), t: token() }; g.t.catch(() => { if (got === g) got = null; }); return g.t; };
  form.addEventListener('focusin', () => { ready().catch(() => { }); });
  const count = () => { const n = size(say.value); left.textContent = `${n}/60`; }; say.addEventListener('input', () => { count(); msg.textContent = ''; }); who.addEventListener('input', () => { msg.textContent = ''; }); count(); try { who.value = localStorage.getItem('notes-who') || ''; } catch { }
  form.addEventListener('submit', async e => {
    e.preventDefault(); const body = say.value.trim(), name = who.value.trim(); if (!body || !name) { msg.textContent = WHY.empty; (body ? who : say).focus(); return; } if (size(body) > 60 || size(name) > 12) { msg.textContent = WHY.long; return; }
    send.disabled = true; msg.textContent = '보내는 중이에요.'; try {
      const t = await ready().catch(() => null); got = null; if (t === null) throw 'human'; const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, body, token: t }) }).catch(() => null), d = await r?.json().catch(() => null); if (!r?.ok) throw d?.error || 'down';
      const m = mine(); m[d.note.id] = d.key; keep(m); try { localStorage.setItem('notes-who', name); } catch { } sec.classList.add('in'); list.prepend(line(d.note, 0, d.held)); blank(); say.value = ''; count(); msg.textContent = d.held ? '고맙습니다. 잠깐 살펴본 뒤 모두에게 보여 드릴게요.' : '고맙습니다. 한마디를 잘 받았어요.'; const box = list.firstChild.getBoundingClientRect(); if (box.top < 70 || box.bottom > innerHeight) list.firstChild.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    } catch (w) { msg.textContent = WHY[w] || DOWN; } send.disabled = false;
  });
  const near = new IntersectionObserver(async ([x]) => { if (!x.isIntersecting) return; near.disconnect(); const d = await load(); if (!d) return; reveal(FIRST); blank(); if (!d.open) { form.inert = true; form.style.opacity = .5; msg.textContent = WHY.closed; } seen.observe(list); }, { rootMargin: '900px' }), seen = new IntersectionObserver(([x]) => { if (x.isIntersecting) { sec.classList.add('in'); seen.disconnect(); } }, { rootMargin: '0px 0px -12%' }); near.observe(sec);
})();
