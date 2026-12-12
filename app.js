(() => {
  const CATS = window.NOM_CATEGORIES;
  const SERVICES = window.NOM_SERVICES;
  const LISTINGS = window.NOM_LISTINGS;
  const USD = 12700; // курс для сортировки по цене

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const icon = (id, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const isMobile = () => matchMedia('(max-width: 768px)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';

  if (hasGsap) {
    if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
    if (window.Flip) gsap.registerPlugin(Flip);
    if (reduced) gsap.globalTimeline.timeScale(50);
  }

  /* ---------------- Плитки категорий ---------------- */
  const tiles = $('#tiles');
  tiles.innerHTML = CATS.map(c => `
    <a href="#" class="tile" data-cat="${c.id}">
      <span>${c.tile}</span>
      <span class="tile__art">${icon(c.icon)}</span>
    </a>`).join('');

  /* ---------------- Лента объявлений ---------------- */
  const cards = $('#cards');
  const fmt = n => n.toLocaleString('ru-RU');
  const renderCards = list => {
    cards.innerHTML = list.map(l => `
      <a href="#" class="card" data-id="${l.t}">
        <div class="card__media">
          ${icon(l.icon)}
          <span class="card__day">${l.day}</span>
          <button class="card__fav" type="button" aria-label="В избранное" aria-pressed="false">${icon('i-heart')}</button>
        </div>
        <div class="card__title">${l.t}</div>
        <div class="card__price">${fmt(l.p)} ${l.cur}</div>
        <div class="card__city">${l.city}</div>
      </a>`).join('');
  };
  renderCards(LISTINGS);
  $('#feedCount').textContent = LISTINGS.length;

  cards.addEventListener('click', e => {
    const fav = e.target.closest('.card__fav');
    if (!fav) return;
    e.preventDefault();
    const on = fav.classList.toggle('is-on');
    fav.setAttribute('aria-pressed', on);
    if (hasGsap) gsap.fromTo(fav, { scale: .7 }, { scale: 1, duration: .5, ease: 'back.out(3)' });
  });

  /* Сортировка + анимированный переключатель */
  const seg = $('.seg');
  const pill = $('.seg__pill');
  const movePill = (btn, animate = true) => {
    const props = { x: btn.offsetLeft - 5, width: btn.offsetWidth };
    hasGsap && animate ? gsap.to(pill, { ...props, duration: .45, ease: 'power3.out' }) : Object.assign(pill.style, { transform: `translateX(${props.x}px)`, width: props.width + 'px' });
  };
  movePill($('.seg__btn.is-active'), false);
  addEventListener('resize', () => movePill($('.seg__btn.is-active'), false));

  seg.addEventListener('click', e => {
    const btn = e.target.closest('.seg__btn');
    if (!btn || btn.classList.contains('is-active')) return;
    $$('.seg__btn', seg).forEach(b => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-selected', b === btn); });
    movePill(btn);
    const val = l => l.cur === '$' ? l.p * USD : l.p;
    const sorted = [...LISTINGS].sort({
      new: (a, b) => b.ts - a.ts,
      cheap: (a, b) => val(a) - val(b),
      exp: (a, b) => val(b) - val(a)
    }[btn.dataset.sort]);

    if (hasGsap && window.Flip) {
      const state = Flip.getState('.card');
      const map = new Map($$('.card').map(c => [c.dataset.id, c]));
      sorted.forEach(l => cards.appendChild(map.get(l.t)));
      Flip.from(state, { duration: .6, ease: 'power3.inOut', stagger: .015 });
    } else {
      renderCards(sorted);
    }
  });

  /* ================= МЕГА-МЕНЮ «Все категории» ================= */
  const btn = $('#catBtn');
  const mega = $('#megaMenu');
  const panel = $('.mega__panel', mega);
  const list = $('#megaList');
  const content = $('#megaContent');
  const scrim = $('#scrim');
  const searchbar = $('#searchbar');
  let isOpen = false;
  let activeId = null;
  let tl = null;
  let hoverTimer = null;

  list.innerHTML = `
    <li class="mega__close-m" style="justify-content:space-between;align-items:center;margin-bottom:8px">
      <strong style="font-size:22px">Все категории</strong>
      <button type="button" class="icon-link" data-close aria-label="Закрыть">
        <svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </li>` + CATS.map(c => `
    <li role="none">
      <button class="mega__item" role="menuitem" type="button" data-cat="${c.id}">
        <span class="mega__ic">${icon(c.icon)}</span>
        <span>${c.name}</span>
        ${c.badge ? `<span class="badge">${c.badge}</span>` : ''}
        ${icon('i-chevron', 'ic mega__chev')}
      </button>
    </li>`).join('');

  const items = $$('.mega__item', list);

  const renderContent = (id, animate = true) => {
    const c = CATS.find(x => x.id === id);
    if (!c) return;
    activeId = id;
    items.forEach(it => {
      const on = it.dataset.cat === id;
      it.classList.toggle('is-active', on);
      it.setAttribute('aria-current', on ? 'true' : 'false');
    });

    // раскладываем группы в 3 колонки (как в эталоне)
    const cols = [[], [], []];
    c.groups.forEach((g, i) => cols[i % 3].push(g));
    const srv = SERVICES[id] || SERVICES.default;

    content.innerHTML = `
      <button class="mega__back" type="button" data-back>${icon('i-back')}Все категории</button>
      <a href="#" class="mega__head" data-anim>${c.name}${icon('i-chevron')}</a>
      <div class="mega__body">
        ${cols.map(col => `<div class="mega__col">${col.map(g => `
          <div class="mega__group" data-anim>
            <h3><a href="#">${g.title}${icon('i-chevron')}</a></h3>
            <ul>${g.items.map(t => `<li><a href="#"${/^Ещё/.test(t) ? ' class="more"' : ''}>${t}</a></li>`).join('')}</ul>
          </div>`).join('')}</div>`).join('')}
        <aside class="services" data-anim>
          <h3>Сервисы</h3>
          ${srv.map(s => `<a href="#">${s}</a>`).join('')}
        </aside>
      </div>`;

    if (hasGsap && animate) {
      gsap.killTweensOf('[data-anim]');
      gsap.fromTo($$('[data-anim]', content),
        { autoAlpha: 0, y: 14 },
        { autoAlpha: 1, y: 0, duration: .38, ease: 'power3.out', stagger: .035, clearProps: 'transform' });
    }
  };

  /* Анимация иконки кнопки: точки → крестик */
  const dots = $$('.cat-btn__dots circle', btn);
  const xLines = $$('.cat-btn__x line', btn);
  const iconTl = hasGsap ? gsap.timeline({ paused: true })
    .to(dots, {
      scale: 0, duration: .22, ease: 'power2.in',
      stagger: { each: .02, from: 'center', grid: [3, 3] }
    })
    .to(xLines, { strokeDashoffset: 0, duration: .26, ease: 'power2.out', stagger: .06 }, '-=.06')
    : null;

  const buildTl = () => {
    const t = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
    t.fromTo(scrim, { autoAlpha: 0 }, { autoAlpha: 1, duration: .3, ease: 'power1.out' }, 0)
     .fromTo(panel,
        { clipPath: 'inset(0% 0% 100% 0% round 0 0 28px 28px)', y: -12 },
        { clipPath: 'inset(0% 0% 0% 0% round 0 0 28px 28px)', y: 0, duration: .5, ease: 'expo.out' }, 0)
     .fromTo(items, { autoAlpha: 0, x: -14 }, { autoAlpha: 1, x: 0, duration: .35, stagger: .022 }, .08);
    return t;
  };

  const open = () => {
    if (isOpen) return;
    isOpen = true;
    mega.hidden = false;
    scrim.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    mega.classList.remove('is-drilled');
    if (!activeId || isMobile()) renderContent(activeId || CATS[0].id, false);
    if (!isMobile()) renderContent(activeId, true);

    if (hasGsap) {
      tl && tl.kill();
      tl = buildTl();
      tl.timeScale(1).play(0);
      iconTl.timeScale(1).play();
    }
    requestAnimationFrame(() => (isMobile() ? $('[data-close]', list) : $('.mega__item.is-active', list))?.focus({ preventScroll: true }));
  };

  const close = (returnFocus = true) => {
    if (!isOpen) return;
    isOpen = false;
    btn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    clearTimeout(hoverTimer);
    const done = () => { if (!isOpen) { mega.hidden = true; scrim.hidden = true; } };
    if (hasGsap && tl) {
      // выход быстрее входа
      tl.eventCallback('onReverseComplete', done).timeScale(1.8).reverse();
      iconTl.timeScale(1.4).reverse();
    } else done();
    if (returnFocus) btn.focus({ preventScroll: true });
  };

  btn.addEventListener('click', () => (isOpen ? close() : open()));
  scrim.addEventListener('click', () => close(false));

  // «Блик» за курсором на кнопке
  btn.addEventListener('pointermove', e => {
    const r = btn.getBoundingClientRect();
    btn.style.setProperty('--mx', `${e.clientX - r.left}px`);
    btn.style.setProperty('--my', `${e.clientY - r.top}px`);
  });

  // Наведение с небольшой задержкой (hover-intent): при движении курсора по диагонали
  // к подкатегориям соседние пункты не перехватывают выбор
  list.addEventListener('pointerover', e => {
    if (isMobile() || e.pointerType === 'touch') return;
    const it = e.target.closest('.mega__item');
    if (!it || it.dataset.cat === activeId) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => renderContent(it.dataset.cat), 90);
  });
  list.addEventListener('pointerleave', () => clearTimeout(hoverTimer));

  list.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) return close();
    const it = e.target.closest('.mega__item');
    if (!it) return;
    clearTimeout(hoverTimer);
    renderContent(it.dataset.cat, !isMobile());
    if (isMobile()) {
      mega.classList.add('is-drilled');
      panel.scrollTop = 0;
      if (hasGsap) gsap.fromTo(content, { x: 40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .35, ease: 'power3.out' });
      $('[data-back]', content)?.focus({ preventScroll: true });
    }
  });

  content.addEventListener('click', e => {
    if (!e.target.closest('[data-back]')) return;
    mega.classList.remove('is-drilled');
    if (hasGsap) gsap.fromTo(list, { x: -40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .35, ease: 'power3.out' });
    $(`.mega__item[data-cat="${activeId}"]`, list)?.focus({ preventScroll: true });
  });

  // Клавиатура: Esc закрывает, ↑/↓ по категориям, → в подкатегории, ← обратно
  document.addEventListener('keydown', e => {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); return close(); }
    const idx = items.indexOf(document.activeElement);
    if (idx > -1) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const next = items[(idx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
        next.focus();
        if (!isMobile()) renderContent(next.dataset.cat);
      } else if (e.key === 'ArrowRight' && !isMobile()) {
        e.preventDefault();
        $('.mega__head', content)?.focus();
      }
    } else if (e.key === 'ArrowLeft' && content.contains(document.activeElement) && !isMobile()) {
      e.preventDefault();
      $('.mega__item.is-active', list)?.focus();
    }
  });

  // Клик по плитке открывает меню сразу на нужной категории
  tiles.addEventListener('click', e => {
    const t = e.target.closest('.tile');
    if (!t) return;
    e.preventDefault();
    activeId = t.dataset.cat;
    scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    open();
    if (isMobile()) $(`.mega__item[data-cat="${activeId}"]`, list).click();
  });

  addEventListener('resize', () => { if (isOpen && !isMobile()) mega.classList.remove('is-drilled'); });

  /* ================= Анимации страницы ================= */
  if (hasGsap) {
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .from('.topbar__row > *', { autoAlpha: 0, y: -8, duration: .4, stagger: .06, clearProps: 'transform' })
      .from('.searchbar__row > *', { autoAlpha: 0, y: 12, duration: .5, stagger: .06, clearProps: 'transform' }, '-=.25')
      .from('.tile', { autoAlpha: 0, y: 24, scale: .97, duration: .55, stagger: { each: .035, grid: 'auto', from: 'start' } }, '-=.3')
      .from('.side', { autoAlpha: 0, x: 24, duration: .6 }, '<.1')
      .from('.side__item', { autoAlpha: 0, y: 10, duration: .35, stagger: .04 }, '<.2');

    if (window.ScrollTrigger) {
      ScrollTrigger.create({
        start: 'top+=56 top', end: 'max',
        onToggle: s => searchbar.classList.toggle('is-stuck', s.isActive)
      });
      gsap.from('.feed__head > *', { autoAlpha: 0, y: 20, duration: .6, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: '.feed', start: 'top 85%' } });
      gsap.set('.card', { autoAlpha: 0, y: 30 });
      ScrollTrigger.batch('.card', {
        start: 'top 92%', once: true,
        onEnter: b => gsap.to(b, { autoAlpha: 1, y: 0, duration: .6, ease: 'power3.out', stagger: .06 })
      });
    }
  }
})();
/* тактильный отклик кнопки на нажатие */
(() => {
  const b = document.getElementById('catBtn');
  if (!window.gsap || !b) return;
  b.addEventListener('pointerdown', () => gsap.to(b, { scale: .96, duration: .12, ease: 'power2.out' }));
  ['pointerup', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => gsap.to(b, { scale: 1, duration: .35, ease: 'back.out(3)' })));
})();
