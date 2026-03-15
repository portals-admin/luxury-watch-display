/* ============================================================
   CHRONO LUXE — Watch Application Logic
   ============================================================ */

(function () {
  'use strict';

  /* ── Config ── */
  const FACE_CX = 200;
  const FACE_CY = 200;
  const FACE_R  = 176;

  /* ── State ── */
  const state = {
    timezone:    'local',
    theme:       'midnight',
    bezel:       'gold',
    numerals:    'roman',
    sweepMode:   true,
    prevSecDeg:  null,
  };

  /* ── Element refs ── */
  const el = {
    hourHand:      document.getElementById('hourHand'),
    minuteHand:    document.getElementById('minuteHand'),
    secondHand:    document.getElementById('secondHand'),
    subdialHand:   document.getElementById('subdialHand'),
    digitalTime:   document.getElementById('digitalTime'),
    ampm:          document.getElementById('ampm'),
    dayName:       document.getElementById('dayName'),
    fullDate:      document.getElementById('fullDate'),
    dateText:      document.getElementById('dateText'),
    watchCasing:   document.getElementById('watchCasing'),
    watchFace:     document.getElementById('watchFace'),
    watchStage:    document.querySelector('.watch-stage'),
    bezelTicks:    document.getElementById('bezelTicks'),
    minuteTrack:   document.getElementById('minuteTrack'),
    hourIndices:   document.getElementById('hourIndices'),
    romanNumerals: document.getElementById('romanNumerals'),
    timezoneSelect:document.getElementById('timezoneSelect'),
    sweepToggle:   document.getElementById('sweepToggle'),
    subdialGroup:  document.getElementById('subdial'),
    footerYear:    document.getElementById('footerYear'),
  };

  /* ── Bezel colour maps ── */
  const BEZEL_COLORS = {
    gold:     { light: '#f5e6c8', mid: '#c9a84c', deep: '#8b6914', dark: '#5c3d0a' },
    silver:   { light: '#e8eaed', mid: '#9ba3af', deep: '#4b5563', dark: '#1f2937' },
    rose:     { light: '#f8ddd5', mid: '#c9785a', deep: '#8b3a20', dark: '#5c2010' },
    platinum: { light: '#f0f1f3', mid: '#b4b8be', deep: '#6b7280', dark: '#374151' },
  };

  /* ── Dial colour maps ── */
  const DIAL_COLORS = {
    midnight: { d0: '#1a1a2e', d1: '#0d0d1a', d2: '#080810', text: '#c9a84c', light: false },
    onyx:     { d0: '#111111', d1: '#080808', d2: '#040404', text: '#c9a84c', light: false },
    ivory:    { d0: '#f2ead8', d1: '#e8dcc4', d2: '#d4c8a8', text: '#5c3d0a', light: true  },
    emerald:  { d0: '#0a2e18', d1: '#051a0d', d2: '#020f07', text: '#c9a84c', light: false },
    burgundy: { d0: '#2e0a14', d1: '#1a0508', d2: '#0f0204', text: '#c9a84c', light: false },
  };

  /* ── Roman numeral map ── */
  const ROMANS = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];

  /* ============================================================
     SVG HELPERS
  ============================================================ */

  function polarToCart(cx, cy, r, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  }

  function createSVGEl(tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    return el;
  }

  /* ============================================================
     WATCH FACE RENDERING
  ============================================================ */

  function buildBezelTicks() {
    el.bezelTicks.innerHTML = '';
    for (let i = 0; i < 60; i++) {
      const angle = i * 6;
      const isHour = i % 5 === 0;
      const inner = FACE_R + 4 + (isHour ? 3 : 8);
      const outer = FACE_R + 15;
      const p1 = polarToCart(FACE_CX, FACE_CY, inner, angle);
      const p2 = polarToCart(FACE_CX, FACE_CY, outer, angle);

      const tick = createSVGEl('line', {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        stroke: isHour ? '#c9a84c' : 'rgba(201,168,76,0.4)',
        'stroke-width': isHour ? 2 : 1,
        'stroke-linecap': 'round',
      });
      el.bezelTicks.appendChild(tick);
    }
  }

  function buildMinuteTrack() {
    el.minuteTrack.innerHTML = '';
    for (let i = 0; i < 60; i++) {
      const angle = i * 6;
      const isHour = i % 5 === 0;
      if (isHour) continue; // hour indices handled separately

      const inner = FACE_R - 12;
      const outer = FACE_R - 5;
      const p1 = polarToCart(FACE_CX, FACE_CY, inner, angle);
      const p2 = polarToCart(FACE_CX, FACE_CY, outer, angle);

      const tick = createSVGEl('line', {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        stroke: 'rgba(201,168,76,0.35)',
        'stroke-width': 1,
        'stroke-linecap': 'round',
      });
      el.minuteTrack.appendChild(tick);
    }
  }

  function buildSubdialTicks() {
    const container = document.getElementById('subdialTicks');
    if (!container) return;
    container.innerHTML = '';
    for (let i = 0; i < 60; i++) {
      const angle = i * 6;
      const isMinute = i % 5 === 0;
      const inner = isMinute ? 20 : 24;
      const outer = 28;
      const p1 = polarToCart(0, 0, inner, angle);
      const p2 = polarToCart(0, 0, outer, angle);

      const tick = createSVGEl('line', {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        stroke: 'rgba(201,168,76,0.4)',
        'stroke-width': isMinute ? 1.5 : 0.8,
        'stroke-linecap': 'round',
      });
      container.appendChild(tick);
    }
  }

  function buildHourIndices(style) {
    el.hourIndices.innerHTML = '';
    el.romanNumerals.innerHTML = '';

    const color = DIAL_COLORS[state.theme].text;

    for (let i = 0; i < 12; i++) {
      const angle = i * 30;
      const r = FACE_R - 22;
      const pos = polarToCart(FACE_CX, FACE_CY, r, angle);

      if (style === 'batons') {
        // Just a thick baton line
        const inner = FACE_R - 36;
        const outer = FACE_R - 12;
        const p1 = polarToCart(FACE_CX, FACE_CY, inner, angle);
        const p2 = polarToCart(FACE_CX, FACE_CY, outer, angle);
        const baton = createSVGEl('line', {
          x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
          stroke: color,
          'stroke-width': i === 0 ? 5 : 3,
          'stroke-linecap': 'round',
        });
        // Lume fill
        const lumeBar = createSVGEl('line', {
          x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
          stroke: '#b8f5a0',
          'stroke-width': i === 0 ? 3 : 1.5,
          'stroke-linecap': 'round',
          opacity: 0.4,
        });
        el.hourIndices.appendChild(baton);
        el.hourIndices.appendChild(lumeBar);
      } else if (style === 'arabic') {
        const text = createSVGEl('text', {
          x: pos.x, y: pos.y,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          'font-family': 'Montserrat, sans-serif',
          'font-size': i === 0 ? '14' : '11',
          'font-weight': '400',
          fill: color,
          'letter-spacing': '1',
        });
        text.textContent = i === 0 ? '12' : String(i);
        el.romanNumerals.appendChild(text);
      } else {
        // Roman numerals
        const roman = ROMANS[i];
        const fontSize = (roman === 'XII' || roman === 'III' || roman === 'VI' || roman === 'IX') ? 13 : 11;
        const text = createSVGEl('text', {
          x: pos.x, y: pos.y,
          'text-anchor': 'middle',
          'dominant-baseline': 'central',
          'font-family': 'Cormorant Garamond, serif',
          'font-size': String(fontSize),
          'font-weight': '400',
          fill: color,
          'letter-spacing': '1',
        });
        text.textContent = roman;
        el.romanNumerals.appendChild(text);
      }
    }
  }

  function applyDialTheme(theme) {
    const d = DIAL_COLORS[theme];

    // Update SVG gradients via the dialGrad radialGradient
    const svg = el.watchFace;
    const dialGrad = svg.querySelector('#dialGrad');
    if (dialGrad) {
      const stops = dialGrad.querySelectorAll('stop');
      if (stops[0]) stops[0].setAttribute('stop-color', d.d0);
      if (stops[1]) stops[1].setAttribute('stop-color', d.d1);
      if (stops[2]) stops[2].setAttribute('stop-color', d.d2);
    }

    // Update text fill colours
    svg.querySelectorAll('.brand-text, .roman-text').forEach(t => {
      t.setAttribute('fill', d.text);
    });
    const brandSub = svg.querySelector('.brand-sub');
    if (brandSub) brandSub.setAttribute('fill', d.light ? 'rgba(92,61,10,0.5)' : 'rgba(201,168,76,0.5)');
    const dateText = el.dateText;
    if (dateText) dateText.setAttribute('fill', d.text);

    // Track line colours
    svg.querySelectorAll('#minuteTrack line, #hourIndices line').forEach(l => {
      if (l.getAttribute('stroke') !== '#b8f5a0') {
        l.setAttribute('stroke', d.light ? 'rgba(92,61,10,0.3)' : 'rgba(201,168,76,0.35)');
      }
    });

    // Subdial
    const subdialBorder = svg.querySelector('#subdial circle');
    if (subdialBorder) {
      subdialBorder.setAttribute('stroke', d.text);
    }

    // Dial class on stage
    el.watchStage.className = el.watchStage.className
      .replace(/\bdial--\w+\b/g, '')
      .trim();
    el.watchStage.classList.add('dial--' + theme);
  }

  function applyBezelTheme(bezel) {
    const c = BEZEL_COLORS[bezel];

    // Casing background
    el.watchCasing.className = el.watchCasing.className
      .replace(/\bbezel--\w+\b/g, '')
      .trim();
    el.watchCasing.classList.add('bezel--' + bezel);

    // Update SVG gradients
    const svg = el.watchFace;

    const bezGrad = svg.querySelector('#bezGrad');
    if (bezGrad) {
      const stops = bezGrad.querySelectorAll('stop');
      if (stops[0]) stops[0].setAttribute('stop-color', c.light);
      if (stops[1]) stops[1].setAttribute('stop-color', c.mid);
      if (stops[2]) stops[2].setAttribute('stop-color', c.deep);
      if (stops[3]) stops[3].setAttribute('stop-color', c.mid);
      if (stops[4]) stops[4].setAttribute('stop-color', c.dark);
    }

    ['hourHandGrad', 'minHandGrad'].forEach(id => {
      const grad = svg.querySelector('#' + id);
      if (grad) {
        const stops = grad.querySelectorAll('stop');
        if (stops[0]) stops[0].setAttribute('stop-color', c.deep);
        if (stops[1]) stops[1].setAttribute('stop-color', c.light);
        if (stops[2]) stops[2].setAttribute('stop-color', c.light);
        if (stops[3]) stops[3].setAttribute('stop-color', c.light);
        if (stops[4]) stops[4].setAttribute('stop-color', c.deep);
      }
    });

    const jewelGrad = svg.querySelector('#jewelGrad');
    if (jewelGrad) {
      const stops = jewelGrad.querySelectorAll('stop');
      if (stops[0]) stops[0].setAttribute('stop-color', c.light);
      if (stops[1]) stops[1].setAttribute('stop-color', c.mid);
      if (stops[2]) stops[2].setAttribute('stop-color', c.dark);
    }

    // Jewel circles
    const jewelCircles = svg.querySelectorAll('#watchFace > circle:last-of-type, #watchFace > circle');
    // Update center jewel colours
    const allCircles = svg.querySelectorAll('circle');
    allCircles.forEach(circle => {
      const fill = circle.getAttribute('fill');
      if (fill === '#c9a84c' || fill === BEZEL_COLORS.gold.mid ||
          fill === BEZEL_COLORS.silver.mid || fill === BEZEL_COLORS.rose.mid ||
          fill === BEZEL_COLORS.platinum.mid) {
        circle.setAttribute('fill', c.mid);
      }
      if (fill === '#f5e6c8' || fill === BEZEL_COLORS.gold.light ||
          fill === BEZEL_COLORS.silver.light || fill === BEZEL_COLORS.rose.light ||
          fill === BEZEL_COLORS.platinum.light) {
        circle.setAttribute('fill', c.light);
      }
    });

    // Update bezel tick marks
    svg.querySelectorAll('#bezelTicks line').forEach((line, i) => {
      const isHour = i % 5 === 0;
      line.setAttribute('stroke', isHour ? c.mid : `${c.mid}66`);
    });

    // Update subdial
    svg.querySelectorAll('#subdialTicks line').forEach(l => {
      l.setAttribute('stroke', c.mid + '66');
    });
    const subdialHand = el.subdialHand;
    if (subdialHand) subdialHand.setAttribute('stroke', c.mid);
    const subdialCenter = svg.querySelector('#subdial circle:last-child');
    if (subdialCenter) subdialCenter.setAttribute('fill', c.mid);

    // Update brand text colour (only for non-ivory dials)
    if (!DIAL_COLORS[state.theme].light) {
      svg.querySelectorAll('.brand-text').forEach(t => t.setAttribute('fill', c.mid));
    }

    // Date text
    if (!DIAL_COLORS[state.theme].light) {
      if (el.dateText) el.dateText.setAttribute('fill', c.mid);
      const dateRect = svg.querySelector('#dateWindow rect');
      if (dateRect) dateRect.setAttribute('stroke', c.mid);
    }

    // Second hand lollipop colour stays red by design
  }

  /* ============================================================
     TIME HELPERS
  ============================================================ */

  function getTimeInZone(timezone) {
    if (timezone === 'local') {
      return new Date();
    }
    // Use Intl to get the time parts in the target timezone
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(now);

    const p = {};
    parts.forEach(({ type, value }) => { p[type] = parseInt(value, 10); });

    // Build a proxy Date that has the local slot values of the TZ
    const tzDate = new Date();
    tzDate._hours   = p.hour === 24 ? 0 : p.hour;
    tzDate._minutes = p.minute;
    tzDate._seconds = p.second;
    tzDate._day     = p.day;
    tzDate._month   = p.month;
    tzDate._year    = p.year;
    return tzDate;
  }

  function getTimeComponents(timezone) {
    const now = new Date();

    if (timezone === 'local') {
      return {
        hours:   now.getHours(),
        minutes: now.getMinutes(),
        seconds: now.getSeconds(),
        ms:      now.getMilliseconds(),
        date:    now.getDate(),
        day:     now.getDay(),
        month:   now.getMonth(),
        year:    now.getFullYear(),
      };
    }

    // Use Intl API for timezone-aware parts
    const partsDate = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric', minute: 'numeric', second: 'numeric',
      hour12: false,
      year: 'numeric', month: 'numeric', day: 'numeric',
      weekday: 'long',
    }).formatToParts(now);

    const p = {};
    partsDate.forEach(({ type, value }) => { p[type] = value; });

    const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

    return {
      hours:   parseInt(p.hour,   10) % 24,
      minutes: parseInt(p.minute, 10),
      seconds: parseInt(p.second, 10),
      ms:      now.getMilliseconds(),  // ms is universal
      date:    parseInt(p.day,    10),
      day:     days.indexOf(p.weekday),
      month:   parseInt(p.month,  10) - 1,
      year:    parseInt(p.year,   10),
    };
  }

  /* ============================================================
     HAND ROTATION — smooth sweep
  ============================================================ */

  function setRotation(element, degrees) {
    element.setAttribute('transform', `rotate(${degrees}, ${FACE_CX}, ${FACE_CY})`);
  }

  function setSubdialRotation(degrees) {
    el.subdialHand.setAttribute('transform', `rotate(${degrees})`);
  }

  function shortestArc(from, to) {
    let diff = to - from;
    while (diff > 180)  diff -= 360;
    while (diff < -180) diff += 360;
    return from + diff;
  }

  /* ============================================================
     CLOCK UPDATE LOOP
  ============================================================ */

  let rafId      = null;
  let lastSecond = -1;

  function tick(timestamp) {
    const t = getTimeComponents(state.timezone);

    // ── Degrees ──
    const secDeg = state.sweepMode
      ? (t.seconds + t.ms / 1000) * 6
      : t.seconds * 6;

    const minDeg  = (t.minutes + t.seconds / 60) * 6;
    const hourDeg = ((t.hours % 12) + t.minutes / 60) * 30;

    // ── Second hand ──
    // Detect wrap-around (59 → 0) to prevent back-spin
    if (state.prevSecDeg !== null && !state.sweepMode) {
      // Tick mode: instant snap
      setRotation(el.secondHand, secDeg);
    } else {
      setRotation(el.secondHand, secDeg);
    }
    state.prevSecDeg = secDeg;

    // Sub-dial second hand
    setSubdialRotation(secDeg);

    // ── Minute & hour hands ──
    setRotation(el.minuteHand, minDeg);
    setRotation(el.hourHand, hourDeg);

    // ── Digital time ──
    const h12 = t.hours % 12 || 12;
    const ampm = t.hours < 12 ? 'AM' : 'PM';
    const pad  = n => String(n).padStart(2, '0');

    el.digitalTime.textContent = `${pad(h12)}:${pad(t.minutes)}:${pad(t.seconds)}`;
    el.ampm.textContent = ampm;

    // ── Date / day (update only when second changes) ──
    if (t.seconds !== lastSecond) {
      lastSecond = t.seconds;

      const DAYS   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
      const MONTHS = ['January','February','March','April','May','June',
                      'July','August','September','October','November','December'];

      el.dayName.textContent  = DAYS[t.day]  || '';
      el.fullDate.textContent = `${MONTHS[t.month]} ${t.date}, ${t.year}`;
      el.dateText.textContent = String(t.date).padStart(2, '0');
      el.footerYear.textContent = t.year;
    }

    rafId = requestAnimationFrame(tick);
  }

  function startClock() {
    if (rafId) cancelAnimationFrame(rafId);
    lastSecond = -1;
    state.prevSecDeg = null;
    rafId = requestAnimationFrame(tick);
  }

  /* ============================================================
     CONTROLS
  ============================================================ */

  function initControls() {

    // ── Theme buttons ──
    document.querySelectorAll('.theme-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.theme = btn.dataset.theme;
        document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyDialTheme(state.theme);
        buildHourIndices(state.numerals); // re-draw with new colour
        applyBezelTheme(state.bezel);    // re-sync bezel marks
      });
    });

    // ── Bezel buttons ──
    document.querySelectorAll('.bezel-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.bezel = btn.dataset.bezel;
        document.querySelectorAll('.bezel-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        applyBezelTheme(state.bezel);
      });
    });

    // ── Numeral buttons ──
    document.querySelectorAll('.numeral-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.numerals = btn.dataset.numerals;
        document.querySelectorAll('.numeral-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        buildHourIndices(state.numerals);
      });
    });

    // ── Timezone ──
    el.timezoneSelect.addEventListener('change', e => {
      state.timezone = e.target.value;
      lastSecond = -1; // force date refresh
    });

    // ── Sweep toggle ──
    el.sweepToggle.addEventListener('change', e => {
      state.sweepMode = e.target.checked;
    });

    // ── Watch hover tilt effect ──
    const stage = el.watchStage;
    stage.addEventListener('mousemove', e => {
      const rect = stage.getBoundingClientRect();
      const cx = rect.left + rect.width  / 2;
      const cy = rect.top  + rect.height / 2;
      const dx = (e.clientX - cx) / (rect.width  / 2);
      const dy = (e.clientY - cy) / (rect.height / 2);
      const tiltX = -dy * 8;
      const tiltY =  dx * 8;
      stage.style.transform = `perspective(800px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(-4px)`;
    });

    stage.addEventListener('mouseleave', () => {
      stage.style.transform = '';
      stage.style.transition = 'transform 0.6s cubic-bezier(0.4,0,0.2,1)';
      setTimeout(() => { stage.style.transition = ''; }, 600);
    });

    // ── Touch tilt ──
    stage.addEventListener('touchmove', e => {
      if (e.touches.length !== 1) return;
      const rect  = stage.getBoundingClientRect();
      const touch = e.touches[0];
      const cx = rect.left + rect.width  / 2;
      const cy = rect.top  + rect.height / 2;
      const dx = (touch.clientX - cx) / (rect.width  / 2);
      const dy = (touch.clientY - cy) / (rect.height / 2);
      stage.style.transform = `perspective(800px) rotateX(${-dy * 5}deg) rotateY(${dx * 5}deg)`;
    }, { passive: true });

    stage.addEventListener('touchend', () => {
      stage.style.transform = '';
    });
  }

  /* ============================================================
     INIT
  ============================================================ */

  function init() {
    // Build static SVG elements
    buildBezelTicks();
    buildMinuteTrack();
    buildSubdialTicks();
    buildHourIndices('roman');

    // Apply default themes
    applyDialTheme('midnight');
    applyBezelTheme('gold');

    // Wire up controls
    initControls();

    // Start clock
    startClock();
  }

  // Wait for fonts + DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
