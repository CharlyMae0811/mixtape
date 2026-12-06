(() => {
  const $ = (s) => document.querySelector(s);
  const gc = (p) => window.goatcounter && goatcounter.count({ path: p, event: true });
  let vid = localStorage.getItem('vid');
  if (!vid) {
    vid = 'v-' + Math.random().toString(36).slice(2, 6);
    localStorage.setItem('vid', vid);
  }
  const vn = Number(localStorage.getItem('vn') || 0) + 1;
  localStorage.setItem('vn', vn);
  addEventListener('load', () =>
    setTimeout(() => {
      gc(vid);
      gc('tz-' + (Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown'));
    }, 800),
  );
  //const DEBUG = true;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const TRACKS = [];
  SIDES.forEach((side, si) =>
    side.chapters.forEach((ch, ci) =>
      ch.tracks.forEach((t) => {
        TRACKS.push({
          ...t,
          side: side.side,
          sideIndex: si,
          chapter: ch.title,
          chapterIndex: ci,
          file: t.file || `audio/${String(t.n).padStart(2, '0')}.mp3`,
          missing: false,
        });
      }),
    ),
  );

  const starsC = $('#stars'),
    sctx = starsC.getContext('2d');
  let stars = [];
  //stars
  function sizeStars() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    starsC.width = innerWidth * dpr;
    starsC.height = innerHeight * dpr;
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((innerWidth * innerHeight) / 9000);
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      r: Math.random() * 1.1 + 0.2,
      p: Math.random() * Math.PI * 2,
      s: 0.2 + Math.random() * 0.8,
      vy: 0.006 + Math.random() * 0.02,
    }));
  }
  function drawStars(t) {
    sctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const s of stars) {
      s.y -= s.vy;
      if (s.y < -2) s.y = innerHeight + 2;
      const a = 0.35 + 0.45 * Math.sin(t * 0.0012 * s.s + s.p);
      sctx.fillStyle = `rgba(236,229,240,${a * 0.8})`;
      sctx.beginPath();
      sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sctx.fill();
    }
  }

  function loop(t) {
    drawStars(t);
    requestAnimationFrame(loop);
  }
  sizeStars();
  addEventListener('resize', sizeStars);
  requestAnimationFrame(loop);

  const tape = $('#tape'),
    player = $('#player'),
    skipBtn = $('#skip');
  let introDone = false,
    holding = false;

  //intro
  function runIntro() {
    document.body.classList.add('locked', 'intro');
    setTimeout(() => document.body.classList.add('stars'), 400);
    Flower.start({ onReveal: reveal, onHold: hold });
  }
  function hold() {
    holding = true;
    document.body.classList.add('hold');
    skipBtn.textContent = 'open the tape';
    skipBtn.classList.add('primary');
  }
  function reveal() {
    if (introDone) return;
    introDone = true;
    document.body.classList.add('stars');
    document.body.classList.remove('intro', 'hold');
    tape.hidden = false;
    gc('tape-opened');
    requestAnimationFrame(() => requestAnimationFrame(() => tape.classList.add('in')));
    setTimeout(() => {
      document.body.classList.remove('locked');
      skipBtn.remove();
      $('#dragHint')?.remove();
    }, 1200);
  }
  skipBtn.addEventListener('click', () => (holding ? Flower.proceed() : Flower.skip()));

  const owner = CONFIG.to ? `${CONFIG.to}'s mixtape` : '';
  $('#title').textContent = CONFIG.title;
  $('#labelTitle').textContent = CONFIG.title;
  $('#backTitle').textContent = CONFIG.title;
  $('#dedication').textContent = CONFIG.dedication || '';
  $('#toLine').textContent = owner;
  $('#jcTitle').textContent = CONFIG.title;
  $('#jcFor').textContent = owner;
  $('#jcFrom').textContent = CONFIG.from ? `from ${CONFIG.from}` : '';
  $('#spineOwner').textContent = owner || 'mixtape';
  $('#spineTitle').textContent = CONFIG.title;
  $('#jcDate').textContent = new Date()
    .toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })
    .toUpperCase();
  document.title = owner ? `${CONFIG.to}'s Mixtape · ${CONFIG.title}` : CONFIG.title;
  const totalSec = TRACKS.reduce((a, t) => {
    const [m, s] = t.dur.split(':').map(Number);
    return a + m * 60 + s;
  }, 0);
  document.querySelector('.label-min').textContent = `${Math.round(totalSec / 60)} min`;
  $('#spineMin').textContent = `${Math.round(totalSec / 60)} min`;

  const list = $('#list');
  SIDES.forEach((side, si) => {
    const sec = document.createElement('section');
    sec.className = 'side';
    const mins = side.chapters
      .flatMap((c) => c.tracks)
      .reduce((a, t) => {
        const [m, s] = t.dur.split(':').map(Number);
        return a + m * 60 + s;
      }, 0);
    sec.innerHTML = `<div class="side-head">Side ${side.side} · ${Math.round(mins / 60)} min</div>`;
    side.chapters.forEach((ch, ci) => {
      const isLast = si === SIDES.length - 1 && ci === side.chapters.length - 1;
      const div = document.createElement('div');
      div.className = 'chapter' + (isLast ? ' last' : '');
      div.innerHTML = `<h2>${ch.title}</h2><ol></ol>`;
      const ol = div.querySelector('ol');
      ch.tracks.forEach((t) => {
        const li = document.createElement('li');
        li.className = 'track';
        li.dataset.n = t.n;
        li.title = t.artist;
        li.innerHTML = `<span class="n">${String(t.n).padStart(2, '0')}</span>
          <span class="tw"><span class="t">${t.title}</span><span class="a">${t.artist}</span></span>
          <span class="d">${t.dur}</span>`;
        li.addEventListener('click', () => {
          if (!trackByN(t.n).missing) play(idxOf(t.n));
        });
        ol.appendChild(li);
      });
      sec.appendChild(div);
    });
    list.appendChild(sec);
  });

  const trackByN = (n) => TRACKS.find((t) => t.n === n);
  const idxOf = (n) => TRACKS.findIndex((t) => t.n === n);

  const audio = $('#audio');
  const cassette = $('#cassette');
  let cur = -1;
  const fmt = (s) =>
    isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';

  const lcd = {
    status: $('#lcdStatus'),
    side: $('#lcdSide'),
    num: $('#lcdNum'),
    title: $('#lcdTitle'),
    titleWrap: document.querySelector('.lcd-title'),
    artist: $('#lcdArtist'),
  };
  //LCD
  function lcdShow(t) {
    if (!t) {
      lcd.title.textContent = CONFIG.title;
      lcd.artist.textContent = 'press play';
      lcd.num.textContent = '--';
      lcd.titleWrap.classList.remove('scroll');
      return;
    }
    lcd.title.textContent = t.title;
    lcd.artist.textContent = t.artist;
    lcd.num.textContent = `${String(t.n).padStart(2, '0')}/${TRACKS.length}`;
    lcd.side.textContent = t.side;
    requestAnimationFrame(() => {
      const over = lcd.title.scrollWidth > lcd.titleWrap.clientWidth;
      lcd.titleWrap.classList.toggle('scroll', over);
      if (over)
        lcd.titleWrap.style.setProperty('--mq', `${Math.max(8, lcd.title.scrollWidth / 18)}s`);
    });
  }
  function setStatus(s) {
    lcd.status.textContent = s;
    lcd.status.classList.toggle('playing', s === 'PLAY');
  }

  const walk = $('#walkman'),
    door = $('#door'),
    hintEl = $('#wmHint'),
    lcdEl = $('#lcd');
  let stage = 'in',
    sideLoaded = 'A',
    flipping = false,
    pendingAfterFlip = null;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const secs = (d) => {
    const [m, s] = d.split(':').map(Number);
    return m * 60 + s;
  };
  const sideTracks = (side) => TRACKS.filter((t) => t.side === side);
  const sideLen = (side) => sideTracks(side).reduce((a, t) => a + secs(t.dur), 0);
  function setStage(st) {
    walk.classList.remove('stage-in', 'stage-out', 'stage-flip');
    walk.classList.add('stage-' + st);
    stage = st;
  }
  function hint(text, live = false) {
    hintEl.textContent = text;
    hintEl.classList.toggle('live', live);
  }
  //where we are on the tape
  function sidePos() {
    if (cur < 0) return 0;
    const t = TRACKS[cur];
    let p = 0;
    for (const x of sideTracks(t.side)) {
      if (x === t) break;
      p += secs(x.dur);
    }
    return p + (isFinite(audio.currentTime) ? audio.currentTime : 0);
  }
  //reel sizes + speed. smaller reel = faster
  function setReels(side, pos) {
    const f = Math.max(0, Math.min(1, pos / sideLen(side)));
    const L = (1 - f * 0.5).toFixed(3),
      R = (0.5 + f * 0.5).toFixed(3);
    const l = document.querySelector('.reel.left'),
      r = document.querySelector('.reel.right');
    l.querySelector('.tape-roll').style.setProperty('--roll', L);
    r.querySelector('.tape-roll').style.setProperty('--roll', R);
    l.querySelector('.hub').style.setProperty('--spin', `${(1.1 * L).toFixed(2)}s`);
    r.querySelector('.hub').style.setProperty('--spin', `${(1.1 * R).toFixed(2)}s`);
  }
  function setSide(side) {
    sideLoaded = side;
    $('#sideMark').textContent = side;
    lcd.side.textContent = side;
    $('#backSide').textContent = side === 'A' ? 'B' : 'A';
  }
  function playAt(side, pos) {
    let acc = 0;
    for (const t of sideTracks(side)) {
      const d = secs(t.dur);
      if (pos < acc + d) {
        if (t.missing) {
          pos = acc + d;
          acc += d;
          continue;
        }
        const i = TRACKS.indexOf(t);
        cur = i;
        setActive(i);
        audio.src = t.file;
        audio.currentTime = 0;
        const seek = () => {
          audio.currentTime = Math.max(0, pos - acc);
          audio.removeEventListener('loadedmetadata', seek);
        };
        audio.addEventListener('loadedmetadata', seek);
        audio.play().catch(() => {});
        return;
      }
      acc += d;
    }
    const i = TRACKS.findIndex((t) => t.side === side && !t.missing);
    if (i >= 0) play(i);
  }

  setStage('in');
  setSide('A');
  setReels('A', 0);
  setStatus('STOP');
  lcdShow(null);
  lcd.artist.textContent = 'side A · ready';
  hint('press play', true);
  setTimeout(() => {
    if (cur < 0) hint('');
  }, 5000);
  //FLIP. dont change the waits, they match the css
  async function flipTo(side, resumePos = null) {
    if (flipping || side === sideLoaded) return;
    flipping = true;
    walk.classList.remove('needs-flip');
    const wasPlaying = cur >= 0 && !audio.paused;
    const pos = sidePos();
    audio.pause();
    setStatus('EJECT');
    lcd.artist.textContent = 'ejecting…';
    lcdEl.classList.add('busy');
    hint('');
    setStage('flip');
    door.classList.add('open');
    await wait(520);
    cassette.classList.add('eject-pop');
    await wait(900);
    cassette.classList.remove('eject-pop');
    setStage('out');
    await wait(120);
    lcd.artist.textContent = 'turning it over…';
    cassette.classList.add('flip-out');
    await wait(750);
    setSide(side);
    $('#labelNow').textContent = '';
    setReels(side, resumePos != null ? resumePos : pos);
    cassette.classList.remove('flip-out');
    cassette.classList.add('flip-in');
    await wait(750);
    cassette.classList.remove('flip-in');
    await wait(200);
    cassette.classList.add('drop-in');
    setStage('flip');
    await wait(1000);
    cassette.classList.remove('drop-in');
    setStage('in');
    door.classList.remove('open');
    await wait(520);
    lcdEl.classList.remove('busy');
    flipping = false;
    const after = pendingAfterFlip;
    pendingAfterFlip = null;
    if (after) return after();
    if (wasPlaying || pos > 0) {
      lcd.artist.textContent = `side ${side}`;
      playAt(side, resumePos != null ? resumePos : pos);
    } else {
      setStatus('STOP');
      lcd.artist.textContent = `side ${side} · ready`;
      hint('press play', true);
    }
  }
  //end of side
  function needFlip(side) {
    audio.pause();
    setPlaying(false);
    setStatus('END');
    lcd.title.textContent = `END OF SIDE ${sideLoaded}`;
    lcd.artist.textContent = `flip the tape for side ${side}`;
    lcd.titleWrap.classList.remove('scroll');
    walk.classList.add('needs-flip');
    hint(`end of side ${sideLoaded} — press eject to flip`, true);
    pendingAfterFlip = () => {
      const i = TRACKS.findIndex((t) => t.side === side && !t.missing);
      if (i >= 0) play(i);
    };
  }
  function onCassetteTap() {
    if (walk.classList.contains('needs-flip')) return flipTo(sideLoaded === 'A' ? 'B' : 'A');
    if (stage === 'in' && !flipping) toggle();
  }
  function onEject() {
    if (stage !== 'in' || flipping) return;
    flipTo(sideLoaded === 'A' ? 'B' : 'A');
  }

  const vuL = $('#vuL'),
    vuR = $('#vuR');
  for (const ch of [vuL, vuR])
    for (let i = 0; i < 16; i++) ch.appendChild(document.createElement('i'));
  let vuLv = [0, 0];
  //vu meter is fake
  function vuTick(now) {
    const on = document.body.classList.contains('playing');
    for (let c = 0; c < 2; c++) {
      const target = on
        ? 0.35 +
          0.4 * Math.abs(Math.sin(now * 0.0021 + c * 1.3)) * Math.abs(Math.sin(now * 0.0007 + c)) +
          Math.random() * 0.25
        : 0;
      vuLv[c] += (target - vuLv[c]) * (target > vuLv[c] ? 0.5 : 0.12);
      const n = Math.round(vuLv[c] * 16),
        segs = (c ? vuR : vuL).children;
      for (let i = 0; i < 16; i++) {
        segs[i].classList.toggle('on', i < n);
        segs[i].classList.toggle('hot', i >= 13);
      }
    }
    requestAnimationFrame(vuTick);
  }
  requestAnimationFrame(vuTick);

  function setActive(i) {
    document.querySelectorAll('.track.active').forEach((el) => {
      el.classList.remove('active');
      el.querySelector('.eq')?.remove();
      el.querySelector('.n').textContent = String(el.dataset.n).padStart(2, '0');
    });
    const t = TRACKS[i];
    if (!t) return;
    const li = list.querySelector(`.track[data-n="${t.n}"]`);
    li.classList.add('active');
    const eq = document.createElement('span');
    eq.className = 'eq';
    eq.innerHTML = '<i></i><i></i><i></i>';
    li.querySelector('.n').replaceChildren(eq);
    $('#nowTitle').textContent = t.title;
    $('#nowArtist').textContent = t.artist;
    $('#labelNow').textContent = `${String(t.n).padStart(2, '0')} · ${t.title}`;
    $('#sideMark').textContent = t.side;
    lcdShow(t);
  }

  //playback
  function play(i) {
    if (i < 0 || i >= TRACKS.length) return;
    if (stage !== 'in' || flipping) return;
    if (TRACKS[i].missing) return next(i > cur ? 1 : -1, i);
    if (TRACKS[i].side !== sideLoaded) {
      pendingAfterFlip = () => play(i);
      walk.classList.remove('needs-flip');
      let p = 0;
      for (const x of sideTracks(TRACKS[i].side)) {
        if (x === TRACKS[i]) break;
        p += secs(x.dur);
      }
      return flipTo(TRACKS[i].side, p);
    }
    walk.classList.remove('needs-flip');
    hint('');
    if (cur < 0) gc('first-play');
    cur = i;
    setActive(i);
    audio.src = TRACKS[i].file;
    audio.play().catch(() => {});
  }
  function next(dir = 1, from = cur) {
    let i = from + dir,
      guard = 0;
    while (i >= 0 && i < TRACKS.length && TRACKS[i].missing && guard++ < TRACKS.length) i += dir;
    if (i >= 0 && i < TRACKS.length) play(i);
    else stop();
  }
  function setPlaying(on) {
    document.body.classList.toggle('playing', on);
    document.body.classList.toggle('paused', !on);
    $('#mPlay').textContent = on ? '❚❚' : '▶';
    setStatus(on ? 'PLAY' : cur < 0 ? 'STOP' : 'PAUSE');
  }
  const firstOfSide = () => TRACKS.findIndex((t) => t.side === sideLoaded && !t.missing);
  function toggle() {
    if (cur < 0) return play(firstOfSide());
    audio.paused ? audio.play().catch(() => {}) : audio.pause();
  }
  function pause() {
    if (cur >= 0 && !audio.paused) audio.pause();
  }
  function stop() {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    cur = -1;
    setPlaying(false);
    setStatus('STOP');
    document.querySelectorAll('.track.active').forEach((el) => {
      el.classList.remove('active');
      el.querySelector('.eq')?.remove();
      el.querySelector('.n').textContent = String(el.dataset.n).padStart(2, '0');
    });
    $('#labelNow').textContent = '';
    $('#fill').style.width = '0';
    $('#cur').textContent = '0:00';
    $('#tot').textContent = '0:00';
    lcdShow(null);
    if (stage === 'in') lcd.artist.textContent = `side ${sideLoaded} · ready`;
  }
  //rew = restart song, or prev if <4s in
  function rew() {
    if (cur < 0) return;
    if (audio.currentTime > 4) audio.currentTime = 0;
    else next(-1);
  }

  const press = (btn, fn) =>
    btn.addEventListener('click', () => {
      btn.classList.add('down');
      setTimeout(() => btn.classList.remove('down'), 120);
      fn();
    });
  press($('#play'), () => {
    if (cur < 0) play(firstOfSide());
    else if (audio.paused) audio.play().catch(() => {});
  });
  press($('#eject'), onEject);
  press($('#pause'), () => (audio.paused ? cur >= 0 && audio.play().catch(() => {}) : pause()));
  press($('#stop'), stop);
  press($('#prev'), rew);
  press($('#next'), () => next(1));
  cassette.addEventListener('click', onCassetteTap);
  $('#mPlay').addEventListener('click', toggle);
  $('#mNext').addEventListener('click', () => next(1));
  $('#mPrev').addEventListener('click', rew);
  $('#toTop').addEventListener('click', () =>
    $('#walkman').scrollIntoView({ behavior: 'smooth', block: 'center' }),
  );
  $('#vol').addEventListener('input', (e) => {
    audio.volume = Number(e.target.value);
  });
  audio.volume = 0.9; //TODO remember volume
  $('#bar').addEventListener('click', (e) => {
    if (!isFinite(audio.duration)) return;
    const r = e.currentTarget.getBoundingClientRect();
    audio.currentTime = ((e.clientX - r.left) / r.width) * audio.duration;
  });
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || !introDone) return;
    if (e.code === 'Space') {
      e.preventDefault();
      toggle();
    }
    if (e.key === 'ArrowRight') next(1);
    if (e.key === 'ArrowLeft') rew();
  });

  audio.addEventListener('play', () => setPlaying(true));
  audio.addEventListener('pause', () => {
    if (cur >= 0) setPlaying(false);
  });
  audio.addEventListener('ended', () => {
    let i = cur + 1;
    while (i < TRACKS.length && TRACKS[i].missing) i++;
    if (i < TRACKS.length && TRACKS[i].side !== sideLoaded) return needFlip(TRACKS[i].side);
    next(1);
  });
  audio.addEventListener('timeupdate', () => {
    $('#cur').textContent = fmt(audio.currentTime);
    $('#tot').textContent = fmt(audio.duration);
    $('#fill').style.width = audio.duration
      ? `${(audio.currentTime / audio.duration) * 100}%`
      : '0';
    if (cur >= 0 && !flipping) setReels(sideLoaded, sidePos());
  });
  audio.addEventListener('error', () => {
    const t = TRACKS[cur];
    if (!t || !audio.getAttribute('src')) return;
    t.missing = true;
    list.querySelector(`.track[data-n="${t.n}"]`)?.classList.add('missing');
    if (TRACKS.every((x) => x.missing)) {
      stop();
      lcd.artist.textContent = 'no audio files';
      return;
    }
    setTimeout(() => next(1), 600);
  });
  //mini player
  const io = new IntersectionObserver(
    ([en]) => {
      const show = !en.isIntersecting && cur >= 0;
      player.hidden = false;
      player.classList.toggle('in', show);
    },
    { threshold: 0.15 },
  );
  io.observe($('#walkman'));

  //lockscreen controls
  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', () => audio.play());
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('nexttrack', () => next(1));
    navigator.mediaSession.setActionHandler('previoustrack', rew);
    audio.addEventListener('play', () => {
      const t = TRACKS[cur];
      if (t)
        navigator.mediaSession.metadata = new MediaMetadata({
          title: t.title,
          artist: t.artist,
          album: CONFIG.title,
        });
    });
  }

  //?pose=tape or ?pose=20000 to jump around while testing
  const pose = new URLSearchParams(location.search).get('pose');
  if (pose) {
    const st = document.createElement('style');
    st.textContent =
      '*, *::before, *::after { animation-delay: -20s !important; animation-duration: .01s !important; transition: none !important; }';
    document.head.appendChild(st);
  }
  if (pose === 'tape') {
    document.getElementById('flowerC').remove();
    reveal();
  } else if (pose) {
    const ms = pose === 'hold' ? 30000 : Number(pose) || 30000;
    document.body.classList.add('stars', 'locked', 'intro');
    if (ms >= Flower.T.hold) hold();
    Flower.freeze(ms);
  } else if (CONFIG.intro && !reduceMotion) runIntro();
  else {
    document.getElementById('flowerC').remove();
    reveal();
  }
})();
