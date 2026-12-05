/* BLACK BEARR — демо-сайт. Без библиотек. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 1. Открыто / закрыто по московскому времени ---------- */
  var statusEl = document.querySelector('[data-status]');
  var hourRows = document.querySelectorAll('[data-hours] tr[data-days]');
  var CLOSE = 20 * 60;
  function openAt(wd) { return (wd === 0 || wd === 6) ? 9 * 60 : 8 * 60; }
  function fmt(m) { return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }
  function mskNow() {
    var parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Moscow', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(new Date());
    var get = function (t) { for (var i = 0; i < parts.length; i++) if (parts[i].type === t) return parts[i].value; return ''; };
    var wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[get('weekday')];
    var h = parseInt(get('hour'), 10) % 24;
    return { wd: wd, mins: h * 60 + parseInt(get('minute'), 10) };
  }
  function updateStatus() {
    var now;
    try { now = mskNow(); } catch (e) { return; }
    if (now.wd === undefined || isNaN(now.mins)) return;
    var o = openAt(now.wd), open = false, text;
    if (now.mins >= o && now.mins < CLOSE) { open = true; text = 'Открыто до ' + fmt(CLOSE); }
    else if (now.mins < o) { text = 'Закрыто · откроемся в ' + fmt(o); }
    else { text = 'Закрыто · завтра с ' + fmt(openAt((now.wd + 1) % 7)); }
    if (statusEl) {
      statusEl.classList.toggle('is-open', open);
      statusEl.querySelector('.status__text').textContent = text;
    }
    hourRows.forEach(function (tr) {
      var days = tr.getAttribute('data-days').split(',').map(Number);
      tr.classList.toggle('is-today', days.indexOf(now.wd) !== -1);
    });
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* ---------- 2. Пауза всех бесконечных анимаций ---------- */
  var motionBtns = document.querySelectorAll('[data-motion-toggle]');
  function setPaused(p) {
    root.classList.toggle('motion-paused', p);
    motionBtns.forEach(function (b) { b.setAttribute('aria-label', p ? 'Запустить анимацию' : 'Остановить анимацию'); });
  }
  motionBtns.forEach(function (b) {
    b.addEventListener('click', function () { setPaused(!root.classList.contains('motion-paused')); });
  });

  /* ---------- 3. Полоса объявлений ---------- */
  var ann = document.querySelector('[data-announce]');
  if (ann) {
    var items = ann.querySelectorAll('li');
    var cur = 0, timer = 0, holding = false;
    var show = function (n) {
      items[cur].classList.remove('is-active');
      cur = (n + items.length) % items.length;
      items[cur].classList.add('is-active');
    };
    var tick = function () {
      if (!holding && !document.hidden && !root.classList.contains('motion-paused')) show(cur + 1);
    };
    var restart = function () {
      clearInterval(timer);
      if (!reduce.matches) timer = setInterval(tick, 4500);
    };
    ann.querySelectorAll('[data-dir]').forEach(function (b) {
      b.addEventListener('click', function () { show(cur + Number(b.getAttribute('data-dir'))); restart(); });
    });
    ann.addEventListener('mouseenter', function () { holding = true; });
    ann.addEventListener('mouseleave', function () { holding = false; });
    ann.addEventListener('focusin', function () { holding = true; });
    ann.addEventListener('focusout', function () { holding = false; });
    restart();
  }

  /* ---------- 4. Шапка и меню на телефоне ---------- */
  var header = document.querySelector('[data-header]');
  var burger = document.querySelector('[data-burger]');
  var mnav = document.querySelector('[data-mnav]');
  var onScroll = function () { if (header) header.classList.toggle('is-scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    if (!burger || !mnav) return;
    burger.setAttribute('aria-expanded', String(open));
    if (open) {
      mnav.style.setProperty('--top', Math.max(0, header.getBoundingClientRect().bottom) + 'px');
      mnav.hidden = false;
      root.classList.add('menu-open');
    } else {
      mnav.hidden = true;
      root.classList.remove('menu-open');
    }
  }
  if (burger) burger.addEventListener('click', function () { setMenu(burger.getAttribute('aria-expanded') !== 'true'); });
  if (mnav) mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && burger && burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); }
  });
  var wide = window.matchMedia('(min-width: 861px)');
  var onWide = function (e) { if (e.matches) setMenu(false); };
  if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);

  /* ---------- 5. Фильтры меню ---------- */
  var filters = document.querySelector('[data-filters]');
  var drinks = document.querySelectorAll('[data-menu] > .drink');
  if (filters) {
    filters.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-filter]');
      if (!btn) return;
      var f = btn.getAttribute('data-filter');
      filters.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      var k = 0;
      drinks.forEach(function (d) {
        var on = f === 'all' || d.getAttribute('data-cat') === f;
        d.hidden = !on;
        if (on && !reduce.matches && d.animate) {
          d.animate(
            [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(0)' }],
            { duration: 420, delay: Math.min(k++, 8) * 45, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }
          );
        }
      });
    });
  }

  /* ---------- 6. Карусели (нативная прокрутка + scroll-snap) ---------- */
  document.querySelectorAll('[data-carousel]:not([data-loop])').forEach(function (car) {
    var track = car.querySelector('[data-track]');
    if (!track) return;
    var prev = car.querySelector('[data-prev]');
    var next = car.querySelector('[data-next]');
    var bar = car.querySelector('[data-progress]');
    var live = car.querySelector('[data-live]');
    var slides = Array.prototype.slice.call(track.children);
    var raf = 0, settleTimer = 0, lastMsg = '';

    var behavior = function () { return reduce.matches ? 'auto' : 'smooth'; };
    var maxScroll = function () { return Math.max(0, track.scrollWidth - track.clientWidth); };
    var padStart = function () { return parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0; };

    function ranges() {
      var x = track.scrollLeft, w = track.clientWidth, first = -1, last = -1, full = 0;
      slides.forEach(function (s, i) {
        var l = s.offsetLeft, r = l + s.offsetWidth;
        if (r > x + 4 && l < x + w - 4) { if (first < 0) first = i; last = i; }
        if (l >= x - 2 && r <= x + w + 2) full++;
      });
      return { first: first, last: last, full: Math.max(1, full) };
    }

    function go(dir) {
      var x = track.scrollLeft, w = track.clientWidth, target = null, i;
      if (dir > 0) {
        for (i = 0; i < slides.length; i++) {
          if (slides[i].offsetLeft + slides[i].offsetWidth > x + w + 2) { target = slides[i]; break; }
        }
        if (!target) { track.scrollTo({ left: maxScroll(), behavior: behavior() }); return; }
      } else {
        var r = ranges();
        target = slides[Math.max(0, r.first - r.full)];
      }
      var left = Math.min(maxScroll(), Math.max(0, target.offsetLeft - padStart()));
      track.scrollTo({ left: left, behavior: behavior() });
    }

    function update() {
      raf = 0;
      var m = maxScroll(), x = track.scrollLeft;
      if (prev) {
        var atStart = x <= 2;
        if (atStart && document.activeElement === prev && next) next.focus();
        prev.disabled = atStart;
      }
      if (next) {
        var atEnd = x >= m - 2;
        if (atEnd && document.activeElement === next && prev) prev.focus();
        next.disabled = atEnd;
      }
      if (bar) {
        var frac = track.scrollWidth ? Math.min(1, track.clientWidth / track.scrollWidth) : 1;
        var bw = bar.parentElement.clientWidth;
        var p = m > 0 ? x / m : 0;
        bar.style.width = (frac * 100) + '%';
        bar.style.transform = 'translateX(' + (p * (bw - frac * bw)) + 'px)';
      }
    }

    function message() {
      var r = ranges();
      return r.first === r.last
        ? 'Показан слайд ' + (r.first + 1) + ' из ' + slides.length
        : 'Показаны слайды ' + (r.first + 1) + '–' + (r.last + 1) + ' из ' + slides.length;
    }
    function settle() {
      var msg = message();
      if (live && msg !== lastMsg) live.textContent = msg;
      lastMsg = msg;
    }

    track.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    if ('onscrollend' in window) {
      track.addEventListener('scrollend', settle);
    } else {
      track.addEventListener('scroll', function () { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 160); }, { passive: true });
    }
    if (prev) prev.addEventListener('click', function () { go(-1); });
    if (next) next.addEventListener('click', function () { go(1); });
    window.addEventListener('resize', function () { if (!raf) raf = requestAnimationFrame(update); });
    window.addEventListener('load', update);
    update();
    lastMsg = message();
  });

  /* ---------- 6б. Витрина: бесконечная лента, сама медленно едет ----------
     30 px/с. Наведение мышкой ленту не останавливает; палец, колесо и клавиатура
     ставят её на паузу на несколько секунд; есть своя кнопка паузы (WCAG 2.2.2).
     Бесконечность без копий карточек: карточки переставляются CSS-свойством order,
     а прокрутка в том же кадре сдвигается на ту же величину, поэтому глазу ничего не видно. */
  var loopCar = document.querySelector('[data-carousel][data-loop]');
  if (loopCar) initLoop(loopCar);

  function initLoop(car) {
    var track = car.querySelector('[data-track]');
    if (!track) return;
    var slides = Array.prototype.slice.call(track.children);
    var N = slides.length;
    if (N < 3) return;
    var prev = car.querySelector('[data-prev]');
    var next = car.querySelector('[data-next]');
    var playBtn = car.querySelector('[data-play]');
    var bar = car.querySelector('[data-progress]');
    var live = car.querySelector('[data-live]');

    var SPEED = 30; // пикселей в секунду
    var k = 0;      // какой слайд (по исходному порядку) сейчас стоит первым
    var vis = [];   // слайды в том порядке, в каком их видно

    var motionOK = function () { return !reduce.matches && !root.classList.contains('motion-paused'); };
    var padStart = function () { return parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0; };
    var maxScroll = function () { return Math.max(0, track.scrollWidth - track.clientWidth); };
    // позиция прокрутки, при которой карточка p стоит у левого края
    var snapLeft = function (p) { return Math.min(maxScroll(), Math.max(0, vis[p].offsetLeft - padStart())); };

    function applyOrder() {
      for (var p = 0; p < N; p++) {
        vis[p] = slides[(k + p) % N];
        vis[p].style.order = p;
      }
    }
    /* Сколько карточек держим за левым краем: половину невидимых (компьютер 3, телефон 4).
       Столько же остаётся справа, поэтому даже несколько быстрых кликов подряд не упираются в край. */
    function lead() {
      var step = (vis[1].offsetLeft - vis[0].offsetLeft) || 1;
      return Math.max(1, Math.floor((N - Math.ceil(track.clientWidth / step)) / 2));
    }
    function firstVisible() {
      var x = track.scrollLeft + padStart() + 1;
      for (var p = 0; p < N; p++) if (vis[p].offsetLeft + vis[p].offsetWidth > x) return p;
      return N - 1;
    }
    function nearest() {
      var x = track.scrollLeft, best = 0, bestD = Infinity;
      for (var p = 0; p < N; p++) {
        var d = Math.abs(snapLeft(p) - x);
        if (d < bestD) { bestD = d; best = p; }
      }
      return best;
    }

    /* r > 0: r карточек, ушедших за левый край, переезжают в конец; r < 0: наоборот.
       Переставляются только невидимые карточки, видимые остаются на месте. */
    var parkRaf = 0;
    function rotate(r) {
      r = ((r % N) + N) % N;
      if (!r) return 0;
      var anchor = vis[firstVisible()];
      var x = track.scrollLeft;
      var before = anchor.offsetLeft;
      track.classList.add('is-parking');
      k = (k + r) % N;
      applyOrder();
      var delta = anchor.offsetLeft - before;
      track.scrollLeft = x + delta;
      cancelAnimationFrame(parkRaf);
      parkRaf = requestAnimationFrame(function () {
        parkRaf = requestAnimationFrame(function () { parkRaf = 0; track.classList.remove('is-parking'); });
      });
      return delta;
    }

    /* --- автопрокрутка --- */
    var userPaused = false, forced = false, holdUntil = 0;
    var autoOn = false, pos = 0, lastT = 0, raf = 0;
    var pending = -1, userNav = false, lastMsg = '', paintRaf = 0, settleTimer = 0;
    var fvOK = (function () { try { document.querySelector(':focus-visible'); return true; } catch (e) { return false; } })();
    var keyboardInside = function () { return fvOK ? !!car.querySelector(':focus-visible') : car.contains(document.activeElement); };

    function stopAuto() {
      if (!autoOn) return;
      autoOn = false;
      track.classList.remove('is-auto');
    }
    function hold(ms) { holdUntil = performance.now() + ms; stopAuto(); }
    function canRun() {
      return motionOK() && !userPaused && !document.hidden &&
        performance.now() >= holdUntil && (forced || !keyboardInside());
    }
    function frame(t) {
      raf = requestAnimationFrame(frame);
      if (!canRun()) { lastT = 0; stopAuto(); return; }
      if (!autoOn) {
        autoOn = true; pending = -1;
        track.classList.add('is-auto');
        pos = track.scrollLeft;
      }
      if (lastT) {
        // ленту сдвинул кто-то другой (поиск по странице, смена ширины окна) — едем оттуда
        if (Math.abs(track.scrollLeft - pos) > 4) pos = track.scrollLeft;
        pos += SPEED * Math.min(t - lastT, 50) / 1000;
        track.scrollLeft = pos;
        var f = firstVisible(), L = lead();
        if (f > L) pos += rotate(f - L);
      }
      lastT = t;
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        cancelAnimationFrame(raf); raf = 0; lastT = 0;
        if (entries[0].isIntersecting) raf = requestAnimationFrame(frame);
      }).observe(track);
    }

    /* --- кнопка паузы: видна, только когда движение разрешено --- */
    function syncPlay() {
      if (!playBtn) return;
      playBtn.hidden = !motionOK();
      playBtn.setAttribute('data-state', userPaused ? 'paused' : 'playing');
      playBtn.setAttribute('aria-label', userPaused ? 'Запустить прокрутку витрины' : 'Остановить прокрутку витрины');
    }
    if (playBtn) playBtn.addEventListener('click', function () {
      userPaused = !userPaused;
      forced = !userPaused; // явный «пуск» едет, даже если фокус с клавиатуры внутри ленты
      if (userPaused) stopAuto();
      syncPlay();
    });
    car.addEventListener('focusout', function (e) { if (!car.contains(e.relatedTarget)) forced = false; });
    if ('MutationObserver' in window) new MutationObserver(syncPlay).observe(root, { attributes: true, attributeFilter: ['class'] });
    if (reduce.addEventListener) reduce.addEventListener('change', syncPlay); else if (reduce.addListener) reduce.addListener(syncPlay);

    /* --- стрелки: от уже заказанной цели, чтобы быстрые клики не терялись --- */
    function go(dir) {
      hold(6000);
      userNav = true;
      var t, p, x = track.scrollLeft;
      if (pending >= 0) t = pending + dir;
      else if (dir > 0) { t = N - 1; for (p = 0; p < N; p++) if (snapLeft(p) > x + 2) { t = p; break; } }
      else { t = 0; for (p = N - 1; p >= 0; p--) if (snapLeft(p) < x - 2) { t = p; break; } }
      pending = Math.max(0, Math.min(N - 1, t));
      var left = snapLeft(pending);
      if (Math.abs(left - x) < 1) { pending = -1; settle(); return; } // ехать некуда — просто перецентрируем
      track.scrollTo({ left: left, behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    if (prev) prev.addEventListener('click', function () { go(-1); });
    if (next) next.addEventListener('click', function () { go(1); });

    // листают сами — ждём, потом лента поедет дальше; заказанная стрелкой цель больше не действует
    function takeOver(ms) { hold(ms); userNav = true; pending = -1; }
    track.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') takeOver(5000); });
    track.addEventListener('touchstart', function () { takeOver(5000); }, { passive: true });
    track.addEventListener('touchend', function () { hold(5000); }, { passive: true });
    track.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) takeOver(4000); }, { passive: true });
    track.addEventListener('keydown', function () { takeOver(6000); });

    /* --- полоска прогресса: где мы на круге; хвост, ушедший за правый край, виден слева --- */
    function paint() {
      paintRaf = 0;
      if (!bar) return;
      var f = firstVisible(), a = vis[f], b = vis[f + 1];
      var step = b ? b.offsetLeft - a.offsetLeft : a.offsetWidth;
      var frac = Math.min(1, Math.max(0, (track.scrollLeft + padStart() - a.offsetLeft) / step));
      var seq = (((k + f) % N) + frac) / N;
      var bw = bar.parentElement.clientWidth;
      bar.style.width = (Math.min(1, track.clientWidth / (step * N)) * 100) + '%';
      bar.style.transform = 'translateX(' + (seq * bw) + 'px)';
      bar.style.boxShadow = (-bw) + 'px 0 0 var(--orange)';
    }

    /* --- после остановки прокрутки: перецентрировать и сказать, что видно --- */
    function message() {
      var x = track.scrollLeft, w = track.clientWidth, list = [];
      for (var p = 0; p < N; p++) {
        var l = vis[p].offsetLeft, r = l + vis[p].offsetWidth;
        if (l >= x - 2 && r <= x + w + 2) list.push(slides.indexOf(vis[p]) + 1);
      }
      if (!list.length) list.push(slides.indexOf(vis[nearest()]) + 1);
      if (list.length === 1) return 'Показан слайд ' + list[0] + ' из ' + N;
      var wraps = list[list.length - 1] < list[0];
      return 'Показаны слайды ' + (wraps ? list.join(', ') : list[0] + '–' + list[list.length - 1]) + ' из ' + N;
    }
    function settle() {
      if (autoOn) return;
      if (pending >= 0) {
        if (Math.abs(track.scrollLeft - snapLeft(pending)) > 2) return; // это конец прежней прокрутки, наша ещё едет
        pending = -1;
      }
      var f = nearest(), L = lead();
      if (f !== L) rotate(f - L);
      paint();
      if (userNav) {
        userNav = false;
        var m = message();
        if (live && m !== lastMsg) live.textContent = m;
        lastMsg = m;
      }
    }
    track.addEventListener('scroll', function () { if (!paintRaf) paintRaf = requestAnimationFrame(paint); }, { passive: true });
    if ('onscrollend' in window) {
      track.addEventListener('scrollend', settle);
    } else {
      track.addEventListener('scroll', function () { clearTimeout(settleTimer); settleTimer = setTimeout(settle, 160); }, { passive: true });
    }
    window.addEventListener('resize', function () { if (!paintRaf) paintRaf = requestAnimationFrame(paint); });

    applyOrder();
    rotate(-lead()); // последние карточки — за левым краем, первая — у края
    syncPlay();
    paint();
    lastMsg = message();
  }

  /* ---------- 7. Счётчик «5,0» ---------- */
  var score = document.querySelector('.score [data-count]');
  if (score && 'IntersectionObserver' in window && !reduce.matches) {
    var target = parseFloat(score.getAttribute('data-count'));
    score.textContent = '0,0';
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.disconnect();
        var t0 = performance.now(), dur = 1400;
        var step = function (t) {
          var p = Math.min(1, (t - t0) / dur);
          var v = target * (1 - Math.pow(1 - p, 3));
          score.textContent = v.toFixed(1).replace('.', ',');
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    io.observe(score);
  }

  /* ---------- 8. Нижняя панель на телефоне ---------- */
  var actionbar = document.querySelector('[data-actionbar]');
  var hero = document.querySelector('[data-hero]');
  if (actionbar && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      var en = entries[0];
      actionbar.classList.toggle('is-visible', !en.isIntersecting && en.boundingClientRect.top < 0);
    }, { threshold: 0 }).observe(hero);
  } else if (actionbar) {
    actionbar.classList.add('is-visible');
  }
})();
