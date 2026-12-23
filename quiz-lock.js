(() => {
  const PIN_KEY = 'handa_quiz_pin';
  const LOCK_KEY = 'handa_quiz_lock';
  const originals = {};
  let decorating = false;

  function km() { return document.body.classList.contains('lang-km'); }
  function t(en, kh) { return km() ? kh : en; }
  function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }
  function writeJson(key, value) {
    try {
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }
  function pinRecord() {
    const record = readJson(PIN_KEY);
    return record && record.salt && record.hash ? record : null;
  }
  function lockRecord() {
    const record = readJson(LOCK_KEY);
    return record && record.section && record.id ? record : null;
  }
  function isLocked() { return !!lockRecord(); }
  function digitsOnly(value) { return String(value || '').replace(/\D/g, ''); }
  function validPin(pin) { return /^\d{4,8}$/.test(pin); }

  async function hashPin(pin, salt) {
    const data = new TextEncoder().encode(salt + ':' + pin);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function makeSalt() {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  async function pinMatches(pin) {
    const record = pinRecord();
    if (!record || !validPin(pin)) return false;
    return (await hashPin(pin, record.salt)) === record.hash;
  }

  function callOriginal(name, args) {
    const fn = originals[name] || window[name];
    if (typeof fn === 'function') return fn.apply(window, args);
  }

  function guard(name) {
    const fn = window[name];
    if (typeof fn !== 'function' || originals[name]) return;
    originals[name] = fn;
    window[name] = function () {
      if (isLocked()) {
        if (name === 'startLab') applyLock(false);
        return;
      }
      return fn.apply(this, arguments);
    };
  }

  function requestQuizFullscreen() {
    const root = document.documentElement;
    if (document.fullscreenElement || !root.requestFullscreen) return;
    const attempt = root.requestFullscreen();
    if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
  }

  function showWorkspace() {
    document.getElementById('landing-screen')?.classList.add('hidden');
    document.getElementById('lab-workspace')?.classList.remove('hidden');
  }

  function panelHtml() {
    const hasPin = !!pinRecord();
    const setup = hasPin
      ? '<p class="quiz-lock-status">' + t('A teacher PIN is saved on this device. The PIN is not shown here.', 'លេខសម្ងាត់គ្រូត្រូវបានរក្សាទុកលើឧបករណ៍នេះ។ លេខសម្ងាត់មិនបង្ហាញនៅទីនេះទេ។') + '</p>' +
        '<div class="quiz-lock-fields">' +
        '<label>' + t('Current PIN', 'លេខសម្ងាត់បច្ចុប្បន្ន') + '<input id="quiz-pin-current" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label>' +
        '<label>' + t('New PIN', 'លេខសម្ងាត់ថ្មី') + '<input id="quiz-pin-new" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8"></label>' +
        '<label>' + t('Confirm new PIN', 'បញ្ជាក់លេខសម្ងាត់ថ្មី') + '<input id="quiz-pin-confirm" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8"></label>' +
        '</div><div class="teach-actions"><button type="button" class="teach-btn" data-quiz-lock="change-pin">' + t('Change PIN', 'ប្តូរលេខសម្ងាត់') + '</button></div>'
      : '<div class="quiz-lock-fields">' +
        '<label>' + t('Teacher PIN', 'លេខសម្ងាត់គ្រូ') + '<input id="quiz-pin-new" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8"></label>' +
        '<label>' + t('Confirm PIN', 'បញ្ជាក់លេខសម្ងាត់') + '<input id="quiz-pin-confirm" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8"></label>' +
        '</div><div class="teach-actions"><button type="button" class="teach-btn teach-primary" data-quiz-lock="save-pin">' + t('Save PIN', 'រក្សាទុកលេខសម្ងាត់') + '</button></div>';
    return '<section class="quiz-lock-panel">' +
      '<h3>' + t('Optional full-screen lock', 'ការចាក់សោពេញអេក្រង់តាមជម្រើស') + '</h3>' +
      '<p>' + t('A normal quiz stays unlocked. Turn the lock on only when you want the quiz to stay on screen. The teacher PIN unlocks it.', 'សំណួរធម្មតានៅតែមិនចាក់សោ។ បើកការចាក់សោតែពេលអ្នកចង់ឱ្យសំណួរនៅលើអេក្រង់។ លេខសម្ងាត់គ្រូជាអ្នកដោះសោ។') + '</p>' +
      setup +
      '<p id="quiz-lock-message" class="quiz-lock-status" role="status"></p>' +
      '</section>';
  }

  function unlockBarHtml() {
    return '<div class="quiz-lock-bar">' +
      '<strong>' + t('Quiz locked', 'សំណួរត្រូវបានចាក់សោ') + '</strong>' +
      '<p>' + t('Ask the teacher to unlock this quiz.', 'សូមសុំឱ្យគ្រូដោះសោសំណួរនេះ។') + '</p>' +
      '<div class="quiz-lock-fields">' +
      '<label>' + t('Teacher PIN', 'លេខសម្ងាត់គ្រូ') + '<input id="quiz-unlock-pin" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></label>' +
      '</div>' +
      '<div class="teach-actions"><button type="button" class="teach-btn teach-primary" data-quiz-lock="unlock">' + t('Unlock', 'ដោះសោ') + '</button></div>' +
      '<p id="quiz-unlock-message" class="quiz-lock-status" role="status"></p>' +
      '</div>';
  }

  function setMessage(id, text, error) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('quiz-lock-error', !!error);
  }

  function clearPinInputs() {
    ['quiz-pin-current', 'quiz-pin-new', 'quiz-pin-confirm', 'quiz-unlock-pin'].forEach(id => {
      const input = document.getElementById(id);
      if (input) input.value = '';
    });
  }

  async function savePin(changing) {
    const next = digitsOnly(document.getElementById('quiz-pin-new')?.value);
    const confirm = digitsOnly(document.getElementById('quiz-pin-confirm')?.value);
    if (changing) {
      const current = digitsOnly(document.getElementById('quiz-pin-current')?.value);
      if (!(await pinMatches(current))) {
        clearPinInputs();
        setMessage('quiz-lock-message', t('That PIN does not match.', 'លេខសម្ងាត់នោះមិនត្រូវគ្នា។'), true);
        return;
      }
    }
    if (!validPin(next) || next !== confirm) {
      clearPinInputs();
      setMessage('quiz-lock-message', t('Use the same 4 to 8 digit PIN in both boxes.', 'ប្រើលេខសម្ងាត់ ៤ ដល់ ៨ ខ្ទង់ដូចគ្នាក្នុងប្រអប់ទាំងពីរ។'), true);
      return;
    }
    const salt = makeSalt();
    writeJson(PIN_KEY, { salt, hash: await hashPin(next, salt) });
    clearPinInputs();
    document.querySelector('.quiz-lock-panel')?.remove();
    decorate();
    setMessage('quiz-lock-message', t('PIN saved on this device.', 'លេខសម្ងាត់ត្រូវបានរក្សាទុកលើឧបករណ៍នេះ។'), false);
  }

  function startLock(section, id, mode) {
    if (isLocked()) return;
    if (!pinRecord()) {
      const needPin = t('Set a teacher PIN on the Quiz page before locking a quiz.', 'កំណត់លេខសម្ងាត់គ្រូនៅទំព័រសំណួរមុនចាក់សោសំណួរ។');
      if (document.getElementById('quiz-lock-message')) {
        setMessage('quiz-lock-message', needPin, true);
        document.getElementById('quiz-pin-new')?.focus();
      } else {
        const page = document.querySelector('#active-stage .revision-page');
        if (page && !page.querySelector('.quiz-lock-need-pin')) {
          page.insertAdjacentHTML('afterbegin', '<p class="quiz-lock-need-pin quiz-lock-error" role="alert">' + needPin + '</p>');
        }
      }
      return;
    }
    writeJson(LOCK_KEY, { section, id, mode: mode || currentQuizMode() });
    history.pushState({ quizLock: true }, '');
    applyLock(true);
  }

  function currentQuizMode() {
    const active = document.querySelector('.revision-nav-button.is-active');
    const match = active && (active.getAttribute('onclick') || '').match(/setMode\('([^']+)'\)/);
    return match ? match[1] : '';
  }

  async function unlockQuiz() {
    const pin = digitsOnly(document.getElementById('quiz-unlock-pin')?.value);
    if (!(await pinMatches(pin))) {
      clearPinInputs();
      setMessage('quiz-unlock-message', t('That PIN does not unlock the quiz.', 'លេខសម្ងាត់នោះមិនដោះសោសំណួរបានទេ។'), true);
      return;
    }
    clearPinInputs();
    writeJson(LOCK_KEY, null);
    document.body.classList.remove('quiz-locked');
    if (document.fullscreenElement && document.exitFullscreen) {
      const exit = document.exitFullscreen();
      if (exit && typeof exit.catch === 'function') exit.catch(() => {});
    }
    callOriginal('backFromQuiz', []);
  }

  function applyLockChrome() {
    const stage = document.getElementById('active-stage');
    const page = stage && stage.querySelector('.revision-page');
    if (!page) return;
    page.querySelectorAll('.revision-toolbar button').forEach(button => {
      const action = button.getAttribute('onclick') || '';
      if (action.includes('backFromQuiz') || action.includes('editPractice')) button.remove();
    });
    page.querySelectorAll('[data-quiz-lock="lock-open"]').forEach(button => button.remove());
    if (!page.querySelector('.quiz-lock-bar')) page.insertAdjacentHTML('afterbegin', unlockBarHtml());
  }

  function applyLock(fromGesture) {
    const lock = lockRecord();
    if (!lock) return;
    document.body.classList.add('quiz-locked');
    showWorkspace();
    const lesson = window.hubLessonTools && window.hubLessonTools.getLesson
      ? window.hubLessonTools.getLesson(lock.id, lock.section)
      : null;
    if (!lesson) {
      if (fromGesture) {
        writeJson(LOCK_KEY, null);
        document.body.classList.remove('quiz-locked');
      }
      return;
    }
    callOriginal('openQuizLesson', [lock.section, lock.id, lock.mode || undefined]);
    applyLockChrome();
    if (fromGesture) requestQuizFullscreen();
  }

  function decorateQuizPage(page) {
    if (!page.querySelector('.quiz-lock-panel')) {
      const heading = page.querySelector('h2');
      if (heading) heading.insertAdjacentHTML('afterend', panelHtml());
      else page.insertAdjacentHTML('afterbegin', panelHtml());
    }
    page.querySelectorAll('.quiz-lesson').forEach(card => {
      if (card.querySelector('[data-quiz-lock="lock-card"]')) return;
      const opener = card.querySelector('[onclick^="openQuizLesson"]');
      if (!opener) return;
      const match = (opener.getAttribute('onclick') || '').match(/openQuizLesson\('([^']+)','([^']+)','([^']+)'\)/);
      if (!match) return;
      const actions = card.querySelector('.teach-actions');
      if (!actions) return;
      actions.insertAdjacentHTML('beforeend', '<button type="button" class="teach-btn" data-quiz-lock="lock-card" data-section="' + match[1] + '" data-id="' + match[2] + '" data-mode="' + match[3] + '">' + t('Lock quiz', 'ចាក់សោសំណួរ') + '</button>');
    });
  }

  function decorateQuizLesson(page) {
    if (isLocked()) {
      applyLockChrome();
      return;
    }
    const toolbar = page.querySelector('.revision-toolbar');
    if (!toolbar || toolbar.querySelector('[data-quiz-lock="lock-open"]')) return;
    const edit = toolbar.querySelector('[onclick*="editPractice"]');
    const action = edit && edit.getAttribute('onclick') || '';
    const idMatch = action.match(/editPractice\((?:lessonIdForEdit\(\)|'([^']*)')\s*,\s*(?:stateSection\(\)|'([^']*)')\)/);
    const id = (window.lessonIdForEdit && window.lessonIdForEdit()) || (idMatch && idMatch[1]) || '';
    const section = (window.stateSection && window.stateSection()) || (idMatch && idMatch[2]) || '';
    if (!id || !section) return;
    toolbar.insertAdjacentHTML('beforeend', '<button type="button" class="teach-btn" data-quiz-lock="lock-open" data-section="' + section + '" data-id="' + id + '">' + t('Lock this quiz', 'ចាក់សោសំណួរនេះ') + '</button>');
  }

  function decorate() {
    if (decorating) return;
    decorating = true;
    try {
      if (isLocked()) {
        document.body.classList.add('quiz-locked');
        const stage = document.getElementById('active-stage');
        const lesson = stage && stage.querySelector('.revision-page');
        const onLockedQuiz = lesson && lesson.querySelector('.quiz-lock-bar, [onclick*="quizChoice"], .revision-nav, .teach-note');
        if (!onLockedQuiz) applyLock(false);
        else applyLockChrome();
        return;
      }
      document.body.classList.remove('quiz-locked');
      const quizPage = document.querySelector('#active-stage .quiz-page');
      if (quizPage) decorateQuizPage(quizPage);
      const lessonPage = document.querySelector('#active-stage .revision-page');
      if (lessonPage && lessonPage.querySelector('[onclick*="backFromQuiz"]')) decorateQuizLesson(lessonPage);
    } finally {
      decorating = false;
    }
  }

  async function restoreLock() {
    if (!isLocked()) return;
    for (let i = 0; i < 40; i++) {
      if (window.hubLessonTools && window.hubLessonTools.getLesson) break;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    for (let i = 0; i < 40; i++) {
      const lock = lockRecord();
      if (!lock) return;
      const lesson = window.hubLessonTools && window.hubLessonTools.getLesson(lock.id, lock.section);
      if (lesson) {
        applyLock(false);
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (lockRecord()) {
      writeJson(LOCK_KEY, null);
      document.body.classList.remove('quiz-locked');
    }
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-quiz-lock]');
    if (!button) {
      if (isLocked() && !document.fullscreenElement) requestQuizFullscreen();
      return;
    }
    const action = button.getAttribute('data-quiz-lock');
    if (action === 'save-pin') savePin(false);
    if (action === 'change-pin') savePin(true);
    if (action === 'lock-card') startLock(button.dataset.section, button.dataset.id, button.dataset.mode);
    if (action === 'lock-open') startLock(button.dataset.section, button.dataset.id, '');
    if (action === 'unlock') unlockQuiz();
  });

  document.addEventListener('keydown', event => {
    if (!isLocked()) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      requestQuizFullscreen();
    }
  }, true);

  document.addEventListener('fullscreenchange', () => {
    if (isLocked() && !document.fullscreenElement) requestQuizFullscreen();
  });

  window.addEventListener('popstate', () => {
    if (!isLocked()) return;
    history.pushState({ quizLock: true }, '');
    applyLock(false);
  });

  [
    'openHubPage', 'chooseMenuModule', 'returnToHubHome', 'returnToLanding', 'toggleSidebar',
    'backFromQuiz', 'editPractice', 'addQuizPractice', 'openLesson', 'goHome', 'openModule',
    'selectSection', 'exportLessons', 'importLessons', 'chooseLessonFile', 'deleteTopic',
    'openHomeGuide', 'toggleModuleMenu', 'openLetterPage', 'openSubjectCreator', 'editLesson',
    'openFlashcards', 'backTopics', 'openTrophyModal', 'startLab', 'closeSidebar'
  ].forEach(guard);

  const stage = document.getElementById('active-stage');
  if (stage) new MutationObserver(() => decorate()).observe(stage, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => { decorate(); restoreLock(); });
  decorate();
  restoreLock();
})();
