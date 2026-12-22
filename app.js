(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (p, a, b) => clamp((p - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
  const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out = t => 1 - Math.pow(1 - t, 3);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, FONT = '"Wanted Sans Variable","Wanted Sans","Malgun Gothic",sans-serif';
  const G = window.GATE_DATA, M = window.MORE_DATA, VW = () => document.documentElement.clientWidth, tall = () => innerWidth / innerHeight < .8;   // VW: 스크롤바를 뺀 실제 폭
  const ORDER = [7, 5, 3, 1, 0, 2, 4, 6, 8];   // 가운데 사람(다섯 번째)부터 양옆으로 모인다
  let still = false; const seen = new Map();
  const watch = (el, m = '20%') => { seen.set(el, false); new IntersectionObserver(e => e.forEach(x => seen.set(el, x.isIntersecting)), { rootMargin: m }).observe(el); return () => seen.get(el); };
  const prog = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  const track = (keys, p) => { let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++; const [a, A] = keys[i], [b, B] = keys[i + 1], t = io(seg(p, a, b)); return A.map((v, k) => mix(v, B[k], t)); };
  const pic = (canvas, src) => { const i = new Image(); i.src = src; i.alt = canvas.getAttribute('aria-label') || ''; canvas.replaceWith(i); };
  const people = () => ({ src: G.people, mask: G.mask, ...G.info.people, order: ORDER });
  const glow = n => 1 / (1 + .1 * Math.max(0, n - 1));   // 사람이 늘수록 등불 하나는 약하게. 얼굴이 하얗게 날아가지 않는다
  const clock = () => { let last = 0, t = 0; return now => { const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; if (!still && !calm) t += dt; return [t, dt]; }; };

  /* ── 글자 창 ──
     바탕을 칠하고 「산책」 모양으로 구멍을 낸다. 확대해도 글자 가장자리가 또렷하다.
     AIM 은 장면을 글자에 맞추는 자리다(글자 크기를 1로 볼 때 그림 화소 하나의 크기, 다섯째 사람의 가로 자리, 발 높이).
     얼굴이 온전히 보이거나 아예 안 보이는 자리를 계산으로 골랐다. 반쯤 걸리는 얼굴이 없다. */
  const AIM = { hero: [.0032, 1.14, -.362], heroTall: [.0044, .68, -.2], last: [.002, .712, -.434], lastTall: [.00458, -.488, .026] };
  const TOP = -.81, LOW = .1, W1 = .864, W2 = .805, STEM = [.675, -.455], GAP = .05;
  const fit = b => { const h = LOW - TOP, w = b.stack ? W1 : W1 + W2 + .035, hh = b.stack ? h * 2 + GAP : h, fs = Math.min(b.w / w, b.h / hh); return { fs, stack: b.stack, ox: b.x + (b.w - fs * w) * (b.ax || 0), oy: b.y + (b.h - fs * hh) * (b.ay || 0) - TOP * fs }; };
  const aim = (g, m, W, H) => { const S = m[0] * g.fs; return [393 + (W / 2 - g.ox - m[1] * g.fs) / S, 300 + (H / 2 - g.oy - m[2] * g.fs) / S, W / S]; };
  function letters(c, g, zoom = 0) {
    const d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, w = Math.round(W * d), h = Math.round(H * d); if (c.width !== w) c.width = w; if (c.height !== h) c.height = h;
    const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); if (zoom >= 1) return;
    x.fillStyle = '#f4f6f2'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.textBaseline = 'alphabetic';
    const { fs, ox, oy, stack } = g, sx = ox + STEM[0] * fs, sy = oy + STEM[1] * fs, S = Math.exp(Math.log(Math.max(W / (fs * .165), H / (fs * .58)) * 1.08) * zoom), t = io(clamp(zoom * 1.12)), cx = mix(sx, W / 2, t), cy = mix(sy, H / 2, t);
    x.translate(cx, cy); x.scale(S, S); x.translate(-sx, -sy); x.font = `1000 ${fs}px ${FONT}`; x.fillText('산', ox, oy); x.fillText('책', stack ? ox + .03 * fs : ox + (W1 + .035) * fs, stack ? oy + (LOW - TOP + GAP) * fs : oy);
  }

  /* ── 1막: 밤길 ── */
  async function film() {
    const sec = $('#film'), near = watch(sec), cv = $('#night'), cut = $('#cut'), view = $('#view'), hello = $('#hello'), bar = $('#bar'), caps = $$('.cap').map(e => ({ e, a: +e.dataset.a, b: +e.dataset.b }));
    const [s] = await Promise.all([PixelScene.create(cv, { image: G.empty, people: people() }).catch(() => null), Promise.race([document.fonts.load('1000 100px "Wanted Sans Variable"', '산책'), new Promise(r => setTimeout(r, 2600))]).catch(() => { })]);
    if (!s) pic(cv, 'img/night_nine.webp'); sec.classList.add('ready');
    const heads = $('#heads'), talk = [[4, '같이 걸으실래요?', .37, .46], [0, '오늘 밤공기 좋네요', .685, .785], [3, '사냥 가실 분?', .7, .785], [6, '저요, 저요', .715, .785], [8, '저도 끼워 주세요', .73, .785], ['seat', '여기, 비어 있어요', .85, .955]].map(([i, t, a, b], n) => { const e = document.createElement('div'); e.className = 'say pop'; e.textContent = t; heads.append(e); return { i, e, a, b, n }; });
    if (calm) { caps.forEach(c => c.e.remove()); heads.remove(); }
    let P = 0, t0 = performance.now(), zoomWas = -1, size = 0, g, keys; const tick = clock();
    const layout = () => {
      const W = VW(), H = innerHeight, T = tall(), low = innerHeight - hello.offsetTop + (T ? 20 : 12); g = fit(T ? { x: 20, y: 62, w: W - 40, h: H - 62 - low, stack: true } : { x: W * .032, y: 66, w: W * .936, h: H - 66 - low, ay: .5 });
      const h0 = aim(g, T ? AIM.heroTall : AIM.hero, W, H), c = (x, y, w) => T ? [x, 245 + .1 * w * H / W, w] : [x, y, w];
      keys = [[0, h0], [.05, h0], ...(T ? [[.17, c(393, 0, 470)], [.33, c(393, 0, 430)], [.4, c(393, 0, 200)], [.63, c(393, 0, 476)], [.775, c(393, 0, 476)], [.865, c(632, 0, 236)], [.957, c(632, 0, 236)], [1, c(632, 0, 276)]] : [[.17, c(393, 226, 660)], [.33, c(393, 236, 560)], [.4, c(393, 246, 330)], [.63, c(393, 232, 640)], [.775, c(393, 236, 600)], [.865, c(556, 262, 384)], [.957, c(556, 262, 384)], [1, c(556, 256, 496)]])];
    };
    return now => {
      const [time, dt] = tick(now), goal = calm ? 0 : prog(sec), T = tall(), k = VW() * 1e4 + innerHeight, moved = k !== size; if (moved) { size = k; layout(); }
      P += (goal - P) * (1 - Math.exp(-dt * 10)); if (Math.abs(goal - P) < 1e-4) P = goal;
      const zoom = seg(P, .02, .165); if (zoom !== zoomWas || moved) { letters(cut, g, io(zoom) * .35 + zoom * .65); zoomWas = zoom; } cut.style.visibility = zoom >= 1 ? 'hidden' : '';
      hello.style.opacity = 1 - seg(P, .005, .035); hello.style.visibility = P > .036 ? 'hidden' : ''; view.style.setProperty('--shade', seg(P, .17, .22));
      const inset = seg(P, .165, .205), end = io(seg(P, .957, 1)), gap = (T ? 8 : 14) * out(inset); view.style.clipPath = inset ? `inset(${gap + end * innerHeight * .1}px ${gap + end * VW() * (T ? .07 : .11)}px ${gap}px round ${(T ? 20 : 26) * inset}px)` : '';
      const intro = calm ? 9 : clamp((now - t0 - 450) / 300, 0, 9), n = P < .2 ? intro * (1 - seg(P, .13, .195)) : seg(P, .355, .385) + 8 * seg(P, .47, .635), cam = track(keys, P);
      if (s && near()) { s.set({ cam: { x: cam[0], y: cam[1], w: cam[2] }, edge: T ? 90 : 0, night: 1, people: n, peoplePower: glow(n), peopleRadius: 112 + n * 7, focus: { y: 235, range: mix(T ? 260 : 92, 92, seg(P, .03, .14)) }, mist: mix(.75, .3, clamp(n / 9)), flies: .9, seat: seg(P, .81, .86), lights: [{ x: 368, y: 70, r: 150, p: .34 * (1 - clamp(n / 9) * .4), c: [1, .8, .55] }, ...(T && P < .14 ? [[330, 430], [470, 520], [400, 470]].map(q => ({ x: q[0], y: q[1], r: 190, p: .42 * clamp(n / 5) * (1 - seg(P, .02, .13)), c: [.95, 1, .74] })) : [])] }); s.render(time + 3); }
      caps.forEach(c => { c.e.classList.toggle('on', P >= c.a && P < c.b); c.e.classList.toggle('off', P >= c.b); });
      if (s && s.view && !calm) talk.forEach(q => { const on = P >= q.a && P < q.b; q.e.classList.toggle('on', on); if (P < q.a - .05 || P > q.b + .05) return; const x = q.i === 'seat' ? 633 : G.info.people.cx[q.i], v = s.toScreen(x, q.i === 'seat' ? 236 : 180), w = q.e.offsetWidth, tx = clamp(v.x - 18, 14, VW() - w - 14), up = T ? [0, 54, 108, 54, 0, 0][q.n] : 0; q.e.style.setProperty('--tx', clamp(v.x - tx, 16, w - 18) + 'px'); q.e.style.translate = `${tx}px ${v.y - q.e.offsetHeight - 12 - up}px`; });
      const r = sec.getBoundingClientRect(); bar.classList.toggle('dark', zoom > .6 && end < .3 && r.bottom > 64); bar.classList.toggle('named', P > .12 || r.bottom < 64); bar.classList.toggle('solid', r.bottom < 64);
    };
  }

  /* ── 도트가 인형이 된다 ──
     인형 사진은 도트 단체 사진과 똑같은 자리에 서 있다. DOLL 은 도트 한 화소가 인형 사진에서 차지하는 크기와 시작 자리(스물일곱 명의 자리를 맞춰 계산했다).
     왼쪽부터 한 칸씩 「도트 사진 → 굵은 화소의 인형 → 잔 화소 → 진짜 펠트」로 바뀐다. */
  const DOLL = { w: 2688, h: 1512, k: 5.179, x: 1.35, y: 147.4 };
  const dollPhoto = c => {
    const x = c.getContext('2d'); let im = null, lo, mid, asked = false, key = '';
    const shrink = (i, w) => { const a = document.createElement('canvas'); a.width = w; a.height = Math.round(w * 9 / 16); const q = a.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(i, 0, 0, a.width, a.height); return a; };
    const rnd = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
    return {
      ask() { if (asked) return; asked = true; const i = new Image(); i.onload = () => { lo = shrink(i, 519); mid = shrink(i, 1038); im = i; }; i.onerror = () => { asked = false; }; i.src = 'img/dolls.webp'; },
      ready: () => !!im,
      draw(d, w, h, [cx, cy, rw]) {
        c.style.visibility = im && d > 0 ? '' : 'hidden'; if (!im || d <= 0) { key = ''; return; }
        const D = Math.min(2, devicePixelRatio || 1, 2200 / w), cw = Math.round(w * D), ch = Math.round(h * D), k = [d.toFixed(4), cw, ch, cx.toFixed(1), cy.toFixed(1), rw.toFixed(1)].join(); if (k === key) return; key = k;
        if (c.width !== cw) c.width = cw; if (c.height !== ch) c.height = ch;
        const rh = rw * h / w, sx = cx - rw / 2, sy = cy - rh / 2, put = (s, X, Y, BW, BH) => { const f = s.width / DOLL.w; x.imageSmoothingEnabled = s === im; x.imageSmoothingQuality = 'high'; x.drawImage(s, (sx + X / cw * rw) * f, (sy + Y / ch * rh) * f, BW / cw * rw * f, BH / ch * rh * f, X, Y, BW, BH); };
        if (d >= 1) return put(im, 0, 0, cw, ch);
        x.clearRect(0, 0, cw, ch); const n = tall() ? 16 : 34, b = cw / n, rows = Math.ceil(ch / b);
        for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
          const l = (d - i / n * .66 - rnd(i, j) * .14) / .2; if (l <= 0) continue;
          const X = Math.round(i * b), Y = Math.round(j * b), BW = Math.round((i + 1) * b) - X, BH = Math.min(ch, Math.round((j + 1) * b)) - Y; if (BH <= 0) continue;
          put(l < .4 ? lo : l < .8 ? mid : im, X, Y, BW, BH); if (l < .5) { x.fillStyle = `rgba(255,236,190,${((.5 - l) * .9).toFixed(3)})`; x.fillRect(X, Y, BW, BH); }
        }
      }
    };
  };

  /* ── 출연진 ── [생김새, 도트 얼굴 x·y, 인형 얼굴 x·y]. 마우스를 올리거나 손가락으로 누른 사람을, 가만히 두면 한 사람씩 돌아가며 보여 준다 */
  const CAST = [['음표를 든 민머리',86,67,438,465],['회색 두건',130,67,680,455],['올백 머리 초록 옷',175,66,906,445],['갈색 말총머리',220,66,1133,440],['금빛 여신',261,33,1344,250],['삿갓 쓴 긴 수염',443,66,2262,480],['빨간 머리 도끼창',41,112,222,695],['자주색 모자',86,107,455,690],['하얀 뾰족머리',130,112,682,700],['검은 뾰족머리',176,111,905,720],['하얀 두건',220,112,1145,710],['낫을 든 갈색 머리',262,110,1384,690],['십자 문양 기사',310,110,1612,715],['초록 갑옷 민머리',353,110,1849,700],['파란 옷 흰 수염',443,107,2256,740],['삿갓 쓴 나그네',488,110,2509,690],['초록 치마 칼잡이',41,156,226,985],['흰 부채 파란 두건',86,155,452,1000],['초록 긴 머리',130,155,690,985],['노란 옷 안대',175,152,915,980],['눈꽃 든 흰 수염',220,152,1150,1010],['은발 빨간 옷',263,157,1379,960],['빨간 옷 단발',310,156,1606,985],['하늘색 곱슬머리',354,156,1839,985],['주홍 한복',398,157,2062,975],['파란 부채 검은 옷',443,156,2279,980],['수레바퀴 지팡이',488,155,2524,985]];
  const castShow = el => {
    const tag = $('#cast'), name = $('span', tag), pen = $('canvas', tag).getContext('2d'), sheet = new Image(); sheet.src = M.hall;
    let who = -1, next = 0, turn = 3, hover = false, touch = false, live = false, v = null, box = [1, 1];
    const put = i => { if (i === who) return; who = i; tag.classList.remove('on'); if (i < 0) return; const [n, a, b] = CAST[i]; pen.imageSmoothingEnabled = false; pen.drawImage(sheet, clamp(a - 22, 0, 473), clamp(b - 22, 0, 178), 44, 44, 0, 0, 44, 44); name.textContent = n; void tag.offsetWidth; tag.classList.add('on'); };
    const at = e => { const r = el.getBoundingClientRect(), k = v[2] / r.width, X = v[0] + (e.clientX - r.left) * k, Y = v[1] + (e.clientY - r.top) * k; let i = -1, d = 210 * 210; CAST.forEach((c, j) => { const D = (X - c[3]) ** 2 + ((Y - c[4] - 50) * .8) ** 2; if (D < d) { d = D; i = j; } }); return i; };
    el.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; });
    el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && live) { hover = true; put(at(e)); } });
    el.addEventListener('pointerleave', () => { if (hover) { hover = false; next = 0; put(-1); } });
    return {
      tap(e) { if (!touch || !live) return false; put(at(e)); next = performance.now() + 4200; return true; },
      draw(on, view, w, h) {
        live = on; v = view; box = [w, h]; if (!on) { put(-1); next = performance.now() + 700; return; }
        const now = performance.now(); if (!hover && now > next) { if (still) put(-1); else for (let n = 0; n < 27; n++) { turn = (turn + 8) % 27; const x = CAST[turn][3]; if (x > v[0] + 120 && x < v[0] + v[2] - 120) { put(turn); break; } } next = now + 2600; }
        if (who < 0) return; const k = w / v[2], c = CAST[who], tw = tag.offsetWidth, th = tag.offsetHeight, fx = (c[3] - v[0]) * k, fy = (c[4] - v[1]) * k, x = clamp(fx - tw / 2, 10, w - tw - 10), top = fy - 128 * k - th - 8, under = top < 8;
        tag.classList.toggle('under', under); tag.style.setProperty('--cx', clamp(fx - x, 20, tw - 20) + 'px'); tag.style.translate = `${x}px ${under ? fy + 118 * k + 8 : top}px`;
      }
    };
  };

  /* ── 영화 ── 누르면 불이 꺼지고 화면이 커진다. 화면을 넘기면 멈추고 다시 밝아진다 */
  const V = $('#video'), playB = $('#play'), acts = $('#acts'), nextB = $('#next'), mark = $('#movie'), cine = { open: false, y: 0, there: false, snap: false, seen: false };
  const goTo = (y, now) => lenis ? lenis.scrollTo(y, now ? { immediate: true, force: true } : { duration: .7, force: true }) : scrollTo({ top: y, behavior: now ? 'instant' : 'smooth' });
  const seat = now => { cine.y = Math.round(mark.getBoundingClientRect().top + scrollY); cine.there = false; cine.t = performance.now(); goTo(cine.y, now); };
  const shut = () => { if (!cine.open) return; cine.open = false; V.pause(); V.classList.remove('on'); V.parentNode.classList.remove('wait'); acts.classList.remove('off'); document.body.classList.remove('dim'); $('span', playB).textContent = V.ended || !V.currentTime ? '54초 영화 보기' : '이어서 보기'; };
  const shown = () => { V.parentNode.classList.remove('wait'); V.classList.add('on'); setTimeout(() => { if (cine.open && !document.fullscreenElement) V.focus({ preventScroll: true }); }, 60); };
  V.addEventListener('playing', () => cine.open && shown());
  V.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && cine.open && performance.now() - cine.t0 > 1500) V.controls = true; });
  V.addEventListener('click', () => { if (cine.open && !V.controls) V.controls = true; });
  V.addEventListener('keydown', e => { if (V.controls || e.key === 'Escape' || e.key === 'Tab') { V.controls = true; return; } if (e.key === ' ') { e.preventDefault(); V.paused ? V.play() : V.pause(); } V.controls = true; });
  const start = jump => {
    if (!V.getAttribute('src')) V.src = V.dataset.src; if (V.ended) V.currentTime = 0;
    cine.open = true; cine.t0 = performance.now(); V.controls = false; V.parentNode.classList.add('wait'); acts.classList.add('off'); if (!calm) document.body.classList.add('dim'); if (V.readyState > 2) shown();
    const p = V.play(); if (p) p.catch(e => { if (e.name === 'NotSupportedError') { shut(); tell('영상을 불러오지 못했습니다. 잠시 뒤 다시 눌러 주세요.'); } else if (e.name === 'NotAllowedError') { shown(); V.controls = true; } });
    if (calm) V.scrollIntoView({ block: 'center' }); else { if (jump) cine.snap = true; seat(jump); }
  };
  V.onended = () => setTimeout(() => { if (V.ended && !document.fullscreenElement) { shut(); $('span', playB).textContent = '한 번 더 보기'; nextB.hidden = false; acts.classList.add('done'); setTimeout(() => { if ([V, document.body].includes(document.activeElement)) nextB.focus({ preventScroll: true }); }, 700); } }, 900);
  playB.onclick = e => { e.stopPropagation(); start(false); };
  $$('[data-play]').forEach(b => b.onclick = () => start(true));
  addEventListener('keydown', e => { if (e.key === 'Escape' && cine.open && !document.fullscreenElement) { shut(); playB.focus({ preventScroll: true }); } });
  let wide = innerWidth; const coarse = matchMedia('(pointer:coarse)');   // 휴대폰은 주소창이 접힐 때도 높이가 바뀐다. 그때는 자리를 다시 잡지 않는다
  addEventListener('resize', () => { const same = innerWidth === wide; wide = innerWidth; if (cine.open && !calm && !document.fullscreenElement && !(same && coarse.matches)) seat(true); });
  const stay = () => { if (!cine.open || calm || document.fullscreenElement) return; const off = Math.abs(scrollY - cine.y); if (!cine.there) { if (off < 4 || performance.now() - cine.t > 1500) cine.there = true; } else if (off > innerHeight * .34) shut(); };

  /* ── 2막: 얼굴 하나에서 모두로, 도트에서 인형으로 ── 단체 사진은 517×222 화소 */
  async function chat() {
    const sec = $('#chat'), near = watch(sec), el = $('#hall'), cv = $('canvas', el), box = $('#talk'), h2 = $('h2', sec), reel = $('#reel'), title = $('h2', reel), dolls = dollPhoto($('#dolls')), cast = calm ? null : castShow(el), s = await PixelScene.create(cv, { image: M.hall }).catch(() => null); if (!s) pic(cv, 'img/hall_warm.webp');
    const B = [['q', '뉴비인데 들어가도 돼요?', 6], ['a', '그럼요, 대환영이에요', 26], ['q', '직장인이라 자주 못 와요', 134], ['a', '올 수 있을 때 오세요', 152], ['q', '디스코드 꼭 해야 해요?', 266], ['a', '강제 참여는 하나도 없어요', 310], ['q', '수다 떨어도 돼요?', 398], ['a', '제발 시끄럽게 해 주세요', 414]].map(([k, t, x]) => { const e = document.createElement('p'); e.className = 'say pop' + (k === 'a' ? ' me' : ''); e.textContent = t; box.append(e); return { e, x, up: k === 'q' }; });
    if (calm) { const c = document.createElement('div'), f = document.createElement('div'), i = new Image(); c.className = 'cine'; f.className = 'cineframe'; i.src = 'img/dolls.webp'; i.alt = $('#dolls').getAttribute('aria-label'); $('#dolls').remove(); f.append(i, V, acts); title.classList.add('on'); c.append(mark, reel, f); sec.after(c); }
    else el.onclick = e => { if (!cine.open && el.classList.contains('ready') && !cast.tap(e)) start(false); };
    let P = 0, K = 0; const tick = clock();
    return now => {
      const [time, dt] = tick(now); stay(); if (!near()) return; if (!calm) dolls.ask(); const T = tall(), CUT = T ? .571 : .543, goal = calm ? CUT : prog(sec);
      P = cine.snap || calm ? goal : P + (goal - P) * (1 - Math.exp(-dt * 10)); K = cine.snap ? 1 : K + (cine.open - K) * (1 - Math.exp(-dt * 6)); if (Math.abs(cine.open - K) < .002) K = +cine.open; cine.snap = false;
      const p = clamp(P / CUT), q = clamp((P - CUT) / (1 - CUT)), d = dolls.ready() ? seg(q, T ? .14 : .06, T ? .5 : .46) : 0, g = io(seg(q, T ? .46 : .42, .62)), big = T ? io(seg(q, .04, .26)) : g, k = io(K);
      const W = VW(), H = innerHeight, m = h2.offsetLeft, hb = h2.offsetTop + h2.offsetHeight, foot = Math.max(20, H * .035), bh = B[0].e.offsetHeight || 50, AR = T ? 1.42 : 517 / 222;
      const h1 = T ? (W - 2 * m) / AR : Math.min((W - 2 * m) / AR, H - hb - foot - bh - 42), w1 = h1 * AR, w0 = T ? W - 2 * m : Math.min(W * .4, 580), h0 = Math.min(H - hb - 80, T ? H * .5 : H * .62), y1 = H - h1 - foot;
      const rb = reel.offsetTop + reel.offsetHeight + (T ? 30 : 24), room = H - rb - foot - (T ? 76 : 0), w2 = T ? W - 2 * m : Math.min(W - 2 * m, room * 16 / 9), h2_ = T ? clamp(room, w2 * 9 / 16, w2 * 1.3) : w2 * 9 / 16, y2 = T ? rb + (room - h2_) / 2 : H - foot - h2_;
      const gap = T || H < 500 ? 0 : 20, w3 = Math.min(W - 2 * gap, (H - 2 * gap) * 16 / 9), h3 = w3 * 9 / 16, z = io(seg(p, .05, .42));
      const w = mix(mix(mix(w0, w1, z), w2, big), w3, k), h = mix(mix(mix(h0, h1, z), h2_, big), h3, k), y = mix(mix(mix(hb + (H - hb - h0) / 2, y1, z), y2, big), (H - h3) / 2, k); Object.assign(el.style, { width: w + 'px', height: h + 'px', left: (W - w) / 2 + 'px', top: y + 'px', borderRadius: T && k ? `calc(var(--r)*${1 - k})` : '' });
      const a0 = T ? 62 : 70, a1 = T ? 315 : 517, cw = Math.exp(mix(Math.log(a0), Math.log(a1), z)), u = (cw - a0) / (a1 - a0), pan = T ? mix(158, 359, io(seg(p, .5, 1))) : 258.5;
      if (s && d < 1) { s.set({ cam: { x: mix(398, pan, u), y: mix(156, 111, u), w: cw }, night: mix(.5, .12, z), blur: mix(.5, .12, z), focus: { y: 140, range: 96 }, ambient: [.34, .27, .3], lights: [{ x: 398, y: 150, r: 170, p: .8, c: [1, .84, .64] }, { x: 130, y: 148, r: 200, p: .75 * z, c: [1, .84, .64] }, { x: 265, y: 148, r: 190, p: .7 * z, c: [1, .84, .64] }], grain: .012 }); s.render(time); }
      if (!calm) {
        const vw = T ? Math.min(a1, 222 * w / h) : a1, v = (d < 1 && s && s.view) || { x: clamp(T ? 359.5 : 258.5, vw / 2, 517 - vw / 2), y: 111, w: vw }, cut = T ? DOLL.h * w2 / h2_ : DOLL.w, walk = T ? mix(DOLL.w - cut / 2 - 90, cut / 2 + 90, io(seg(q, .5, .97))) : DOLL.w / 2, rw = Math.min(mix(mix(v.w * DOLL.k, cut, g), DOLL.w, k), DOLL.w, DOLL.h * w / h), rh = rw * h / w;
        const mx = clamp(mix(mix(DOLL.x + v.x * DOLL.k, walk, g), DOLL.w / 2, k), rw / 2, DOLL.w - rw / 2), my = rh >= DOLL.h ? DOLL.h / 2 : clamp(mix(DOLL.y + v.y * DOLL.k, DOLL.h / 2, Math.max(g, k)), rh / 2, DOLL.h - rh / 2); dolls.draw(d, w, h, [mx, my, rw]);
        cast.draw(q > .6 && q < .995 && !cine.open && K < .02 && dolls.ready(), [mx - rw / 2, my - rh / 2, rw], w, h);
        if (q > .3 && !V.getAttribute('src')) { V.preload = 'metadata'; V.src = V.dataset.src; }
        const ready = q > .56 && !cine.open; h2.classList.toggle('off', q > .06); h2.classList.toggle('on', q <= .06); title.classList.toggle('on', q > .06); el.classList.toggle('ready', ready); acts.classList.toggle('on', ready && K < .5);
        const bw = acts.offsetWidth, bt = acts.offsetHeight; acts.style.width = T ? W - 2 * m + 'px' : ''; acts.style.translate = `${T ? m : (W - bw) / 2}px ${T ? y + h + 20 : y + h - bt - 26}px`;
      }
      const n = q > .04 ? 0 : B.filter((_, i) => p >= .46 + i * .055).length, px = w1 / 517, x0 = (W - w1) / 2;
      if (T) { const rows = Math.max(2, Math.floor((y1 - hb - 16) / (bh + 7))); B.forEach((b, i) => { const r = i - Math.max(0, n - rows), bw = b.e.offsetWidth; b.e.classList.toggle('on', i < n && r >= 0); b.e.style.setProperty('--tx', (b.up ? 26 : bw - 26) + 'px'); if (n) b.e.style.translate = `${b.up ? m : W - m - bw}px ${hb + 16 + r * (bh + 7)}px`; }); }
      else { const lim = { true: 1e5, false: 1e5 }; for (let i = B.length - 1; i >= 0; i--) { const b = B[i], x = Math.min(x0 + b.x * px, lim[b.up] - b.e.offsetWidth - 16); lim[b.up] = x; b.e.classList.toggle('on', i < n); b.e.style.setProperty('--tx', '30px'); b.e.style.translate = `${x}px ${b.up ? y1 - bh - 14 : y1 + 13}px`; } }
    };
  }

  /* ── 사냥: 불이 왼쪽부터 켜진다 ── */
  async function hunt() {
    const el = $('#strip'), near = watch(el), cv = $('canvas', el), box = $('#line'), s = await PixelScene.create(cv, { image: M.maze }).catch(() => null); if (!s) pic(cv, 'img/maze_line.webp'); let K = 0; const tick = clock();
    const L = [['일렬로 서 주세요', 52, .3], ['옆으로, 옆으로', 196, .52], ['다들 줄 섰어요?', 344, .74]].map(([t, x, k]) => { const e = document.createElement('p'); e.className = 'say pop'; e.textContent = t; box.append(e); return { e, x, k }; });
    return now => {
      const [time, dt] = tick(now); if (!near() || !s) return; const r = el.getBoundingClientRect(), goal = calm ? 1 : seg((innerHeight - r.top) / (innerHeight + r.height * .2), .2, .9), T = tall(); K += (goal - K) * (calm ? 1 : 1 - Math.exp(-dt * 7));
      s.set({ cam: T ? { x: mix(118, 326, K), y: 89, w: 200 } : { x: 222, y: 94, w: mix(400, 440, K) }, night: 1, blur: .5, focus: { y: 92, range: 82 }, ambient: [.12, .1, .15], mist: .5, grain: .016, lights: Array.from({ length: 8 }, (_, i) => ({ x: 52 + i * 48, y: 92, r: 100, p: out(clamp(K * 10 - i)) * (.3 + .03 * Math.sin(time * 2.6 + i * 1.7)), c: [.84, .85, 1] })) }); s.render(time);
      L.forEach(q => { const v = s.toScreen(q.x, 43), w = q.e.offsetWidth, x = v.x - 26; q.e.classList.toggle('on', K >= q.k && x > 6 && x + w < r.width - 6); q.e.style.setProperty('--tx', '26px'); q.e.style.translate = `${x}px ${v.y - q.e.offsetHeight - 6}px`; });
    };
  }

  /* ── 끝: 아침 ── */
  async function end() {
    const el = $('#last'), near = watch(el), [cv, cut] = $$('canvas', el), s = await PixelScene.create(cv, { image: G.empty, people: people() }).catch(() => null); if (!s) pic(cv, 'img/day_seat.webp'); let size = 0, cam = [393, 230, 640]; const tick = clock();
    return now => {
      const [time] = tick(now); if (!near()) return; const T = tall(), W = VW(), H = el.clientHeight, k = W * 1e4 + H;
      if (k !== size && document.fonts.check('1000 100px "Wanted Sans Variable"', '산책')) { size = k; const g = fit(T ? { x: 20, y: 4, w: W - 40, h: H - 8, stack: true } : { x: W * .032, y: 6, w: W * .936, h: H - 12 }); letters(cut, g, 0); cam = aim(g, T ? AIM.lastTall : AIM.last, W, H); }
      if (s) { s.set({ cam: { x: cam[0], y: cam[1], w: cam[2] }, edge: T ? 1 : 0, night: 0, people: 9, dawn: .55, mist: .1, blur: .7, seat: 1, flies: 0, grain: .01 }); s.render(time); }
    };
  }

  /* ── 움직임을 줄인 사람에게는 영화 대신 다섯 장면 그림 ── */
  if (calm) { const c = document.createElement('div'); c.className = 'comic'; const shots = ['night_empty', 'night_one', 'night_five', 'night_nine', 'night_seat']; $$('.cap').forEach((e, i) => { const f = document.createElement('figure'), im = new Image(), t = document.createElement('figcaption'); im.src = `img/${shots[i]}.webp`; im.alt = ''; im.loading = 'lazy'; $$('span', e).forEach(q => { const l = document.createElement('span'); l.textContent = q.textContent; t.append(l, ' '); }); f.append(im, t); c.append(f); }); $('#film').append(c); }

  /* ── 글줄 사진 · 지운 말 ── */
  $$('#rows>span').forEach(r => { const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { r.classList.add('on'); o.disconnect(); } }, { rootMargin: '0px 0px -28% 0px' }); o.observe(r); });
  const strikes = $$('#none li'), strike = () => strikes.forEach(l => { const r = l.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return; l.style.setProperty('--k', calm ? 1 : io(seg((innerHeight * .74 - r.top) / (innerHeight * .3), 0, 1)).toFixed(3)); });

  /* ── 가입 조건: 환영하는 분이 한 낱말씩 밝아지고, 마지막 낱말은 말풍선이 된다 ── */
  const lit = $('#lit'), last = $('mark', lit), words = []; [...lit.childNodes].forEach(n => { if (n.nodeType !== 3) return; const f = document.createDocumentFragment(); n.textContent.split(/( )/).forEach(w => { if (!w.trim()) { f.append(w); return; } const e = document.createElement('span'); e.textContent = w; f.append(e); words.push(e); }); n.replaceWith(f); });
  const welcome = () => { const r = lit.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return; const k = calm ? 1 : seg((innerHeight * .84 - r.top) / (innerHeight * .46), 0, 1); words.forEach((w, i) => w.style.setProperty('--k', clamp(k * (words.length + 3) - i).toFixed(2))); last.classList.toggle('on', k > .97); };

  /* ── 복사 · 멈춤 ── */
  const toast = $('#toast'); let tt; const tell = t => { toast.textContent = t; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 3600); };
  const putName = async () => { try { await navigator.clipboard.writeText('밤공기'); tell('밤공기, 이름을 복사했어요.'); } catch { tell('찾을 이름은 밤공기입니다.'); } };
  const copy = async () => { const q = $('#msg'); try { await navigator.clipboard.writeText(q.textContent); tell('복사했어요. 밤공기에게 DM으로 붙여 넣으세요.'); } catch { const r = document.createRange(); r.selectNodeContents(q); const s = getSelection(); s.removeAllRanges(); s.addRange(r); q.scrollIntoView({ block: 'center' }); tell('문장을 골라 두었어요. 길게 눌러 복사하세요.'); } };
  $('#copy').onclick = copy; $('#who').onclick = putName; $$('[data-copy]').forEach(b => b.onclick = copy);
  const sb = $('#still'); if (calm) sb.remove(); else sb.onclick = () => { still = !still; sb.textContent = still ? '움직임 켜기' : '움직임 멈추기'; };

  let lenis = null; if (!calm && window.Lenis && matchMedia('(pointer:fine)').matches) { lenis = new Lenis({ lerp: .11, anchors: true }); window.__lenis = lenis; }
  Promise.all([film(), chat(), hunt(), end()]).then(list => { const loop = t => { lenis && lenis.raf(t); for (const f of list) f(t); strike(); welcome(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); window.__ready = true; });
})();
