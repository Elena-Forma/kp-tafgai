(() => {
  'use strict';
  const body = document.body;
  const hdr = document.querySelector('.hdr');
  const burger = document.querySelector('.burger');
  const hero = document.getElementById('hero');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = () => innerWidth <= 760;
  function syncHdr() {
    const onHero = !body.classList.contains('menu-open') && hero.getBoundingClientRect().bottom > 72;
    hdr.classList.toggle('on-hero', onHero);
    hdr.classList.toggle('glass', onHero && scrollY > 10);
    hdr.classList.toggle('scrolled', !onHero && scrollY > 10);
  }
  function closeMenu() {
    body.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    syncHdr();
  }
  burger.addEventListener('click', () => {
    const open = body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', String(open));
    syncHdr();
  });
  document.querySelectorAll('.mnav a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && body.classList.contains('menu-open')) {
      closeMenu();
      burger.focus();
    }
  });
  document.querySelector('.mnav').addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !body.classList.contains('menu-open')) return;
    const links = [...document.querySelectorAll('.mnav a')];
    if (!e.shiftKey && document.activeElement === links.at(-1)) {
      e.preventDefault(); burger.focus();
    }
  });
  burger.addEventListener('keydown', e => {
    if (e.key === 'Tab' && e.shiftKey && body.classList.contains('menu-open')) {
      e.preventDefault(); document.querySelector('.mnav a:last-child').focus();
    }
  });

  // Плавные появления, как в первой версии. Без JS контент остаётся видимым.
  if (!reduce && 'IntersectionObserver' in window) {
    body.classList.add('motion-ready');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in'); observer.unobserve(entry.target);
        }
      });
    }, { threshold: .1, rootMargin: '0px 0px -20px 0px' });
    document.querySelectorAll('.rv').forEach(el => observer.observe(el));
    requestAnimationFrame(() => hero.querySelectorAll('.rv').forEach((el, i) => {
      setTimeout(() => el.classList.add('in'), 80 + i * 100);
    }));
  }

  // Рифлёное стекло и лаймовая волна под центрированной композицией.
  const hover = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const waveFill = document.getElementById('waveFill');
  const waveRim = document.getElementById('waveRim');
  const waveGlow = document.getElementById('waveGlow');
  let heroVisible = true;
  const mouse = { x: .72, y: .28, on: false }, light = { x: .72, y: .28 };
  const t0 = performance.now();
  function edge(t, m) {
    const a = Math.sin(t * .35) * 18, b = Math.cos(t * .27) * 22;
    if (m) return `M0 ${1050+a*.5} C 240 ${930+b*.4} 380 ${900-a*.4} 500 ${900+b*.3} C 650 ${900+a*.4} 820 ${950-b*.3} 1000 ${1050+a*.5}`;
    return `M0 ${1060+a*.5} C 200 ${940+b*.4} 350 ${885-a*.5} 500 ${885+b*.3} C 650 ${885+a*.4} 800 ${940-b*.4} 1000 ${1060+a*.5}`;
  }
  function frame(now) {
    if (heroVisible && !document.hidden) {
      const t = reduce ? 0 : (now-t0)/1000;
      const tx = hover && mouse.on && !reduce ? mouse.x : .7+.12*Math.sin(t*.3);
      const ty = hover && mouse.on && !reduce ? mouse.y : (mobile() ? .22 : .3)+.1*Math.sin(t*.42+1);
      light.x += (tx-light.x)*.06; light.y += (ty-light.y)*.06;
      hero.style.setProperty('--lx', `${(light.x*100).toFixed(2)}%`);
      hero.style.setProperty('--ly', `${(light.y*100).toFixed(2)}%`);
      const d = edge(t, mobile());
      waveRim.setAttribute('d', d); waveGlow.setAttribute('d', d);
      waveFill.setAttribute('d', `${d} L1000 1000 L0 1000 Z`);
    }
    if (!reduce) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  hero.addEventListener('pointermove', ev => {
    const r = hero.getBoundingClientRect();
    mouse.x = (ev.clientX-r.left)/r.width; mouse.y = (ev.clientY-r.top)/r.height; mouse.on = true;
  });
  hero.addEventListener('pointerleave', () => { mouse.on = false; });
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => { heroVisible = entries[0].isIntersecting; }).observe(hero);

  // Закреплённая лента задач сохраняет механику первой версии.
  const hs = document.getElementById('hs'), pin = hs.querySelector('.pin');
  const rail = document.getElementById('rail'), track = document.getElementById('railTrack');
  const clamp = v => Math.max(0, Math.min(1, v));
  let maxX = 0, railX = 0, railTarget = 0, railRun = false;
  function layoutRail() {
    if (mobile() || reduce) {
      maxX = 0; railX = 0; railTarget = 0; hs.style.height = ''; track.style.transform = ''; return;
    }
    maxX = Math.max(0, track.scrollWidth-rail.clientWidth);
    hs.style.height = `${pin.offsetHeight+maxX/.7}px`;
  }
  function railLoop() {
    railX += (railTarget-railX)*.1;
    if (Math.abs(railTarget-railX) < .3) railX = railTarget;
    track.style.transform = `translate3d(${railX.toFixed(1)}px,0,0)`;
    if (railX !== railTarget) requestAnimationFrame(railLoop); else railRun = false;
  }
  function scrollFx() {
    if (!reduce && !mobile()) {
      const r = hs.getBoundingClientRect(), span = r.height-pin.offsetHeight;
      railTarget = -maxX * (span > 0 ? clamp((72-r.top)/span) : 0);
      if (!railRun) { railRun = true; requestAnimationFrame(railLoop); }
    }

  }
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; syncHdr(); scrollFx(); });
  }, { passive: true });
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (innerWidth > 1080) closeMenu();
      layoutRail(); syncHdr(); scrollFx();
      if (reduce) frame(performance.now());
    }, 120);
  });
  layoutRail(); syncHdr(); scrollFx();
  document.fonts.ready.then(() => { layoutRail(); scrollFx(); });
})();
