/* =========================================================
   오니클로버 v11 app.js
   1) 스크롤 등장
   2) 히어로 캐릭터 무대 (인사말, 바운스, 친구 전환, 반짝이 터뜨리기, 클로버 모으기)
   3) 네잎클로버 네 조각 전환
   4) 노래 플레이어 + 리릭 뮤직비디오 연결
   5) 동화 1화~8화 가로 넘기기
   6) 로블록스 월드 더 보기
   7) 전체 친구 35명 도감
   8) 스크롤 진행 막대, 헤더 그림자, 활성 메뉴, 맨 위로
   ========================================================= */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 1. 스크롤 등장 ---------------- */
  const revealEls = $$('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });
    revealEls.forEach((el) => io.observe(el));
  }

  /* ---------------- 2. 히어로 캐릭터 무대 ---------------- */
  const FRIENDS = {
    rover: {
      name: '로버', img: 'assets/critter_rover.webp', alt: '로버',
      lines: [
        '안녕! 나는 로버야. 네 마음에 필요한 한 조각을 찾아줄게!',
        '행운의 네잎클로버, 찾았어!',
        '네잎클로버 지팡이, 반짝!',
        '오늘도 해피타운을 지킬게!'
      ]
    },
    nyango: {
      name: '냥고', img: 'assets/critter_nyango.webp', alt: '냥고',
      lines: [
        '냥! 오늘도 행스타그램 각이다냥~',
        '내 우산 방패는 튼튼하다냥!',
        '해피타운의 아침은 역시 이 맛이지냥!'
      ]
    },
    neuki: {
      name: '늑이', img: 'assets/critter_neuki.webp', alt: '늑이',
      lines: [
        '…별일 없으면 조용히 있을게.',
        '추리책 읽으러 방에 있을게. 진짜로.',
        '…귀신 얘기는 꺼내지 마.'
      ]
    },
    silmeong: {
      name: '실멍', img: 'assets/critter_silmeong.webp', alt: '실멍',
      lines: [
        '꽃에 물 주고 한숨 자야지…',
        '5분만… 아니, 30분만 잘게…',
        '꽃밭에 물 주러 가는 길이야…'
      ]
    }
  };

  const stage = $('#stage');
  const stageChar = $('#stageChar');
  const stageImg = $('#stageImg');
  const bubble = $('#stageBubble');
  const pills = $$('.pill');
  const burstLayer = $('#stageBurst');
  const cloverPill = $('#cloverPill');
  const cloverCount = $('#cloverCount');
  let current = 'rover';
  let lineIndex = 0;

  function say(text) {
    bubble.textContent = text;
    bubble.classList.remove('is-on');
    void bubble.offsetWidth;
    bubble.classList.add('is-on');
  }

  function bounce() {
    if (reduceMotion) return;
    stageChar.classList.remove('is-bounce');
    void stageChar.offsetWidth;
    stageChar.classList.add('is-bounce');
  }

  stageImg.addEventListener('animationend', (e) => {
    if (e.animationName === 'bounce') stageChar.classList.remove('is-bounce');
  });

  /* 무대 안에서만 터지는 하트, 클로버, 반짝임 */
  const POP_KINDS = ['heart', 'clover', 'spark'];

  function spawnBurst(origin, count, lateral) {
    if (reduceMotion || !burstLayer || !stage) return;
    const sRect = stage.getBoundingClientRect();
    const total = count || 12;
    const ox = origin ? origin.x - sRect.left : sRect.width / 2;
    const oy = origin ? origin.y - sRect.top : sRect.height * 0.58;
    const spreadX = lateral || 88;

    for (let i = 0; i < total; i++) {
      const kind = POP_KINDS[i % POP_KINDS.length];
      const el = document.createElement('span');
      el.className = `pop pop-${kind}`;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.0;
      const dist = 50 + Math.random() * 84;
      el.style.left = (ox + (Math.random() - 0.5) * spreadX).toFixed(1) + 'px';
      el.style.top = (oy + (Math.random() - 0.5) * 44).toFixed(1) + 'px';
      el.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'px');
      el.style.setProperty('--dy', (Math.sin(angle) * dist).toFixed(1) + 'px');
      el.style.setProperty('--rot', Math.round(Math.random() * 90 - 45) + 'deg');
      el.style.setProperty('--sz', Math.round(11 + Math.random() * 9) + 'px');
      el.style.animationDelay = (Math.random() * 0.07).toFixed(2) + 's';
      el.innerHTML = `<svg aria-hidden="true"><use href="#ic-${kind}"/></svg>`;
      burstLayer.appendChild(el);
      window.setTimeout(() => el.remove(), 1300);
    }
  }

  function selectFriend(key, opts = {}) {
    const friend = FRIENDS[key];
    if (!friend) return;
    const changed = key !== current;
    current = key;
    lineIndex = 0;

    pills.forEach((p) => {
      const on = p.dataset.key === key;
      p.classList.toggle('is-on', on);
      p.setAttribute('aria-selected', String(on));
    });

    if (!changed) {
      if (!opts.silent) { bounce(); say(friend.lines[0]); }
      return;
    }

    stage.dataset.theme = key;
    stageChar.classList.add('is-swap');

    window.setTimeout(() => {
      stageImg.src = friend.img;
      stageImg.alt = friend.alt;
      stageChar.setAttribute('aria-label', `${friend.name}에게 인사해 보기`);
      stageChar.classList.remove('is-swap');
      bounce();
    }, 180);

    window.setTimeout(() => say(friend.lines[0]), 230);
  }

  pills.forEach((pill) => {
    pill.addEventListener('click', () => selectFriend(pill.dataset.key));
  });

  stageChar.addEventListener('click', () => {
    const friend = FRIENDS[current];
    lineIndex = (lineIndex + 1) % friend.lines.length;
    bounce();
    say(friend.lines[lineIndex]);
    spawnBurst(null, 12);
  });

  // 마우스를 올려도 살짝 반겨요 (짧은 간격으로 반복되지 않게)
  let lastHover = 0;
  stageChar.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    const now = Date.now();
    if (now - lastHover < 1500) return;
    lastHover = now;
    bounce();
  });

  // 클로버 모으기: 누를 때마다 +1, 네 개와 열 개에서 특별한 반응이 열려요
  const CLOVER_MILESTONES = {
    4: '클로버가 네 조각 모였어! 마음이 반짝반짝!',
    10: '클로버 열 개 모았어! 오늘 행운이 가득해!'
  };
  let clovers = 0;

  if (cloverPill && cloverCount) {
    cloverPill.addEventListener('click', () => {
      clovers += 1;
      cloverCount.textContent = String(clovers);
      cloverPill.setAttribute('aria-label', `클로버 모으기, 지금 ${clovers}개`);
      cloverPill.classList.remove('is-pop');
      void cloverPill.offsetWidth;
      cloverPill.classList.add('is-pop');
      if (clovers >= 4) cloverPill.classList.add('is-lucky');
      if (clovers >= 10) cloverPill.classList.add('is-full');

      const pRect = cloverPill.getBoundingClientRect();
      spawnBurst({ x: pRect.left + pRect.width / 2, y: pRect.top + pRect.height / 2 }, 6, 48);

      const line = CLOVER_MILESTONES[clovers];
      if (line) {
        say(line);
        spawnBurst(null, clovers >= 10 ? 18 : 12);
      }
    });
  }

  // 첫 인사: 캐릭터가 자리 잡은 뒤 말을 건네요
  window.setTimeout(() => say(FRIENDS.rover.lines[0]), 650);

  /* ---------------- 3. 네잎클로버 네 조각 ---------------- */
  const PIECES = {
    hope: {
      kicker: '첫 번째 조각', name: '희망',
      quote: '“작은 씨앗 하나가 봄을 부르듯, 희망은 오늘을 견디게 해.”',
      desc: '해피타운이 어두워져도 로버는 먼저 내일의 빛을 떠올려요. 희망의 조각은 지친 친구의 등을 살며시 밀어 주는 마법이에요.',
      accent: '#3FA968', ink: '#217A45', tint: '#E8F5EA'
    },
    trust: {
      kicker: '두 번째 조각', name: '믿음',
      quote: '“서로를 믿는 마음이 가장 단단한 방패가 돼.”',
      desc: '우산 방패를 든 냥고처럼, 믿음의 조각은 친구를 가리지 않고 지켜 주는 힘이에요. 한 번 믿기 시작하면 끝까지 함께해요.',
      accent: '#3F97DC', ink: '#1F6BA8', tint: '#E8F2FC'
    },
    love: {
      kicker: '세 번째 조각', name: '사랑',
      quote: '“상대의 마음을 읽을 때, 우리는 한 뼘 더 가까워져.”',
      desc: '검연의 검은 속삭임도 사랑 앞에서는 힘을 잃어요. 사랑의 조각은 마음과 마음을 이어 주는 반짝이는 실이에요.',
      accent: '#EC5F8D', ink: '#C23E72', tint: '#FDEBF2'
    },
    luck: {
      kicker: '네 번째 조각', name: '행운',
      quote: '“행운은 기다리는 게 아니라, 함께 찾아가는 거야!”',
      desc: '해피타운 어딘가에 숨은 네잎클로버처럼, 행운의 조각은 마지막 한 조각에서 반짝 빛나요.',
      accent: '#D99B00', ink: '#96600F', tint: '#FFF4D6'
    }
  };

  const piecesEl = $('#pieces');
  const pieceBtns = $$('.piece');
  const piecePanel = $('#piecePanel');
  const pieceEls = {
    kicker: $('#pieceKicker'), name: $('#pieceName'),
    quote: $('#pieceQuote'), desc: $('#pieceDesc')
  };
  let pieceTimer = 0;

  function pickPiece(key) {
    const piece = PIECES[key];
    if (!piece) return;
    pieceBtns.forEach((b) => {
      const on = b.dataset.key === key;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', String(on));
    });
    piecesEl.style.setProperty('--accent', piece.accent);
    piecesEl.style.setProperty('--accent-ink', piece.ink);
    piecesEl.style.setProperty('--tint', piece.tint);

    piecePanel.classList.add('is-fade');
    window.clearTimeout(pieceTimer);
    pieceTimer = window.setTimeout(() => {
      pieceEls.kicker.textContent = piece.kicker;
      pieceEls.name.textContent = piece.name;
      pieceEls.quote.textContent = piece.quote;
      pieceEls.desc.textContent = piece.desc;
      piecePanel.classList.remove('is-fade');
    }, reduceMotion ? 0 : 170);
  }

  pieceBtns.forEach((btn) => {
    btn.addEventListener('click', () => pickPiece(btn.dataset.key));
  });

  /* ---------------- 4. 노래 플레이어 + 리릭 뮤직비디오 ---------------- */
  const tracks = $$('.track');
  const mvVideo = $('#mvVideo');

  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = String(Math.floor(sec % 60)).padStart(2, '0');
    return `${m}:${s}`;
  }

  tracks.forEach((track) => {
    const audio = $('audio', track);
    const btn = $('.track-play', track);
    const fill = $('.track-fill', track);
    const timeEl = $('.track-time', track);
    const bar = $('.track-bar', track);
    const title = $('.track-title', track).textContent;
    const setLabel = (playing) => btn.setAttribute('aria-label', `${title} ${playing ? '멈춤' : '재생'}`);

    audio.addEventListener('loadedmetadata', () => {
      if (isFinite(audio.duration)) timeEl.textContent = fmtTime(audio.duration);
    });
    audio.addEventListener('timeupdate', () => {
      if (audio.duration) fill.style.width = `${(audio.currentTime / audio.duration) * 100}%`;
    });
    audio.addEventListener('play', () => {
      track.classList.add('is-playing');
      setLabel(true);
    });
    audio.addEventListener('pause', () => {
      track.classList.remove('is-playing');
      setLabel(false);
    });
    audio.addEventListener('ended', () => {
      track.classList.remove('is-playing');
      setLabel(false);
      fill.style.width = '0%';
      try { audio.currentTime = 0; } catch (err) { /* noop */ }
    });

    btn.addEventListener('click', () => {
      if (audio.paused) {
        tracks.forEach((other) => {
          if (other !== track) {
            const a = $('audio', other);
            if (!a.paused) a.pause();
          }
        });
        if (mvVideo && !mvVideo.paused) mvVideo.pause();
        const playing = audio.play();
        if (playing && playing.catch) playing.catch(() => {});
      } else {
        audio.pause();
      }
    });

    bar.addEventListener('click', (e) => {
      const rect = bar.getBoundingClientRect();
      const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
      if (isFinite(audio.duration)) audio.currentTime = ratio * audio.duration;
    });
  });

  // 뮤직비디오를 재생하면 노래도 잠시 멈춰요
  if (mvVideo) {
    mvVideo.addEventListener('play', () => {
      tracks.forEach((other) => {
        const a = $('audio', other);
        if (!a.paused) a.pause();
      });
    });
  }

  /* ---------------- 5. 동화 1화~8화 가로 넘기기 ---------------- */
  const epTrack = $('#epTrack');
  const epPrev = $('#epPrev');
  const epNext = $('#epNext');

  if (epTrack && epPrev && epNext) {
    const step = () => Math.max(epTrack.clientWidth * 0.8, 240);
    const updateEpNav = () => {
      const max = epTrack.scrollWidth - epTrack.clientWidth - 2;
      epPrev.disabled = epTrack.scrollLeft <= 2;
      epNext.disabled = epTrack.scrollLeft >= max;
    };
    epPrev.addEventListener('click', () => epTrack.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    epNext.addEventListener('click', () => epTrack.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' }));
    epTrack.addEventListener('scroll', updateEpNav, { passive: true });
    window.addEventListener('resize', updateEpNav);
    updateEpNav();
  }

  /* ---------------- 6. 로블록스 월드 더 보기 ---------------- */
  const moreGames = $('#moreGames');
  const extraGames = $$('.game-extra');

  if (moreGames) {
    moreGames.addEventListener('click', () => {
      const opened = moreGames.getAttribute('aria-expanded') === 'true';
      moreGames.setAttribute('aria-expanded', String(!opened));
      extraGames.forEach((el) => {
        el.hidden = opened;
        if (!opened) el.classList.add('in');
      });
      moreGames.textContent = opened ? '월드 4개 더 보기' : '접기';
    });
  }

  /* ---------------- 7. 전체 친구 35명 도감 ---------------- */
  const CHARS = [
    {"name": "로버", "sub": "오니클로버 주인공, 해피타운의 히어로", "img": "assets/chars/rover.webp", "emoji": "🍀"},
    {"name": "냥고", "sub": "동물즈 둘째, ‘태양의 아이’", "img": "assets/chars/nyango.webp", "emoji": "🐱"},
    {"name": "늑이", "sub": "동물즈 첫째, ‘달의 아이’", "img": "assets/chars/neuki.webp", "emoji": "🐺"},
    {"name": "실멍", "sub": "동물즈 막내, ‘새벽의 아이’", "img": "assets/chars/silmeong.webp", "emoji": "🐶"},
    {"name": "세미", "sub": "로버를 돌봐주는 메이드", "img": "assets/chars/semi.webp", "emoji": "☕"},
    {"name": "엄마", "sub": "해피타운 가족, 로버의 엄마", "img": "assets/chars/mom.webp", "emoji": "🌷"},
    {"name": "아빠", "sub": "해피타운 가족, 로버의 아빠", "img": "", "emoji": "🌳"},
    {"name": "사촌 오빠", "sub": "해피타운 가족, 로버의 사촌 오빠", "img": "", "emoji": "🍃"},
    {"name": "사촌 언니", "sub": "해피타운 가족, 로버의 사촌 언니", "img": "assets/chars/cousin.webp", "emoji": "🌸"},
    {"name": "마녀 (미나)", "sub": "어둠을 퍼뜨리는 수수께끼의 마녀", "img": "assets/chars/witch.webp", "emoji": "🧙‍♀️"},
    {"name": "사이다 악마", "sub": "옥황상제님의 최고 등급 심부름꾼", "img": "assets/chars/cider.webp", "emoji": "😈"},
    {"name": "노미", "sub": "이름표 원화에서 새로 확인된 친구", "img": "assets/chars/nomi.webp", "emoji": "🌟"},
    {"name": "큐피트", "sub": "사랑의 화살을 준비하는 발랄한 큐피트", "img": "assets/chars/cupid.webp", "emoji": "🏹"},
    {"name": "요정", "sub": "행복을 전하는 밝고 다정한 요정", "img": "assets/chars/fairy.webp", "emoji": "🧚"},
    {"name": "로버 팬", "sub": "로버를 응원하는 남자아이", "img": "assets/chars/roverfan.webp", "emoji": "🧢"},
    {"name": "대마왕", "sub": "나쁜 영혼에 잠식된 강한 적", "img": "assets/chars/demonking.webp", "emoji": "👑"},
    {"name": "부자의 악마", "sub": "욕심의 악마, 반짝이는 금, 보석 컬렉터", "img": "assets/chars/greed.webp", "emoji": "💰"},
    {"name": "완비", "sub": "빨간 뿔에 멍~한 표정, 사랑스러운 바보 캐릭터", "img": "assets/chars/wanbi.webp", "emoji": "🌀"},
    {"name": "악지", "sub": "대마왕의 조수였다가 마녀의 조수가 됐어요", "img": "", "emoji": "💔"},
    {"name": "검연", "sub": "검은 연기처럼 속삭이는 악당", "img": "", "emoji": "🌫️"},
    {"name": "지나가던 엘프", "sub": "바람처럼 지나가던 뾰족귀 엘프", "img": "assets/chars/elf.webp", "emoji": "🧝"},
    {"name": "저주가 걸린 발레 인형", "sub": "영원히 춤을 춰야 하는 저주받은 발레 인형", "img": "assets/chars/ballerina.webp", "emoji": "🩰"},
    {"name": "멜티 아이스크림", "sub": "녹아내리는 중! 해결법을 읽느라 정신없는 독서가", "img": "assets/chars/melty.webp", "emoji": "🍦"},
    {"name": "얼음의 요정", "sub": "겨울이 집인 차갑고 우아한 얼음 요정", "img": "assets/chars/ice_fairy.webp", "emoji": "❄️"},
    {"name": "번개 요정", "sub": "번쩍! 짜릿하게 빠른 번개 요정", "img": "assets/chars/lightning_fairy.webp", "emoji": "⚡"},
    {"name": "공부에 지친 대학생", "sub": "시험 기간에 지친 안경 쓴 대학생", "img": "assets/chars/student.webp", "emoji": "📚"},
    {"name": "생일 요정", "sub": "선물 상자와 별 지팡이를 든 생일 요정", "img": "assets/chars/birthday.webp", "emoji": "🎂"},
    {"name": "빨간 마스크 느낌 캐릭터", "sub": "이름은 까먹었지만 신비로운 장난꾸러기", "img": "assets/chars/mask.webp", "emoji": "🎭"},
    {"name": "미정 친구 #21", "sub": "금발 장발, 브이 포즈, 반짝눈", "img": "assets/chars/m21.webp", "emoji": "✌️"},
    {"name": "미정 친구 #22", "sub": "노란 단발, 별 티, 주근깨", "img": "assets/chars/m22.webp", "emoji": "⭐"},
    {"name": "미정 친구 #23", "sub": "남자 매니저, MANAGER", "img": "assets/chars/m23.webp", "emoji": "📋"},
    {"name": "미정 친구 #24", "sub": "금발 Y티, 큰 파란 눈", "img": "assets/chars/m24.webp", "emoji": "💙"},
    {"name": "미정 친구 #25", "sub": "회색 피부, 초록 티", "img": "assets/chars/m25.webp", "emoji": "💚"},
    {"name": "미정 친구 #26", "sub": "연노랑 머리, 보라 눈 시크", "img": "assets/chars/m26.webp", "emoji": "🖤"},
    {"name": "미정 친구 #27", "sub": "양갈래 장발, 넥타이, 윙크", "img": "assets/chars/m27.webp", "emoji": "😉"}
  ];

  const deck = $('#deck');
  const deckGrid = $('#deckGrid');
  const openDeck = $('#openDeck');
  const deckClose = $('#deckClose');

  if (deck && deckGrid && CHARS.length) {
    CHARS.forEach((c) => {
      const li = document.createElement('li');
      li.className = 'deck-item';

      const pic = document.createElement('div');
      pic.className = 'deck-pic';
      if (c.img) {
        const im = document.createElement('img');
        im.src = c.img;
        im.alt = c.name;
        im.loading = 'lazy';
        im.width = 540;
        im.height = 720;
        pic.appendChild(im);
      } else {
        pic.textContent = c.emoji || '🍀';
      }

      const name = document.createElement('span');
      name.className = 'deck-name';
      name.textContent = c.name;

      const sub = document.createElement('span');
      sub.className = 'deck-sub';
      sub.textContent = c.sub;
      sub.title = c.sub;

      const entry=document.createElement('a');
      entry.href={"로버": "/characters/rover/", "냥고": "/characters/nyango/", "늑이": "/characters/neuki/", "실멍": "/characters/silmeong/", "세미": "/characters/semi/", "엄마": "/characters/mom/", "아빠": "/characters/dad/", "사촌 오빠": "/characters/cousin-brother/", "사촌 언니": "/characters/cousin/", "마녀 (미나)": "/characters/witch/", "사이다 악마": "/characters/cider/", "노미": "/characters/nomi/", "큐피트": "/characters/cupid/", "요정": "/characters/fairy/", "로버 팬": "/characters/roverfan/", "대마왕": "/characters/demonking/", "부자의 악마": "/characters/greed/", "완비": "/characters/wanbi/", "악지": "/characters/akji/", "검연": "/characters/geomyeon/", "지나가던 엘프": "/characters/elf/", "저주가 걸린 발레 인형": "/characters/ballerina/", "멜티 아이스크림": "/characters/melty/", "얼음의 요정": "/characters/ice_fairy/", "번개 요정": "/characters/lightning_fairy/", "공부에 지친 대학생": "/characters/student/", "생일 요정": "/characters/birthday/", "빨간 마스크 느낌 캐릭터": "/characters/mask/", "미정 친구 #21": "/characters/m21/", "미정 친구 #22": "/characters/m22/", "미정 친구 #23": "/characters/m23/", "미정 친구 #24": "/characters/m24/", "미정 친구 #25": "/characters/m25/", "미정 친구 #26": "/characters/m26/", "미정 친구 #27": "/characters/m27/"}[c.name];
      entry.style.cssText='display:block;color:inherit;text-decoration:none';
      entry.append(pic,name,sub);
      li.append(entry);
      deckGrid.appendChild(li);
    });

    openDeck.addEventListener('click', () => {
      if (typeof deck.showModal === 'function') deck.showModal();
      else deck.setAttribute('open', '');
    });
    deckClose.addEventListener('click', () => deck.close());
    deck.addEventListener('click', (e) => {
      if (e.target === deck) deck.close();
    });
    deck.addEventListener('close', () => openDeck.focus({ preventScroll: true }));
  }

  /* ---------------- 8. 스크롤 진행 막대, 헤더 그림자, 활성 메뉴, 맨 위로 ---------------- */
  const navEl = $('#nav');
  const toTop = $('#toTop');
  const progressBar = $('#scrollProgressBar');
  let scrollTicking = false;

  function onScrollFrame() {
    scrollTicking = false;
    const docEl = document.documentElement;
    const y = window.scrollY || docEl.scrollTop || 0;
    const max = docEl.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (progressBar) progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    if (navEl) navEl.classList.toggle('is-scrolled', y > 8);
    if (toTop) {
      const show = y > 600;
      toTop.classList.toggle('is-on', show);
      toTop.setAttribute('aria-hidden', show ? 'false' : 'true');
    }
  }

  function requestScrollFrame() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(onScrollFrame);
  }

  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', requestScrollFrame);
  onScrollFrame();

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  const navLinks = $$('.nav-links a[href^="#"]');
  const navTargets = navLinks
    .map((a) => document.getElementById(a.getAttribute('href').slice(1)))
    .filter(Boolean);

  if (navLinks.length && navTargets.length && 'IntersectionObserver' in window) {
    const inBand = new Map();
    const markActive = () => {
      const bandCenter = window.innerHeight * 0.42;
      let activeId = null;
      let closest = Infinity;
      inBand.forEach((visible, id) => {
        if (!visible) return;
        const target = document.getElementById(id);
        if (!target) return;
        const dist = Math.abs(target.getBoundingClientRect().top - bandCenter);
        if (dist < closest) {
          closest = dist;
          activeId = id;
        }
      });
      navLinks.forEach((a) => {
        const on = activeId !== null && a.getAttribute('href') === `#${activeId}`;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    };
    const navIo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => inBand.set(entry.target.id, entry.isIntersecting));
      markActive();
    }, { rootMargin: '-38% 0px -56% 0px', threshold: 0 });
    navTargets.forEach((target) => navIo.observe(target));
  }
})();
