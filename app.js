/* ==================================================================
   🍀 오니클로버 공식 인터랙티브 홈페이지 — app.js
   1) 떠다니는 캐릭터 엔진 (requestAnimationFrame + pointer drag)
   2) 네잎클로버 4조각 인터랙티브
   3) 갤러리 라이트박스 (<dialog>)
   4) 스크롤 등장 효과
   ================================================================== */
(() => {
  'use strict';

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const rand  = (a, b) => a + Math.random() * (b - a);
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ================================================================
     0. Scroll reveal
     ================================================================ */
  const revealEls = $$('[data-reveal]');
  if (mqReduce.matches || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.04, rootMargin: '0px 0px -4% 0px' });
    revealEls.forEach(el => io.observe(el));
  }

  /* ================================================================
     1. CHARACTER PLAY ENGINE
     ================================================================ */
  const CRITTERS = [
    {
      key: 'rover', name: '로버', src: 'assets/critter_rover.webp', ratio: 460 / 620,
      fx: 0.05, fy: 0.44,
      lines: [
        '행운의 네잎클로버, 찾았어!',
        '네 마음에 필요한 한 조각을 찾아줄게!',
        '네잎클로버 지팡이, 반짝!',
        '오늘도 해피타운을 지킬게!'
      ]
    },
    {
      key: 'nyango', name: '냥고', src: 'assets/critter_nyango.webp', ratio: 375 / 620,
      fx: 0.64, fy: 0.08,
      lines: [
        '오늘도 행스타그램 각이다냥~',
        '내 우산 방패는 튼튼하다냥!',
        '해피타운의 아침은 역시 이 맛이지냥!'
      ]
    },
    {
      key: 'neuki', name: '늑이', src: 'assets/critter_neuki.webp', ratio: 404 / 620,
      fx: 0.07, fy: 0.08,
      lines: [
        '…별일 없으면 조용히 있을게.',
        '추리책 읽으러 방에 있을게. 진짜로.',
        '…귀신 얘기는 꺼내지 마.'
      ]
    },
    {
      key: 'silmeong', name: '실멍', src: 'assets/critter_silmeong.webp', ratio: 398 / 620,
      fx: 0.62, fy: 0.58,
      lines: [
        '꽃에 물 주고 한숨 자야지…',
        '5분만… 아니, 30분만 잘게…',
        '꽃밭에 물 주러 가는 길이야…'
      ]
    }
  ];
  const DECOS = ['🍀', '✨', '💚', '💛', '⭐', '🍀', '💗', '✨', '🍀', '⭐', '💚', '💛'];
  const PARTICLES = ['✨', '🍀', '💛', '⭐', '💗', '✨'];

  const stage       = $('#stage');
  const layer       = $('#critterLayer');
  const playToggle  = $('#playToggle');
  const roamToggle  = $('#roamToggle');
  const stageHint   = $('#stageHint');
  const HINT_ON     = '🍀 캐릭터를 눌러 인사해 보거나, 꾹 잡고 끌어 옮겨 보세요!';
  const HINT_OFF    = '😴 캐릭터들이 쉬고 있어요';

  const state = {
    on: true,
    free: false,
    w: 0, h: 0,
    items: [],
    raf: 0,
    last: 0,
    stageVisible: true,
    running: false
  };

  let uid = 0;

  function buildLayer() {
    // --- 동물즈 4인 ---
    CRITTERS.forEach((c) => {
      const el = document.createElement('div');
      el.className = 'critter';
      el.dataset.key = c.key;
      el.tabIndex = 0;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', `${c.name} — 눌러서 인사해 보기`);

      const img = document.createElement('img');
      img.src = c.src;
      img.alt = '';
      img.draggable = false;
      img.width = Math.round(c.ratio * 620);
      img.height = 620;

      const bubble = document.createElement('span');
      bubble.className = 'critter-bubble';
      bubble.setAttribute('aria-live', 'polite');

      el.append(img, bubble);
      layer.append(el);

      state.items.push({
        id: ++uid, kind: 'critter', key: c.key, name: c.name, lines: c.lines,
        el, img, bubble, ratio: c.ratio,
        x: 0, y: 0, w: 100, h: 100,
        vx: 0, vy: 0, speed: 16,
        fx: c.fx, fy: c.fy,
        phase: rand(0, Math.PI * 2), bobSpeed: rand(1.1, 1.6),
        turn: rand(2, 5),
        mTop: 68, mSide: 4, mBottom: 14,
        drag: false, lineIdx: -1, bubbleTimer: 0, dir: 1
      });
    });

    // --- 작은 네잎클로버 · 별 · 하트 ---
    DECOS.forEach((ch) => {
      const el = document.createElement('span');
      el.className = 'deco';
      el.textContent = ch;
      el.setAttribute('aria-hidden', 'true');
      layer.append(el);

      const size = rand(11, 19);
      state.items.push({
        id: ++uid, kind: 'deco', el,
        x: 0, y: 0, w: size, h: size, size,
        vx: 0, vy: 0, speed: rand(7, 13),
        fx: Math.random(), fy: Math.random(),
        phase: rand(0, Math.PI * 2), bobSpeed: rand(0.9, 1.5),
        turn: rand(2, 6),
        mTop: 8, mSide: 8, mBottom: 8,
        drag: false, dir: 1
      });
    });
  }

  function getBounds() {
    if (state.free) return { w: window.innerWidth, h: window.innerHeight };
    return { w: stage.clientWidth, h: stage.clientHeight };
  }

  function sizeFor(mode, bounds) {
    if (mode.free) {
      return clamp(Math.min(window.innerWidth * 0.24, window.innerHeight * 0.15), 76, 116);
    }
    if (window.innerWidth < 600) {
      return clamp(Math.min(bounds.h * 0.27, bounds.w * 0.24), 64, 104);
    }
    return clamp(Math.min(bounds.h * 0.32, bounds.w * 0.30), 84, 168);
  }

  function layout(reseed) {
    const prevW = state.w, prevH = state.h;
    const b = getBounds();
    state.w = Math.max(1, b.w);
    state.h = Math.max(1, b.h);
    const baseH = sizeFor(state.free, state);

    for (const it of state.items) {
      if (it.kind === 'critter') {
        it.h = Math.round(baseH);
        it.w = Math.round(baseH * it.ratio);
        it.el.style.width = it.w + 'px';
        it.speed = (state.free ? 24 : 16) * rand(0.85, 1.15);
      } else {
        it.w = it.h = it.size;
        it.el.style.fontSize = it.size + 'px';
      }

      const maxX = Math.max(it.mSide, state.w - it.w - it.mSide);
      const maxY = Math.max(it.mTop, state.h - it.h - it.mBottom);

      if (reseed || prevW < 2) {
        it.x = clamp(it.mSide + it.fx * (maxX - it.mSide), it.mSide, maxX);
        it.y = clamp(it.mTop + it.fy * (maxY - it.mTop), it.mTop, maxY);
        if (!it.vx && !it.vy) {
          const a = rand(0, Math.PI * 2);
          it.vx = Math.cos(a) * it.speed;
          it.vy = Math.sin(a) * it.speed * 0.75;
        }
      } else {
        it.x = clamp(it.x * (state.w / prevW), it.mSide, maxX);
        it.y = clamp(it.y * (state.h / prevH), it.mTop, maxY);
      }
    }
  }

  function step(dt, now) {
    const W = state.w, H = state.h;
    const t = now / 1000;

    for (const it of state.items) {
      if (it.drag) continue;

      it.x += it.vx * dt;
      it.y += it.vy * dt;

      const maxX = Math.max(it.mSide, W - it.w - it.mSide);
      const maxY = Math.max(it.mTop, H - it.h - it.mBottom);

      if (it.x <= it.mSide) { it.x = it.mSide; it.vx = Math.abs(it.vx); }
      else if (it.x >= maxX) { it.x = maxX; it.vx = -Math.abs(it.vx); }
      if (it.y <= it.mTop) { it.y = it.mTop; it.vy = Math.abs(it.vy); }
      else if (it.y >= maxY) { it.y = maxY; it.vy = -Math.abs(it.vy); }

      // gentle steering so paths never feel mechanical back-and-forth
      it.turn -= dt;
      if (it.turn <= 0) {
        it.turn = rand(2.5, 6);
        const angle = Math.atan2(it.vy, it.vx) + rand(-0.45, 0.45);
        it.vx = Math.cos(angle) * it.speed;
        it.vy = Math.sin(angle) * it.speed * 0.75;
      }

      const bob  = Math.sin(t * it.bobSpeed + it.phase) * (it.kind === 'critter' ? 5 : 7);
      const tilt = it.kind === 'critter' ? Math.sin(t * it.bobSpeed * 0.6 + it.phase) * 2.2 : 0;

      // facing direction (critters flip softly while wandering)
      if (it.kind === 'critter' && Math.abs(it.vx) > 1.5) {
        const dir = it.vx < 0 ? -1 : 1;
        if (dir !== it.dir) {
          it.dir = dir;
          it.el.style.setProperty('--dir', String(dir));
        }
      }

      it.el.style.transform =
        `translate3d(${it.x.toFixed(1)}px, ${(it.y + bob).toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
    }
  }

  function tick(now) {
    if (!state.on || document.hidden) {
      state.last = 0;
      state.raf = 0;
      state.running = false;
      return;
    }
    if (state.last === 0) state.last = now;
    const dt = Math.min((now - state.last) / 1000, 0.05);
    state.last = now;

    if (state.free || state.stageVisible) step(dt, now);

    state.raf = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (state.running) return;
    state.running = true;
    state.last = 0;
    state.raf = requestAnimationFrame(tick);
  }

  /* ---------- bubbles, jumps, particles ---------- */
  function placeBubble(it) {
    if (!it.bubble) return;
    const center = it.x + it.w / 2;
    const flip = center > state.w - 130 && center > 150;
    it.bubble.classList.toggle('is-flip', flip);
  }

  function showBubble(it, text) {
    if (!it.bubble) return;
    it.bubble.textContent = text;
    placeBubble(it);
    it.bubble.classList.add('is-show');
    clearTimeout(it.bubbleTimer);
    it.bubbleTimer = setTimeout(() => it.bubble.classList.remove('is-show'), 2800);
  }

  function hideAllBubbles() {
    for (const it of state.items) {
      if (it.bubble) {
        clearTimeout(it.bubbleTimer);
        it.bubble.classList.remove('is-show');
      }
    }
  }

  function jump(it) {
    it.el.classList.remove('is-jump');
    void it.el.offsetWidth;   // restart the animation
    it.el.classList.add('is-jump');
    const clear = () => { it.el.classList.remove('is-jump'); it.el.removeEventListener('animationend', clear); };
    it.el.addEventListener('animationend', clear);
  }

  function bounceReact(it) {
    it.el.classList.remove('is-bounce');
    void it.el.offsetWidth;
    it.el.classList.add('is-bounce');
    const clear = () => { it.el.classList.remove('is-bounce'); it.el.removeEventListener('animationend', clear); };
    it.el.addEventListener('animationend', clear);
  }

  function burst(it) {
    if (mqReduce.matches) return;
    const cx = it.x + it.w / 2;
    const cy = it.y + it.h * 0.45;
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('span');
      p.className = 'particle';
      p.textContent = PARTICLES[i % PARTICLES.length];
      p.setAttribute('aria-hidden', 'true');
      const a = (Math.PI * 2 * i) / 10 + rand(-0.25, 0.25);
      const d = rand(34, 78);
      p.style.setProperty('--x', (cx - 8) + 'px');
      p.style.setProperty('--y', (cy - 8) + 'px');
      p.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px');
      p.style.setProperty('--dy', (Math.sin(a) * d - 14).toFixed(1) + 'px');
      p.style.animationDelay = (i * 14) + 'ms';
      layer.append(p);
      setTimeout(() => p.remove(), 900);
    }
  }

  function greet(it) {
    it.lineIdx = (it.lineIdx + 1) % it.lines.length;
    showBubble(it, it.lines[it.lineIdx]);
    jump(it);
    burst(it);
  }

  /* ---------- pointer drag ---------- */
  function bindCritter(it) {
    const el = it.el;
    let pid = null;
    let offX = 0, offY = 0;
    let startX = 0, startY = 0;
    let lastT = 0, downT = 0, moved = false;
    let velX = 0, velY = 0;

    el.addEventListener('pointerdown', (e) => {
      if (!state.on) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pid = e.pointerId;
      try { el.setPointerCapture(pid); } catch (_) {}

      const rect = el.getBoundingClientRect();
      offX = e.clientX - rect.left;
      offY = e.clientY - rect.top;
      startX = e.clientX; startY = e.clientY;
      downT = performance.now();
      lastT = downT;
      moved = false;
      velX = 0; velY = 0;

      it.drag = true;
      it.vx = 0; it.vy = 0;
      el.classList.add('is-drag');
      hideAllBubbles();
      e.preventDefault();
    });

    el.addEventListener('pointermove', (e) => {
      if (!it.drag || e.pointerId !== pid) return;
      const now = performance.now();
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 7) moved = true;

      const lb = layer.getBoundingClientRect();
      const maxX = Math.max(it.mSide, state.w - it.w - it.mSide);
      const maxY = Math.max(it.mTop, state.h - it.h - it.mBottom);
      const nx = clamp(e.clientX - lb.left - offX, it.mSide, maxX);
      const ny = clamp(e.clientY - lb.top - offY, it.mTop, maxY);

      const dt = Math.max((now - lastT) / 1000, 0.008);
      velX = (nx - it.x) / dt;
      velY = (ny - it.y) / dt;
      lastT = now;

      it.x = nx; it.y = ny;
      el.style.transform = `translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0)`;
    });

    const endDrag = (e) => {
      if (!it.drag || (e.pointerId !== undefined && e.pointerId !== pid)) return;
      pid = null;
      try { if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch (_) {}
      it.drag = false;
      el.classList.remove('is-drag');

      const now = performance.now();
      if (!moved && now - downT < 650) {
        greet(it);
      } else {
        const sp = Math.hypot(velX, velY);
        const cap = it.speed * 2.2;
        if (sp > 4) {
          const k = Math.min(sp, cap) / sp;
          it.vx = velX * k;
          it.vy = velY * k;
        } else {
          it.vx = (Math.random() < 0.5 ? -1 : 1) * it.speed;
          it.vy = -it.speed * 0.5;
        }
        bounceReact(it);
      }
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('lostpointercapture', endDrag);

    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (state.on) greet(it);
      }
    });
    el.addEventListener('dragstart', (e) => e.preventDefault());
  }

  /* ---------- toggles ---------- */
  function setOn(on, persist = true) {
    state.on = on;
    playToggle.setAttribute('aria-pressed', String(on));
    const label = playToggle.querySelector('.play-toggle-label b');
    const knob  = playToggle.querySelector('.play-toggle-knob');
    if (label) label.textContent = on ? 'ON' : 'OFF';
    if (knob)  knob.textContent  = on ? '🍀' : '😴';
    layer.classList.toggle('is-off', !on);
    stage.classList.toggle('is-resting', !on);
    if (stageHint) stageHint.textContent = on ? HINT_ON : HINT_OFF;
    if (persist) {
      try { localStorage.setItem('oniclover.play', on ? 'on' : 'off'); } catch (_) {}
    }
    if (on) startLoop();
    hideAllBubbles();
  }

  function setFree(free) {
    if (state.free === free) return;
    state.free = free;
    layer.classList.toggle('free', free);
    stage.classList.toggle('is-free', free);
    roamToggle.setAttribute('aria-pressed', String(free));
    roamToggle.textContent = free ? '🏡 히어로에서만 놀기' : '🪄 전체 화면에서 놀기';
    layout(true);   // re-seed positions for the new playground
  }

  function initEngine() {
    buildLayer();
    layout(true);
    state.items.forEach((it) => { if (it.kind === 'critter') bindCritter(it); });
    state.items.forEach((it) => {
      it.el.style.transform = `translate3d(${it.x.toFixed(1)}px, ${it.y.toFixed(1)}px, 0)`;
    });

    let saved = null;
    try { saved = localStorage.getItem('oniclover.play'); } catch (_) {}
    const startOn = saved ? saved === 'on' : !mqReduce.matches;
    setOn(startOn, false);

    playToggle.addEventListener('click', () => setOn(!state.on));

    roamToggle.addEventListener('click', () => {
      if (!state.on) setOn(true);
      setFree(!state.free);
    });

    // pause hero play when the stage is off screen (saves battery)
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { state.stageVisible = e.isIntersecting; });
      }, { threshold: 0.01 });
      io.observe(stage);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.on) startLoop();
    });

    let resizeT = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => layout(false), 120);
    });

    mqReduce.addEventListener?.('change', (ev) => {
      if (ev.matches && state.on) setOn(false, false);
    });
  }

  /* ================================================================
     2. 네잎클로버 4조각 인터랙티브
     ================================================================ */
  const PIECES = {
    hope: {
      kicker: '첫 번째 조각', name: '희망', emoji: '🌱',
      line: '아직 피지 않은 내일을 믿는 힘',
      quote: '“작은 씨앗 하나가 봄을 부르듯, 희망은 오늘을 견디게 해.”',
      desc: '해피타운이 어두워져도 로버는 먼저 내일의 빛을 떠올려요. 희망의 조각은 지친 친구의 등을 살며시 밀어 주는 마법이에요.',
      color: '#3FA968'
    },
    trust: {
      kicker: '두 번째 조각', name: '믿음', emoji: '🤝',
      line: '흔들려도 서로를 놓지 않는 마음',
      quote: '“서로를 믿는 마음이 가장 단단한 방패가 돼.”',
      desc: '우산 방패를 든 냥고처럼, 믿음의 조각은 친구를 가리지 않고 지켜 주는 힘이에요. 한 번 믿기 시작하면 끝까지 함께해요.',
      color: '#3F97DC'
    },
    love: {
      kicker: '세 번째 조각', name: '사랑', emoji: '💗',
      line: '가장 약해 보여도 가장 강한 마법',
      quote: '“상대의 마음을 읽을 때, 우리는 한 뼘 더 가까워져.”',
      desc: '검연의 검은 속삭임도 사랑 앞에서는 힘을 잃어요. 사랑의 조각은 마음과 마음을 이어 주는 반짝이는 실이에요.',
      color: '#EC5F8D'
    },
    luck: {
      kicker: '네 번째 조각', name: '행운', emoji: '🍀',
      line: '네 조각이 모일 때 찾아오는 선물',
      quote: '“행운은 기다리는 게 아니라, 함께 찾아가는 거야!”',
      desc: '해피타운 어딘가에 숨은 네잎클로버처럼, 행운의 조각은 마지막 한 조각에서 반짝 빛나요.',
      color: '#D99B00'
    }
  };

  function initPieces() {
    const section = $('#pieces');
    const tabs = $$('.piece-tab', section);
    const el = {
      emoji: $('#pieceEmoji'), kicker: $('#pieceKicker'), name: $('#pieceName'),
      line: $('#pieceLine'), quote: $('#pieceQuote'), desc: $('#pieceDesc')
    };
    if (!section || !tabs.length) return;

    function select(key) {
      const p = PIECES[key];
      if (!p) return;
      section.dataset.piece = key;
      section.style.setProperty('--accent', p.color);
      tabs.forEach((t) => {
        const on = t.dataset.key === key;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', String(on));
      });
      el.emoji.textContent = p.emoji;
      el.kicker.textContent = p.kicker;
      el.name.textContent = p.name;
      el.line.textContent = p.line;
      el.quote.textContent = p.quote;
      el.desc.textContent = p.desc;
    }

    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t.dataset.key));
      t.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowDown' && e.key !== 'ArrowLeft' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        const dir = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
        const next = tabs[(i + dir + tabs.length) % tabs.length];
        next.focus();
        select(next.dataset.key);
      });
    });

    select('hope');
  }

  /* ================================================================
     3. LIGHTBOX — 갤러리 확대 (<dialog>)
     ================================================================ */
  function initLightbox() {
    const lb = $('#lightbox');
    if (!lb || typeof lb.showModal !== 'function') return;
    const lbImg = $('#lbImg');
    const lbCap = $('#lbCap');
    const shots = $$('[data-lightbox]');
    let idx = 0;

    function show(i) {
      idx = (i + shots.length) % shots.length;
      const el = shots[idx];
      const full = el.dataset.full || '';
      lbImg.src = full;
      lbImg.alt = el.dataset.caption || '';
      lbCap.textContent = el.dataset.caption || '';
      if (!lb.open) lb.showModal();
      document.documentElement.classList.add('lb-open');
    }

    shots.forEach((el, i) => {
      el.addEventListener('click', () => show(i));
      if (el.tagName !== 'BUTTON') {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(i); }
        });
      }
    });

    $('#lbClose').addEventListener('click', () => lb.close());
    $('#lbPrev').addEventListener('click', () => show(idx - 1));
    $('#lbNext').addEventListener('click', () => show(idx + 1));

    lb.addEventListener('click', (e) => {
      // click on the dimmed backdrop (outside the image/caption/buttons)
      if (e.target === lb || e.target.classList.contains('lb-figure')) lb.close();
    });

    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft')  { e.preventDefault(); show(idx - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1); }
    });

    lb.addEventListener('close', () => {
      document.documentElement.classList.remove('lb-open');
      lbImg.removeAttribute('src');
      lbImg.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
    });
  }

  /* ================================================================
     4. CHARACTER DEX — 35명 (도감 화풍 통일, 포털 v3 동기화 2026-12-30)
     ================================================================ */
  const CHAR_GROUPS = [{"title": "🐾 동물즈 4인", "cntCls": "", "names": "로버 · 냥고 · 늑이 · 실멍"}, {"title": "🏠 성 · 가족", "cntCls": "", "names": "세미 · 엄마 · 아빠 · 사촌 오빠 · 사촌 언니"}, {"title": "✨ 해피타운 친구들", "cntCls": "gold", "names": "마녀(미나) · 사이다 악마 · 노미 · 큐피트 · 요정 · 로버 팬"}, {"title": "😈 악당", "cntCls": "r", "names": "대마왕 · 부자의 악마 · 완비 · 악지 · 검연"}, {"title": "🧚 도감 친구들", "cntCls": "v", "names": "지나가던 엘프 · 발레 인형 · 멜티 · 얼음의 요정 · 번개 요정 · 대학생 · 생일 요정 · 빨간 마스크"}, {"title": "❓ 이름 확인 중", "cntCls": "gold", "names": "미정 친구 #21 ~ #27 — 이름과 설정은 추후 공개!"}];
  const CHARS = [{"id": "rover", "group": 0, "num": 1, "name": "로버", "sub": "오니클로버 주인공 · 해피타운의 히어로", "emoji": "🍀", "tag": "정본 도감", "tagKind": "", "mediaDesc": "갈색 양갈래 트윈테일 · 네잎클로버 핀 · 하늘색 눈 · 핑크 H 티셔츠 · 4색 보석 네잎클로버 지팡이", "looks": "갈색 양갈래(트윈테일) + 초록 네잎클로버 머리핀, 하늘색 눈, 핑크 H 티셔츠·핑크 스커트, 빨간 운동화, 4색 보석 네잎클로버 지팡이", "role": "시크릿 85레벨 히어로. 상대의 마음을 읽고 희망·믿음·사랑·행운 중 필요한 조각을 골라 마법을 써요", "point": "힘·그림·노래·직감·탐정 능력 + 변신·방패·‘클로버의 빛’ (비밀 능력 레벨 85)", "img": "assets/chars/rover.webp"}, {"id": "nyango", "group": 0, "num": 2, "name": "냥고", "sub": "동물즈 둘째 · ‘태양의 아이’", "emoji": "🐱", "tag": "정본 도감", "tagKind": "", "mediaDesc": "분홍 고양이 귀 · 밥컷 단발 · 윙크 · 하트 무늬 핑크 니트 · 노란 버클 벨트", "looks": "분홍 고양이 귀, 단발 밥컷, 윙크, 하트 무늬 핑크 니트, 노란 버클 벨트 & 핑크 스커트", "role": "우산을 방패로 쓰는 고양이 소녀. 큐피드 능력, 말끝마다 ‘냥’", "point": "행스타그램 인기스타 · 버려진 슬픈 과거를 딛고 점점 당당해지는 중", "img": "assets/chars/nyango.webp"}, {"id": "neuki", "group": 0, "num": 3, "name": "늑이", "sub": "동물즈 첫째 · ‘달의 아이’", "emoji": "🐺", "tag": "정본 도감", "tagKind": "", "mediaDesc": "파란 늑대 귀 · 긴 파란 장발 · 황금빛 눈 · 01 해커 장갑 · 빨간 추리책", "looks": "파란 늑대 귀·복슬복슬 꼬리, 허리까지 오는 파란 장발, 황금빛 눈, ‘01’이 적힌 검은 해커 장갑, 빨간 추리책", "role": "추리책을 든 냉정한 T형 츤데레 — 냥고를 무심한 척 챙겨요", "point": "추리·해킹 천재, 사실 귀신은 무서워해요", "img": "assets/chars/neuki.webp"}, {"id": "silmeong", "group": 0, "num": 4, "name": "실멍", "sub": "동물즈 막내 · ‘새벽의 아이’", "emoji": "🐶", "tag": "정본 도감", "tagKind": "", "mediaDesc": "주황 강아지 귀 · 졸린 눈 · 꽃무늬 노란 니트 스웨터 · 따뜻한 머그컵", "looks": "주황 강아지 귀, 삐쭉빼쭉 앞머리, 스르르 감긴 졸린 눈, 꽃무늬 노란 니트 스웨터, 따뜻한 머그컵", "role": "잠을 자면 회복하는 힐러 — 물기·식물·덩굴 능력", "point": "하루 3~4시간은 푹 자요 · 하트 새싹에 물을 주는 꽃밭지기", "img": "assets/chars/silmeong.webp"}, {"id": "semi", "group": 1, "num": null, "name": "세미", "sub": "로버를 돌봐주는 메이드", "emoji": "☕", "tag": "도감 리드로잉", "tagKind": "redraw", "mediaDesc": "원작 이름표 손그림을 바탕으로 도감 화풍으로 새로 그린 세미 — 검정 긴 머리 · 흰 레이스 헤드드레스 · 메이드복", "looks": "검정 긴 머리, 흰 레이스 헤드드레스, 흰 앞치마가 달린 메이드복, 다정한 미소", "role": "다정하고 침착하게 로버를 응원하며 마음의 조언을 건네요", "point": "6화 “로버 아가씨, 중요한 건 숫자가 아니라 마음이에요.”", "img": "assets/chars/semi.webp"}, {"id": "mom", "group": 1, "num": 12, "name": "엄마", "sub": "해피타운 가족 · 로버의 엄마", "emoji": "🌷", "tag": "정본 도감", "tagKind": "", "mediaDesc": "하얀 머리 + 하늘색 끝 · 파랑 고양이 귀 · 커다란 파란 눈 · 파란 K 티셔츠 · 하늘색 스커트", "looks": "하얀 머리 + 하늘색 끝, 파랑 고양이 귀, 커다란 파란 눈, 파란 ‘K’ 티셔츠 & 하늘색 스커트", "role": "따뜻하고 유쾌한 가족 라인 — “재밌게 놀고, 웃는 거 잊지 마!”가 입버릇", "point": "4화 〈함께 싸우는 가족〉에서 로버를 든든하게 응원 · “재밌게 놀아~ 웃는 거 잊지 말고!”", "img": "assets/chars/mom.webp"}, {"id": null, "group": 1, "num": null, "name": "아빠", "sub": "해피타운 가족 · 로버의 아빠", "emoji": "🌳", "tag": "시안", "tagKind": "draft", "draft": true, "looks": "시안 — 아직 공개된 정본 그림이 없어요", "role": "4화 〈함께 싸우는 가족〉에서 엄마와 함께 로버를 든든하게 응원하고 지켜 주는 해피타운 가족", "point": "정본 손그림이 공개되면 이 카드에 도감 그림이 들어와요", "img": ""}, {"id": null, "group": 1, "num": null, "name": "사촌 오빠", "sub": "해피타운 가족 · 로버의 사촌 오빠", "emoji": "🍃", "tag": "시안", "tagKind": "draft", "draft": true, "looks": "시안 — 아직 공개된 정본 그림이 없어요", "role": "4화 〈함께 싸우는 가족〉에서 사촌 언니와 함께 로버에게 힘을 보태는 해피타운 가족", "point": "〈함께 싸우는 가족〉 가족 대집합에 함께해요", "img": ""}, {"id": "cousin", "group": 1, "num": 15, "name": "사촌 언니", "sub": "해피타운 가족 · 로버의 사촌 언니", "emoji": "🌸", "tag": "정본 도감", "tagKind": "", "mediaDesc": "갈색 장발 + 초록 네잎클로버 머리핀 · 노란 눈 · 보라색 조끼 + 노란 리본 · 흰 주름 스커트", "looks": "갈색 장발 + 초록 네잎클로버 머리핀, 노란 눈, 보라색 조끼 + 노란 리본, 흰 셔츠 + 흰 주름 스커트", "role": "장난기 가득한 갈색 장발 사촌 언니", "point": "“안녕, 귀여운 동생! 언니 보고 싶었어?”", "img": "assets/chars/cousin.webp"}, {"id": "witch", "group": 2, "num": 6, "name": "마녀 (미나)", "sub": "어둠을 퍼뜨리는 수수께끼의 마녀", "emoji": "🧙‍♀️", "tag": "정본 도감", "tagKind": "", "mediaDesc": "검정 긴 장발 · 보라 마녀 모자와 노란 버클 · 초록 눈 · 보라 상의와 주황 스커트", "looks": "보라 마녀 모자 + 노란 버클, 허리까지 흐르는 검정 긴 장발, 초록 눈 & 새침한 표정, 보라 상의 & 주황 스커트", "role": "해피타운에 어둠을 퍼뜨리며 사람들의 마음을 유혹해요. 동물들을 질투하지만 어딘가 덜렁대는 마녀!", "point": "이름표 원화에서 ‘마녀(미나)’로 공식 확인 · “흥! 또 그 동물들이야… 앗, 지팡이 떨어뜨렸다!”", "img": "assets/chars/witch.webp"}, {"id": "cider", "group": 2, "num": 5, "name": "사이다 악마", "sub": "옥황상제님의 최고 등급 심부름꾼", "emoji": "😈", "tag": "정본 도감", "tagKind": "", "mediaDesc": "복숭아빛 핑크 + 라임 그린 그라데이션 머리 · 빨간 악마 뿔 · 빨강·노랑·초록 눈 · 빨간 티셔츠와 초록 반바지", "looks": "복숭아빛 핑크 + 라임 그린 그라데이션 머리, 빨간 악마 뿔, 빨강·노랑·초록 눈(역안), 빨간 티셔츠 & 초록 반바지", "role": "로버와 깊게 연결된 악마 캐릭터 — 지금은 옥황상제님의 최고 등급 심부름꾼!", "point": "악마즈 유닛 · 악플전쟁 편에도 복선이 등장해요", "img": "assets/chars/cider.webp"}, {"id": "nomi", "group": 2, "num": null, "name": "노미", "sub": "이름표 원화에서 새로 확인된 친구", "emoji": "🌟", "tag": "도감 리드로잉", "tagKind": "redraw", "mediaDesc": "원작 이름표 손그림을 바탕으로 도감 화풍으로 새로 그린 노미 — 노랑→분홍 그라데이션 머리 · 오드아이 · 빨간 리본", "looks": "노랑→분홍 그라데이션 머리, 오드아이(노랑·빨강), 빨간 리본, 하양·분홍 원피스", "role": "해피타운 친구들 — 원작 손그림 이름표에서 공식 이름을 확인했어요", "point": "오드아이(노랑·빨강)와 빨간 리본이 트레이드마크", "img": "assets/chars/nomi.webp"}, {"id": "cupid", "group": 2, "num": 13, "name": "큐피트", "sub": "사랑의 화살을 준비하는 발랄한 큐피트", "emoji": "🏹", "tag": "정본 도감", "tagKind": "", "mediaDesc": "분홍빛 머리와 하트 머리핀 · 아기 천사 날개 · 하트 화살이 달린 황금 활", "looks": "분홍빛 머리 + 하트 머리핀, 아기 천사 날개, 하트 화살이 달린 황금 활", "role": "해피타운의 사랑 요정", "point": "다꾸 — “큐피트가 만든 클로버 쿠키가 정말 맛있었음 ㅎㅎ”", "img": "assets/chars/cupid.webp"}, {"id": "fairy", "group": 2, "num": null, "name": "요정", "sub": "행복을 전하는 밝고 다정한 요정", "emoji": "🧚", "tag": "도감 리드로잉", "tagKind": "redraw", "mediaDesc": "원작 이름표 손그림을 바탕으로 도감 화풍으로 새로 그린 요정 — 금발 · 뾰족한 귀 · 초록 잎 드레스 · 하늘빛 날개", "looks": "금발 단발, 뾰족한 귀, 초록 잎 드레스, 하늘빛 날개", "role": "행복 마을에서 희망과 용기를 전하는 요정", "point": "피규어 키워드 — 희망 · 힐링 · 사랑 · 행복", "img": "assets/chars/fairy.webp"}, {"id": "roverfan", "group": 2, "num": null, "name": "로버 팬", "sub": "로버를 응원하는 남자아이", "emoji": "🧢", "tag": "도감 리드로잉", "tagKind": "redraw", "mediaDesc": "원작 이름표 손그림을 바탕으로 도감 화풍으로 새로 그린 로버 팬 — 갈색 머리 · 파란 눈 · 클로버 무늬 핑크 소매 티셔츠", "looks": "갈색 머리, 파란 눈, 클로버 무늬 핑크 소매 티셔츠, 파란 바지", "role": "해피타운 친구들 — 원작 손그림 이름표에서 공식 이름을 확인했어요", "point": "로버를 가장 좋아하는 팬 — 이름표 원화에서 공식 이름을 확인했어요", "img": "assets/chars/roverfan.webp"}, {"id": "demonking", "group": 3, "num": 18, "name": "대마왕", "sub": "나쁜 영혼에 잠식된 강한 적", "emoji": "👑", "tag": "정본 도감", "tagKind": "", "mediaDesc": "검정+빨강 머리 · 빨간 뿔 · 불꽃 눈 · 빨간 옷과 검은 사슬 · 손끝의 붉은 불꽃", "looks": "검정+빨강 끝 짧은 머리, 한쪽 빨간 뿔, 한쪽 눈은 활활 타오르는 불꽃·다른 한쪽은 빨간 눈, 빨간 옷과 검은 사슬(X자), 손끝에 감도는 붉은 불꽃", "role": "마녀가 만든 나쁜 영혼이 몸속에 들어가 탄생했어요 — 시즌 1의 빌런", "point": "원래는 착한 아이 — 로버가 진짜 마음을 구해줬어요 (5·7·8화)", "img": "assets/chars/demonking.webp"}, {"id": "greed", "group": 3, "num": 19, "name": "부자의 악마", "sub": "욕심의 악마 · 반짝이는 금·보석 컬렉터", "emoji": "💰", "tag": "정본 도감", "tagKind": "", "mediaDesc": "밝은 초록 머리(남자) · 다이아몬드·에메랄드·금 머리 장식 · 노란 눈+파란 눈 이색눈 · 에메랄드빛 정장 재킷 · 금화와 보석", "looks": "밝은 초록 머리(남자), 다이아몬드·에메랄드·금 머리 장식과 금실, 노란 눈 + 파란 눈 이색눈, 금색 장식 에메랄드빛 정장 재킷 & 파란 넥타이, 금화·에메랄드·다이아몬드", "role": "악마즈 — 사람들의 욕심을 이용하는 남자 악마 (목소리도 남자!)", "point": "“흐흐흐… 모든 다이아몬드와 금화는 전부 내 거야!”", "img": "assets/chars/greed.webp"}, {"id": "wanbi", "group": 3, "num": 20, "name": "완비", "sub": "빨간 뿔에 멍~한 표정, 사랑스러운 바보 캐릭터", "emoji": "🌀", "tag": "정본 도감", "tagKind": "", "mediaDesc": "까만 단발머리 · 한쪽 빨간 뿔 · 멍~한 동글 눈 · 입가에 침 한 방울 · 노란 목폴라 스웨터", "looks": "까만 단발머리 + 단정한 앞머리, 한쪽 빨간 뿔, 동글 눈 + 멍~한 눈빛, 입가에 흘린 침 한 방울, 노란 목폴라 스웨터", "role": "아무 생각 없는 사랑스러운 바보 캐릭터 — 덜렁대는 매력", "point": "“어? 나 뭐 하고 있었더라… 까먹었당!”", "img": "assets/chars/wanbi.webp"}, {"id": null, "group": 3, "num": null, "name": "악지", "sub": "대마왕의 조수 → 마녀의 조수", "emoji": "💔", "tag": "시안", "tagKind": "draft", "draft": true, "looks": "시안 — 아직 공개된 정본 그림이 없어요", "role": "원래 대마왕의 조수였다가, 대마왕이 돌아간 뒤 심심해져 마녀의 조수가 됐어요. 예쁜 요정으로 변해 달콤한 말로 사람들을 유혹해요", "point": "2화 “너만 빼고 모두 너를 싫어한대~♡” · 대마왕과 다시 만나면 약간 놀라요", "img": ""}, {"id": null, "group": 3, "num": null, "name": "검연", "sub": "검은 연기처럼 속삭이는 악당", "emoji": "🌫️", "tag": "시안", "tagKind": "draft", "draft": true, "looks": "시안 — 아직 공개된 정본 그림이 없어요", "role": "사람들의 귀에 다가가 나쁜 마음을 속삭여요", "point": "2화 “사실은 말이야… 그 친구가 널 험담하더라?”", "img": ""}, {"id": "elf", "group": 4, "num": 7, "name": "지나가던 엘프", "sub": "바람처럼 지나가던 뾰족귀 엘프", "emoji": "🧝", "tag": "정본 도감", "tagKind": "", "mediaDesc": "뾰족한 엘프 귀 · 금발 웨이브 보브 · 올리브빛 초록 눈 · 초록 망토와 튜닉", "looks": "뾰족한 엘프 귀, 금발 웨이브 보브, 올리브빛 초록 눈, 초록 망토 & 튜닉", "role": "‘엘프별트리 사건’ 1화 〈엘프의 초대권〉에 등장해요", "point": "“그냥 지나가는 길이야… 좋은 날이네!”", "img": "assets/chars/elf.webp"}, {"id": "ballerina", "group": 4, "num": 8, "name": "저주가 걸린 발레 인형", "sub": "영원히 춤을 춰야 하는 저주받은 발레 인형", "emoji": "🩰", "tag": "정본 도감", "tagKind": "", "mediaDesc": "금발 하이 번 머리 + 핑크 리본 · 빨강·파랑 오드아이 · 분홍 발레 튀튀와 토슈즈", "looks": "금발 하이 번 머리 + 핑크 리본, 빨강·파랑 오드아이, 인형처럼 하얀 피부, 분홍 발레 튀튀 & 토슈즈", "role": "저주에 걸려 영원히 춤을 춰야 하는 캐릭터", "point": "“나랑… 영원히 춤출래?”", "img": "assets/chars/ballerina.webp"}, {"id": "melty", "group": 4, "num": 9, "name": "멜티 아이스크림", "sub": "녹아내리는 중! 해결법을 읽느라 정신없는 독서가", "emoji": "🍦", "tag": "정본 도감", "tagKind": "", "mediaDesc": "길고 검은 생머리 · 한쪽만 뜬 졸린 눈 · 민트색 스웨터 · 펼친 책과 녹아내리는 아이스크림 방울", "looks": "길고 검은 생머리, 한쪽만 뜬 졸린 눈, 민트색 스웨터 + 흰 깃, 펼친 책과 녹아내리는 아이스크림 방울", "role": "몸이 녹는 병에 걸렸지만 포기하지 않아요 — 해결법이 적힌 책을 읽는 중", "point": "“잠깐만… 빨리 읽으면 안 녹을 거야!”", "img": "assets/chars/melty.webp"}, {"id": "ice_fairy", "group": 4, "num": 10, "name": "얼음의 요정", "sub": "겨울이 집인 차갑고 우아한 얼음 요정", "emoji": "❄️", "tag": "정본 도감", "tagKind": "", "mediaDesc": "연파랑 긴 웨이브 머리 · 반짝이는 하늘색 눈 · 눈꽃 장식 하늘빛 드레스 · 반짝이는 얼음 날개", "looks": "연파랑 긴 웨이브 머리, 반짝이는 하늘색 눈, 눈꽃 장식 하늘빛 드레스, 반짝이는 얼음 날개", "role": "겨울과 얼음을 다스리는 요정", "point": "“차분하게. 겨울이 내 집이야.”", "img": "assets/chars/ice_fairy.webp"}, {"id": "lightning_fairy", "group": 4, "num": 11, "name": "번개 요정", "sub": "번쩍! 짜릿하게 빠른 번개 요정", "emoji": "⚡", "tag": "정본 도감", "tagKind": "", "mediaDesc": "어두운 머리 + 노란빛 끝 · 번개 모양 동공의 노란 눈 · 번개 무늬 장갑 · 노란 꽃 티셔츠", "looks": "어두운 머리 + 노란빛 끝, 번개 모양 동공의 노란 눈, 번개 무늬 장갑, 노란 꽃 티셔츠", "role": "어둠 속 번개를 다루는 요정 — 빠르고 짜릿한 에너지", "point": "“짜릿! 너무 느려!”", "img": "assets/chars/lightning_fairy.webp"}, {"id": "student", "group": 4, "num": 14, "name": "공부에 지친 대학생", "sub": "시험 기간에 지친 안경 쓴 대학생", "emoji": "📚", "tag": "정본 도감", "tagKind": "", "mediaDesc": "동그란 안경 · 커피와 두꺼운 책 · 눈 밑 다크서클", "looks": "동그란 안경, 커피와 두꺼운 책, 눈 밑 다크서클이 포인트", "role": "시험 기간에 지친 대학생 — 커피 한 잔 더 마시면 공부할 수 있어요", "point": "“하아… 커피 한 잔 더 마시면 공부할 수 있어…!”", "img": "assets/chars/student.webp"}, {"id": "birthday", "group": 4, "num": 16, "name": "생일 요정", "sub": "선물 상자와 별 지팡이를 든 생일 요정", "emoji": "🎂", "tag": "정본 도감", "tagKind": "", "mediaDesc": "금발 머리 · 파티 모자 · 한쪽 눈에 하얀 안대 · 선물 상자와 별 지팡이", "looks": "금발 머리, 파티 모자, 한쪽 눈에 하얀 안대, 선물 상자와 별 지팡이", "role": "생일을 축하해 주는 요정", "point": "“생일 축하해! 선물이랑 마법 별빛을 줄게!”", "img": "assets/chars/birthday.webp"}, {"id": "mask", "group": 4, "num": 17, "name": "빨간 마스크 느낌 캐릭터", "sub": "이름은 까먹었지만 신비로운 장난꾸러기", "emoji": "🎭", "tag": "정본 도감", "tagKind": "", "mediaDesc": "크림빛 금발 · 노란 눈+빨간 눈 이색눈 · 볼의 X 반창고 · 회색 스웨터와 노란 리본", "looks": "크림빛 금발 숱 많은 짧은 머리 + X 머리핀, 노란 눈 + 빨간 눈 이색눈, 볼의 X 모양 반창고, 회색 스웨터 + 노란 리본, 마스크는 쓰지 않은 맨얼굴", "role": "사람들의 욕심을 이용해 눈에 안 보이는 함정을 파는 까칠하고 신비로운 방해자", "point": "“까꿍! 두 눈 중에 어느 쪽이 진짜일까? 맞혀 봐!”", "img": "assets/chars/mask.webp"}, {"id": "m21", "group": 5, "num": 21, "name": "미정 친구 #21", "sub": "금발 장발 · 브이 포즈 · 반짝눈", "emoji": "✌️", "tag": "이름 확인 중", "tagKind": "", "mediaDesc": "금발 장발 · 분홍 리본 · 반짝이는 금빛 한쪽 눈과 윙크 · 크림 프릴 깃 분홍 원피스 · 브이 포즈", "looks": "금발 장발 + 분홍 리본·하이라이트, 반짝이는 금빛 한쪽 눈 + 윙크, 크림 프릴 깃 분홍 원피스, 브이(V) 포즈", "role": "이름과 설정을 추후 공개할 친구예요 — 이름 확인 중!", "point": "“브이! 히히, 만나서 반가워! 내 이름은 곧 알려 줄게!”", "img": "assets/chars/m21.webp"}, {"id": "m22", "group": 5, "num": 22, "name": "미정 친구 #22", "sub": "노란 단발 · 별 티 · 주근깨", "emoji": "⭐", "tag": "이름 확인 중", "tagKind": "", "mediaDesc": "노란 단발머리 · 주황빛 반짝이는 눈과 볼 주근깨 · 노란 별 티셔츠 · 주황 장갑 · 볼에 손 얹은 포즈", "looks": "노란 단발머리 + 작은 머리띠 리본, 주황빛 반짝이는 눈 + 볼 주근깨, 노란 별 티셔츠, 주황 장갑, 볼에 손 얹은 수줍은 포즈", "role": "이름과 설정을 추후 공개할 친구예요 — 이름 확인 중!", "point": "“음, 안녕… 별 좋아해? 내가 제일 좋아하는 거야.”", "img": "assets/chars/m22.webp"}, {"id": "m23", "group": 5, "num": 23, "name": "미정 친구 #23", "sub": "남자 매니저 · MANAGER", "emoji": "📋", "tag": "이름 확인 중", "tagKind": "", "mediaDesc": "갈색 짧은 머리 + 작은 뿔 하나 · 윙크와 주황 별 모양 눈 · MANAGER 남색 카라 셔츠 · 연파랑 긴바지", "looks": "갈색 짧은 머리(남자) + 작은 뿔 하나, 윙크 + 빛나는 주황 별 모양 눈, ‘MANAGER’ 적힌 남색 카라 셔츠, 연파랑 긴바지", "role": "직업은 매니저(MANAGER)! 이름과 설정을 추후 공개할 친구예요", "point": "“매니저 출동! 팀을 도울 준비 완료야!”", "img": "assets/chars/m23.webp"}, {"id": "m24", "group": 5, "num": 24, "name": "미정 친구 #24", "sub": "금발 Y티 · 큰 파란 눈", "emoji": "💙", "tag": "이름 확인 중", "tagKind": "", "mediaDesc": "금발 짧은 머리 · 큰 하늘색 파란 눈 · 흰·하늘색 Y 티셔츠와 초록 잎 장식 · 하늘색 반바지", "looks": "금발 짧은 머리, 큰 하늘색 파란 눈, 흰·하늘색 ‘Y’ 티셔츠 + 초록 잎 장식, 하늘색 반바지", "role": "이름과 설정을 추후 공개할 친구예요 — 이름 확인 중!", "point": "“야호, 안녕! 내 Y 봤어? 만나서 반가워!”", "img": "assets/chars/m24.webp"}, {"id": "m25", "group": 5, "num": 25, "name": "미정 친구 #25", "sub": "회색 피부 · 초록 티", "emoji": "💚", "tag": "이름 확인 중", "tagKind": "", "mediaDesc": "회색빛 피부 · 까만 단발머리 · 동그랗게 빛나는 주황·호박빛 눈 · 초록 티셔츠와 흰 반소매 · 연분홍 치마", "looks": "회색빛 피부, 까만 단발머리 + 삐죽 앞머리, 동그랗게 빛나는 주황·호박빛 눈, 초록 티셔츠 + 흰 반소매, 연분홍 치마", "role": "이름과 설정을 추후 공개할 친구예요 — 이름 확인 중!", "point": "“어… 안녕. 이 초록색 예쁘지? …난 그냥 구경 중이야.”", "img": "assets/chars/m25.webp"}, {"id": "m26", "group": 5, "num": 26, "name": "미정 친구 #26", "sub": "연노랑 머리 · 보라 눈 시크", "emoji": "🖤", "tag": "이름 확인 중", "tagKind": "", "mediaDesc": "연노랑 긴 머리 + 검정 앞머리 한 줄 · 반쯤 감긴 보라·자주색 눈 · 까만 재킷과 흰 셔츠", "looks": "연노랑(연두빛) 긴 머리, 검정 앞머리 한 줄, 반쯤 감긴 보라·자주색 눈, 까만 재킷 + 흰 셔츠, 한 손 주먹 쥔 시크한 포즈", "role": "이름과 설정을 추후 공개할 친구예요 — 이름 확인 중!", "point": "“흥. 너무 오래 쳐다보지 마. …뭐, 만나서 반가워.”", "img": "assets/chars/m26.webp"}, {"id": "m27", "group": 5, "num": 27, "name": "미정 친구 #27", "sub": "양갈래 장발 · 넥타이 · 윙크", "emoji": "😉", "tag": "이름 확인 중", "tagKind": "", "mediaDesc": "갈색 양갈래 장발 · 네잎클로버 머리핀 · 윙크와 큰 파란 눈 · 흰 셔츠와 빨간 넥타이, 보라 조끼", "looks": "갈색 양갈래 장발(트윈테일), 초록 네잎클로버 머리핀 + 보라·노랑 머리끈, 윙크 + 큰 파란 눈, 흰 셔츠 + 빨간 넥타이 + 보라 조끼", "role": "로버의 다른 버전인지 별도 캐릭터인지 확인 중인 친구예요", "point": "“윙크! 찰칵! 만나서 반가워— 맞혀 봐, 난 누구게?”", "img": "assets/chars/m27.webp"}];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function charNum(c) { return c.num == null ? '' : (c.num < 10 ? '0' + c.num : '' + c.num); }
  function charMediaHTML(c) {
    if (c.draft) {
      return '<div class="cc-media draft" role="img" aria-label="' + esc(c.name) + ' — 캐릭터 시안">' +
        '<span class="cc-tag draft">시안</span>' +
        '<span class="dr-emoji" aria-hidden="true">' + c.emoji + '</span>' +
        '<b class="dr-big">' + esc(c.name) + '</b>' +
        '<span class="dr-sub">정본 그림 공개 전 · 설정 카드</span>' +
        '</div>';
    }
    const tagCls = c.tagKind === 'redraw' ? ' redraw' : '';
    const cap = c.name + ' — ' + c.tag + ' · ' + (c.mediaDesc || c.looks || '');
    return '<button type="button" class="cc-media" data-lightbox data-full="' + c.img +
      '" data-caption="' + esc(cap) + '" aria-label="' + esc(c.name + ' 도감 일러스트 크게 보기') + '">' +
      '<img src="' + c.img + '" alt="' + esc(c.name + ' — ' + c.tag + ' 일러스트') + '" width="540" height="720" loading="lazy" decoding="async">' +
      (c.num != null ? '<span class="cc-num" aria-hidden="true">No.' + charNum(c) + '</span>' : '') +
      '<span class="cc-tag' + tagCls + '">' + esc(c.tag) + '</span>' +
      '</button>';
  }
  function charCardHTML(c) {
    return '<article class="charcard' + (c.draft ? ' is-draft' : '') + '">' +
      charMediaHTML(c) +
      '<div class="charcard-top"><span class="charcard-emoji" aria-hidden="true">' + c.emoji + '</span><div><h4>' + esc(c.name) + '</h4><span class="csub">' + esc(c.sub) + '</span></div></div>' +
      '<p class="cfield"><span class="fk">외형</span><span>' + esc(c.looks) + '</span></p>' +
      '<p class="cfield"><span class="fk">역할</span><span>' + esc(c.role) + '</span></p>' +
      '<p class="cfield pt"><span class="fk">포인트</span><span>' + esc(c.point) + '</span></p>' +
      '</article>';
  }
  const GROUP_LOGOS = { 0: 'assets/logo_animalz.webp', 3: 'assets/logo_devilz.webp' };
  function initCharacters() {
    const root = $('#char-root');
    if (!root) return;
    let h = '';
    for (let g = 0; g < CHAR_GROUPS.length; g++) {
      const grp = CHAR_GROUPS[g];
      const items = CHARS.filter((c) => c.group === g);
      if (!items.length) continue;
      h += '<div class="chargroup">' +
        '<div class="chargroup-head">' +
        (GROUP_LOGOS[g] ? '<img class="chargroup-logo" src="' + GROUP_LOGOS[g] + '" alt="" width="220" height="110" loading="lazy">' : '') +
        '<h3>' + grp.title + '</h3>' +
        '<span class="gcnt">' + items.length + '명</span>' +
        '<span class="gcnt names">' + grp.names + '</span>' +
        '</div><div class="charcards">';
      for (const c of items) h += charCardHTML(c);
      h += '</div></div>';
    }
    root.innerHTML = h;
  }

  /* ================================================================
     5. MEDIA — 노래·영상은 한 번에 하나만 재생
     ================================================================ */
  function initMedia() {
    const audios = $$('audio.song-audio');
    const videos = $$('video');
    audios.forEach((a) => {
      a.addEventListener('play', () => {
        audios.forEach((o) => { if (o !== a && !o.paused) { try { o.pause(); } catch (_) {} } });
        videos.forEach((v) => { if (!v.paused) { try { v.pause(); } catch (_) {} } });
      });
    });
    videos.forEach((v) => {
      v.addEventListener('play', () => {
        audios.forEach((o) => { if (!o.paused) { try { o.pause(); } catch (_) {} } });
        videos.forEach((o) => { if (o !== v && !o.paused) { try { o.pause(); } catch (_) {} } });
      });
    });
  }

  /* ================================================================
     BOOT
     ================================================================ */
  function boot() {
    initCharacters();
    initEngine();
    initPieces();
    initLightbox();
    initMedia();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
