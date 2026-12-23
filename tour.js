(function () {
  let stepIndex = 0;
  let tourOpen = false;
  let placing = false;
  let advancing = false;
  let dragStarted = false;

  function khmer() { return document.body.classList.contains('lang-km'); }
  function text(en, km) { return khmer() ? km : en; }
  function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
  function visible(node) {
    if (!node) return false;
    const rect = node.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }
  function sidebarShown() {
    if (window.matchMedia('(max-width: 980px)').matches) return document.body.classList.contains('sidebar-open');
    return !document.body.classList.contains('sidebar-collapsed');
  }
  function dialogOpen() {
    const dialog = document.getElementById('home-help-dialog');
    return !!(dialog && !dialog.hidden);
  }
  function transitionBusy() {
    const overlay = document.getElementById('start-transition');
    const landing = document.getElementById('landing-screen');
    return !!(overlay && !overlay.hidden) || !!(landing && (landing.classList.contains('is-leaving') || landing.classList.contains('is-returning')));
  }
  function landingVisible() {
    const landing = document.getElementById('landing-screen');
    return !!(landing && !landing.classList.contains('hidden') && !transitionBusy());
  }
  function homeVisible() {
    return !!document.querySelector('.welcome-quote') && document.getElementById('landing-screen')?.classList.contains('hidden') && !transitionBusy();
  }

  function languageTarget() {
    if (landingVisible()) return khmer() ? '#landing-language-en' : '#landing-language-km';
    return khmer() ? '#language-en' : '#language-km';
  }
  function themeTarget() {
    return landingVisible() ? '.landing-theme-toggle' : '.workspace-bar .theme-toggle';
  }

  const steps = [
    { target: '.welcome-landing-link', title: ['Landing page', 'ទំព័រដំបូង'], body: ['Click Landing page.', 'ចុច ទំព័រដំបូង។'], done: landingVisible },
    { target: '#open-landing-faq', title: ['FAQ', 'សំណួរដែលសួរញឹកញាប់'], body: ['Click FAQ.', 'ចុច សំណួរដែលសួរញឹកញាប់។'], done: function () { return document.getElementById('open-landing-faq')?.getAttribute('aria-expanded') === 'true'; } },
    { target: languageTarget, title: ['Language', 'ភាសា'], body: ['Click the other language.', 'ចុចភាសាមួយទៀត។'], done: function () { return true; } },
    { target: themeTarget, title: ['Light and dark mode', 'របៀបភ្លឺ និងងងឹត'], body: ['Click the moon or sun to change the colours.', 'ចុចព្រះច័ន្ទ ឬព្រះអាទិត្យ ដើម្បីប្តូរពណ៌។'], done: function () { return true; } },
    { target: '.landing-start', title: ['Enter', 'ចូល'], body: ['Click Enter to go home.', 'ចុច ចូល ដើម្បីទៅទំព័រដើម។'], done: homeVisible },
    { target: '#home-guide-card', title: ['Guide', 'ការណែនាំ'], body: ['Click Guide.', 'ចុច ការណែនាំ។'], done: dialogOpen },
    { target: '.home-help-x', title: ['Close the Guide', 'បិទការណែនាំ'], body: ['Click the red X.', 'ចុច X ក្រហម។'], done: function () { return !dialogOpen(); } },
    { target: '[data-help="food"]', title: ['Food banks', 'ឃ្លាំងអាហារ'], body: ['Click Food banks.', 'ចុច ឃ្លាំងអាហារ។'], done: dialogOpen },
    { target: '.home-help-x', title: ['Close the contacts', 'បិទទំនាក់ទំនង'], body: ['Click the red X.', 'ចុច X ក្រហម។'], done: function () { return !dialogOpen(); } },
    { target: '#sidebar-arrow-hide', title: ['Hide the sidebar', 'លាក់របារចំហៀង'], body: ['Click the arrow to hide the sidebar.', 'ចុចព្រួញដើម្បីលាក់របារចំហៀង។'], skipIfDone: true, done: function () { return !sidebarShown(); } },
    { target: '#sidebar-arrow-show', title: ['Show the sidebar', 'បង្ហាញរបារចំហៀង'], body: ['Click the arrow to bring the sidebar back.', 'ចុចព្រួញដើម្បីនាំរបារចំហៀងត្រឡប់មកវិញ។'], done: sidebarShown },
    { target: '[data-section="english"]', title: ['English', 'ភាសាអង់គ្លេស'], body: ['Click English.', 'ចុច ភាសាអង់គ្លេស។'], needSidebar: true, done: function () { return !!document.getElementById('create-lesson-button'); } },
    { target: '#create-lesson-button', title: ['Create Lesson', 'បង្កើតមេរៀន'], body: ['Click Create Lesson.', 'ចុច បង្កើតមេរៀន។'], done: function () { return !!document.querySelector('.lesson-type-choice'); } },
    { target: '.lesson-type-choice', title: ['Flashcards', 'កាត'], body: ['Click Flashcards.', 'ចុច កាត។'], done: function () { return !!document.getElementById('lesson-editor'); } },
    { target: '#title-en', title: ['Lesson title', 'ចំណងជើងមេរៀន'], body: ['Click the title box and type a short title. This demo will not save the lesson.', 'ចុចប្រអប់ចំណងជើង ហើយវាយចំណងជើងខ្លី។ ការបង្ហាញនេះនឹងមិនរក្សាទុកមេរៀនទេ។'], event: 'input', done: function () { return (document.getElementById('title-en')?.value || '').trim().length > 0; } },
    { target: '#editor-back-button', title: ['Leave the lesson', 'ចាកចេញពីមេរៀន'], body: ['Click Back. Do not save this demo lesson.', 'ចុច ត្រឡប់។ កុំរក្សាទុកមេរៀនបង្ហាញនេះ។'], done: function () { return !!document.getElementById('create-lesson-button') || !!document.querySelector('.lesson-type-choice'); } },
    { target: '.create-subject-open', title: ['Create new module', 'បង្កើតមុខវិជ្ជាថ្មី'], body: ['Click Create new module.', 'ចុច បង្កើតមុខវិជ្ជាថ្មី។'], needSidebar: true, done: function () { return !!document.getElementById('subject-name-en'); } },
    { target: '#subject-name-en', title: ['Module name', 'ឈ្មោះមុខវិជ្ជា'], body: ['Click the English name box and type a name. This demo will not save the module.', 'ចុចប្រអប់ឈ្មោះអង់គ្លេស ហើយវាយឈ្មោះ។ ការបង្ហាញនេះនឹងមិនរក្សាទុកមុខវិជ្ជាទេ។'], event: 'input', done: function () { return (document.getElementById('subject-name-en')?.value || '').trim().length > 0; } },
    { target: '#emoji-current', title: ['Icon dropdown', 'បញ្ជីរូបតំណាង'], body: ['Click the icon dropdown.', 'ចុចបញ្ជីរូបតំណាង។'], done: function () { return document.getElementById('emoji-picker') && !document.getElementById('emoji-picker').hidden; } },
    { target: '#emoji-search', title: ['Search emoji', 'ស្វែងរកអ៊ីម៉ូជី'], body: ['Click the search box and type book.', 'ចុចប្រអប់ស្វែងរក ហើយវាយ book។'], event: 'input', done: function () { return (document.getElementById('emoji-search')?.value || '').trim().length > 0 && !!document.querySelector('.emoji-choice'); } },
    { target: '.emoji-choice', title: ['Choose the icon', 'ជ្រើសរូបតំណាង'], body: ['Click one emoji.', 'ចុចអ៊ីម៉ូជីមួយ។'], done: function () { return document.getElementById('emoji-picker')?.hidden; } },
    { target: '#subject-cancel-button', title: ['Cancel the module', 'បោះបង់មុខវិជ្ជា'], body: ['Click Cancel. Do not save this demo module.', 'ចុច បោះបង់។ កុំរក្សាទុកមុខវិជ្ជាបង្ហាញនេះ។'], done: homeVisible },
    { target: '[data-section="english"]', title: ['Open English again', 'បើកភាសាអង់គ្លេសម្តងទៀត'], body: ['Click English.', 'ចុច ភាសាអង់គ្លេស។'], needSidebar: true, done: function () { return !!document.getElementById('create-lesson-button'); } },
    { target: '.download-module-open', title: ['Download module', 'ទាញយកមុខវិជ្ជា'], body: ['Click Download module.', 'ចុច ទាញយកមុខវិជ្ជា។'], needSidebar: true, done: function () { return true; } },
    { target: '.upload-module-open', title: ['Upload module', 'បញ្ចូលមុខវិជ្ជា'], body: ['Click Upload module. You can cancel the file window.', 'ចុច បញ្ចូលមុខវិជ្ជាពីឯកសារ។ អ្នកអាចបោះបង់ផ្ទាំងឯកសារ។'], needSidebar: true, done: function () { return true; } },
    { target: '.sidebar-quiz .sidebar-tool', title: ['Quiz', 'សំណួរ'], body: ['Click Quiz.', 'ចុច សំណួរ។'], needSidebar: true, done: function () { return !!document.getElementById('create-quiz-button'); } },
    { target: '#create-quiz-button', title: ['Create quiz', 'បង្កើតសំណួរ'], body: ['Click Create quiz.', 'ចុច បង្កើតសំណួរ។'], done: function () { return !!document.getElementById('lesson-editor'); } },
    { target: '#editor-back-button', title: ['Leave the quiz', 'ចាកចេញពីសំណួរ'], body: ['Click Back. Do not save this demo quiz.', 'ចុច ត្រឡប់។ កុំរក្សាទុកសំណួរបង្ហាញនេះ។'], done: function () { return !!document.getElementById('create-quiz-button'); } },
    { target: '.quiz-lock-panel input', title: ['Quiz lock', 'ការចាក់សោសំណួរ'], body: ['Click the teacher PIN box. A normal quiz stays unlocked until you save a PIN and lock it.', 'ចុចប្រអប់លេខសម្ងាត់គ្រូ។ សំណួរធម្មតានៅតែមិនចាក់សោ រហូតដល់អ្នករក្សាទុកលេខសម្ងាត់ ហើយចាក់សោវា។'], done: function () { return true; } },
    { target: '.quiz-page .transfer-upload', title: ['Upload quiz questions', 'បញ្ចូលសំណួរ'], body: ['Click Upload quiz questions. You can cancel the file window.', 'ចុច បញ្ចូលសំណួរពីឯកសារ។ អ្នកអាចបោះបង់ផ្ទាំងឯកសារ។'], done: function () { return true; } },
    { target: '.sidebar-tools .sidebar-tool', title: ['Class list', 'បញ្ជីឈ្មោះសិស្ស'], body: ['Click Class list.', 'ចុច បញ្ជីឈ្មោះសិស្ស។'], needSidebar: true, done: function () { return !!document.getElementById('class-names'); } },
    { target: '#class-names', title: ['Student names', 'ឈ្មោះសិស្ស'], body: ['Click the student names box. Save the list when you are ready to use Class Wheel.', 'ចុចប្រអប់ឈ្មោះសិស្ស។ រក្សាទុកបញ្ជីពេលអ្នករួចរាល់ប្រើកង់ជ្រើសរើសសិស្ស។'], done: function () { return true; } },
    { target: '.sidebar-tools .sidebar-tool:nth-of-type(2)', title: ['Progress', 'វឌ្ឍនភាព'], body: ['Click Progress.', 'ចុច វឌ្ឍនភាព។'], needSidebar: true, done: function () { return !!document.querySelector('.classroom-page') && !document.getElementById('class-names'); } },
    { target: '#open-wheel', title: ['Class Wheel', 'កង់ជ្រើសរើសសិស្ស'], body: ['Click Class Wheel.', 'ចុច កង់ជ្រើសរើសសិស្ស។'], needSidebar: true, done: function () { return !!document.getElementById('wheel-names'); } },
    { target: '#wheel-names', title: ['Wheel names', 'ឈ្មោះលើកង់'], body: ['Click the names box. Save the names, then spin. Each name is chosen once per round.', 'ចុចប្រអប់ឈ្មោះ។ រក្សាទុកឈ្មោះ រួចបង្វិល។ ឈ្មោះនីមួយៗត្រូវបានជ្រើសម្តងក្នុងមួយជុំ។'], done: function () { return true; } },
    { target: '#open-globe', title: ['World Globe', 'ផែនដីពិភពលោក'], body: ['Click World Globe.', 'ចុច ផែនដីពិភពលោក។'], needSidebar: true, done: function () { return !!document.querySelector('.globe-board canvas'); } },
    { target: '.globe-board canvas', title: ['Move the globe', 'ផ្លាស់ទីផែនដី'], body: ['Drag the globe. Scroll or pinch to zoom, and click a place to see the country.', 'អូសផែនដី។ រំកិល ឬច្របាច់ដើម្បីពង្រីក ហើយចុចកន្លែងមួយដើម្បីមើលប្រទេស។'], event: 'drag', done: function () { return dragStarted; } },
    { target: '.sidebar-foot .transfer-download', title: ['Download all', 'ទាញយកទាំងអស់'], body: ['Click Download all before you clear browser data or move to another computer.', 'ចុច ទាញយកទាំងអស់ មុនពេលលុបទិន្នន័យកម្មវិធីរុករក ឬផ្លាស់ទៅកុំព្យូទ័រផ្សេង។'], needSidebar: true, done: function () { return true; } },
    { target: '.workspace-home', title: ['Home', 'ទំព័រដើម'], body: ['Click Home.', 'ចុច ទំព័រដើម។'], done: homeVisible },
    { target: '#home-demo-card', title: ['Demo finished', 'ការបង្ហាញបានបញ្ចប់'], body: ['The demo is finished. These instructions will stay away until you click Demo again.', 'ការបង្ហាញបានបញ្ចប់។ ការណែនាំនេះនឹងមិនបង្ហាញទៀត រហូតដល់អ្នកចុច ការបង្ហាញ ម្តងទៀត។'], finish: true }
  ];

  function stepTarget(step) {
    if (step.needSidebar && !sidebarShown()) return '#sidebar-arrow-show';
    return typeof step.target === 'function' ? step.target() : step.target;
  }
  function stepBody(step) {
    if (step.needSidebar && !sidebarShown()) return text('Click the arrow to open the sidebar.', 'ចុចព្រួញដើម្បីបើករបារចំហៀង។');
    return text(step.body[0], step.body[1]);
  }

  function tourRoot() {
    let root = document.getElementById('site-tour');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'site-tour';
    root.className = 'site-tour';
    root.hidden = true;
    root.innerHTML = '<div class="site-tour-shade"></div><div class="site-tour-ring" hidden></div><svg class="site-tour-arrow" aria-hidden="true"><defs><marker id="site-tour-head" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#f4c430"></path></marker></defs><line x1="0" y1="0" x2="0" y2="0" stroke="#f4c430" stroke-width="4" marker-end="url(#site-tour-head)"></line></svg><div class="site-tour-card" role="dialog" aria-modal="true" aria-labelledby="site-tour-title"><p class="site-tour-count"></p><h2 id="site-tour-title"></h2><p class="site-tour-body"></p><div class="site-tour-actions"><button type="button" class="site-tour-close"></button><button type="button" class="site-tour-next" hidden></button></div></div>';
    document.body.appendChild(root);
    root.querySelector('.site-tour-close').addEventListener('click', closeSiteTour);
    root.querySelector('.site-tour-next').addEventListener('click', closeSiteTour);
    return root;
  }

  function findTarget(selector) {
    if (!selector) return null;
    const nodes = selector.split(',').map(part => document.querySelector(part.trim())).filter(Boolean);
    return nodes.find(visible) || null;
  }

  function liftDialogs() {
    document.querySelectorAll('.home-help-dialog, #home-help-dialog').forEach(node => {
      node.classList.toggle('site-tour-front', tourOpen && !node.hidden);
    });
  }

  function placeTour() {
    if (!tourOpen || placing) return;
    placing = true;
    liftDialogs();
    const root = tourRoot();
    const step = steps[stepIndex];
    const target = findTarget(stepTarget(step));
    const ring = root.querySelector('.site-tour-ring');
    const card = root.querySelector('.site-tour-card');
    const line = root.querySelector('.site-tour-arrow line');
    const shade = root.querySelector('.site-tour-shade');
    if (!target) {
      ring.hidden = true;
      shade.style.background = 'rgba(15, 23, 42, .28)';
      line.setAttribute('x1', '0');
      line.setAttribute('y1', '0');
      line.setAttribute('x2', '0');
      line.setAttribute('y2', '0');
      card.style.left = '12px';
      card.style.top = Math.max(12, window.innerHeight - card.offsetHeight - 12) + 'px';
      placing = false;
      return;
    }
    target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const rect = target.getBoundingClientRect();
    const pad = 8;
    ring.hidden = false;
    shade.style.background = 'transparent';
    ring.style.left = Math.max(6, rect.left - pad) + 'px';
    ring.style.top = Math.max(6, rect.top - pad) + 'px';
    ring.style.width = Math.min(window.innerWidth - 12, rect.width + pad * 2) + 'px';
    ring.style.height = Math.min(window.innerHeight - 12, rect.height + pad * 2) + 'px';
    const cardWidth = card.offsetWidth;
    const cardHeight = card.offsetHeight;
    const gap = 16;
    const spots = [
      { left: rect.left, top: rect.bottom + gap },
      { left: rect.left, top: rect.top - cardHeight - gap },
      { left: rect.right + gap, top: rect.top },
      { left: rect.left - cardWidth - gap, top: rect.top },
      { left: 12, top: 12 },
      { left: window.innerWidth - cardWidth - 12, top: 12 },
      { left: 12, top: window.innerHeight - cardHeight - 12 },
      { left: window.innerWidth - cardWidth - 12, top: window.innerHeight - cardHeight - 12 }
    ];
    function fits(spot) {
      if (spot.left < 12 || spot.top < 12) return false;
      if (spot.left + cardWidth > window.innerWidth - 12 || spot.top + cardHeight > window.innerHeight - 12) return false;
      const overlap = !(spot.left + cardWidth < rect.left - 8 || spot.left > rect.right + 8 || spot.top + cardHeight < rect.top - 8 || spot.top > rect.bottom + 8);
      return !overlap;
    }
    const chosen = spots.find(fits) || { left: 12, top: Math.max(12, window.innerHeight - cardHeight - 12) };
    card.style.left = chosen.left + 'px';
    card.style.top = chosen.top + 'px';
    const cardRect = card.getBoundingClientRect();
    line.setAttribute('x1', String(cardRect.left + cardRect.width / 2));
    line.setAttribute('y1', String(cardRect.top < rect.top ? cardRect.bottom : cardRect.top));
    line.setAttribute('x2', String(rect.left + rect.width / 2));
    line.setAttribute('y2', String(rect.top + rect.height / 2));
    placing = false;
  }

  function paintStep() {
    const root = tourRoot();
    const step = steps[stepIndex];
    root.querySelector('.site-tour-count').textContent = text('Step ' + (stepIndex + 1) + ' of ' + steps.length, 'ជំហាន ' + (stepIndex + 1) + ' នៃ ' + steps.length);
    root.querySelector('#site-tour-title').textContent = text(step.title[0], step.title[1]);
    root.querySelector('.site-tour-body').textContent = stepBody(step);
    root.querySelector('.site-tour-close').textContent = text('Close', 'បិទ');
    const next = root.querySelector('.site-tour-next');
    next.hidden = !step.finish;
    next.textContent = text('Finish', 'បញ្ចប់');
    root.hidden = false;
    if (step.skipIfDone && step.done()) {
      advance();
      return;
    }
    requestAnimationFrame(placeTour);
  }

  async function waitUntil(check, timeout) {
    const started = Date.now();
    while (Date.now() - started < timeout) {
      if (check()) return true;
      await wait(80);
    }
    return check();
  }

  async function advance() {
    if (!tourOpen || advancing) return;
    advancing = true;
    const step = steps[stepIndex];
    if (step.needSidebar && !sidebarShown()) {
      await waitUntil(sidebarShown, 1200);
      advancing = false;
      if (tourOpen) paintStep();
      return;
    }
    const finished = await waitUntil(function () { return step.done(); }, step.done === homeVisible || step.done === landingVisible ? 8000 : 900);
    advancing = false;
    if (!tourOpen) return;
    if (!finished) {
      paintStep();
      return;
    }
    if (stepIndex >= steps.length - 1) return;
    stepIndex += 1;
    dragStarted = false;
    paintStep();
  }

  function startSiteTour() {
    if (!document.getElementById('home-demo-card')) return;
    tourOpen = true;
    stepIndex = 0;
    dragStarted = false;
    advancing = false;
    paintStep();
  }

  function closeSiteTour() {
    tourOpen = false;
    advancing = false;
    dragStarted = false;
    liftDialogs();
    const root = document.getElementById('site-tour');
    if (root) root.hidden = true;
  }

  function eventInside(event, selector) {
    const target = findTarget(selector);
    return !!(target && (target === event.target || target.contains(event.target)));
  }

  document.addEventListener('click', function (event) {
    if (!tourOpen) return;
    if (event.target.closest('.site-tour-card')) return;
    const step = steps[stepIndex];
    if (step.finish) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const selector = stepTarget(step);
    if (!eventInside(event, selector)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (step.needSidebar && !sidebarShown()) {
      setTimeout(function () { if (tourOpen) advance(); }, 0);
      return;
    }
    if ((step.event || 'click') === 'click') setTimeout(function () { advance(); }, 0);
  }, true);

  document.addEventListener('input', function (event) {
    if (!tourOpen) return;
    const step = steps[stepIndex];
    if (step.event !== 'input') return;
    if (!eventInside(event, stepTarget(step))) return;
    if (step.done()) advance();
  }, true);

  document.addEventListener('pointerdown', function (event) {
    if (!tourOpen) return;
    const step = steps[stepIndex];
    if (step.event !== 'drag') return;
    if (eventInside(event, stepTarget(step))) dragStarted = true;
  }, true);
  document.addEventListener('pointerup', function () {
    if (!tourOpen) return;
    const step = steps[stepIndex];
    if (step.event === 'drag' && dragStarted) advance();
  }, true);

  setInterval(function () { if (tourOpen) placeTour(); }, 250);
  window.addEventListener('resize', function () { if (tourOpen) placeTour(); });
  window.addEventListener('scroll', function () { if (tourOpen) placeTour(); }, true);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && tourOpen) closeSiteTour();
  });
  ['language-en', 'language-km', 'landing-language-en', 'landing-language-km'].forEach(function (id) {
    document.getElementById(id)?.addEventListener('click', function () {
      if (tourOpen) setTimeout(function () { if (tourOpen) paintStep(); }, 60);
    });
  });

  window.startSiteTour = startSiteTour;
  window.closeSiteTour = closeSiteTour;
})();
