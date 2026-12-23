(() => {
  const ROLE_KEY = 'handa_hub_role_v1';
  const ROSTER_KEY = 'handa_class_roster_v1';
  const STUDENT_KEY = 'handa_active_student_v1';
  const PROGRESS_KEY = 'handa_progress_book_v1';
  const ASSIGN_KEY = 'handa_assignments_v1';

  const tools = () => window.hubLessonTools || {};
  const T = (en, kh) => tools().T ? tools().T(en, kh) : en;
  const E = (value) => tools().E ? tools().E(value) : String(value ?? '');

  function readJson(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || 'null');
      return value == null ? fallback : value;
    } catch (error) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  let role = 'shared';
  let roster = Array.isArray(readJson(ROSTER_KEY, []))
    ? readJson(ROSTER_KEY, []).filter(item => item && typeof item.id === 'string' && typeof item.name === 'string' && item.name.trim())
    : [];
  let activeStudent = typeof readJson(STUDENT_KEY, '') === 'string' ? readJson(STUDENT_KEY, '') : '';
  let progress = readJson(PROGRESS_KEY, {});
  if (!progress || typeof progress !== 'object' || Array.isArray(progress)) progress = {};
  let assignments = Array.isArray(readJson(ASSIGN_KEY, [])) ? readJson(ASSIGN_KEY, []) : [];

  function saveAll() {
    writeJson(ROLE_KEY, role);
    writeJson(ROSTER_KEY, roster);
    writeJson(STUDENT_KEY, activeStudent);
    writeJson(PROGRESS_KEY, progress);
    writeJson(ASSIGN_KEY, assignments);
  }

  function applyRole() {
    document.body.classList.remove('role-student', 'role-teacher');
  }

  function setRole() {
    role = 'shared';
    saveAll();
    applyRole();
  }

  function rosterNames() {
    return roster.map(item => item.name);
  }

  function syncWheel() {
    if (typeof window.loadWheelNames === 'function') window.loadWheelNames(rosterNames());
  }

  function syncHubRosterFromNames(names) {
    const clean = (Array.isArray(names) ? names : []).map(name => String(name).trim()).filter(Boolean);
    const previous = new Map(roster.map(item => [item.name, item]));
    roster = clean.map(name => previous.get(name) || {id: 'student_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7), name});
    if (!roster.some(item => item.id === activeStudent)) activeStudent = roster[0] ? roster[0].id : '';
    saveAll();
    applyRole();
  }

  function setActiveStudent(id) {
    activeStudent = roster.some(item => item.id === id) ? id : '';
    saveAll();
    applyRole();
    if (window.hubLessonTools) window.hubLessonTools.renderActiveStage();
  }

  function recordHubProgress(entry) {
    if (!entry || !entry.topicId) return;
    const studentId = activeStudent || 'class';
    const key = [entry.section || '', entry.level || 1, entry.topicId].join('|');
    if (!progress[studentId]) progress[studentId] = {};
    progress[studentId][key] = {
      title: entry.title || entry.topicId,
      section: entry.section || '',
      level: entry.level || 1,
      score: Number(entry.score) || 0,
      total: Number(entry.total) || 0,
      completedAt: new Date().toISOString()
    };
    saveAll();
  }

  function assignHubTopic(topicId) {
    if (!topicId || !window.hubLessonTools) return;
    const lesson = window.hubLessonTools.getLesson(topicId);
    if (!lesson || !window.hubLessonTools.lessonReady(lesson)) return;
    const section = document.querySelector('.module-menu-item[aria-current="true"]')?.dataset.section || '';
    if (!section) return;
    const levelButton = document.querySelector('.level-button.is-active');
    const level = levelButton ? Number(levelButton.id.replace('hdr-lvl-', '')) || 1 : 1;
    const key = section + '|' + level + '|' + topicId;
    if (!assignments.some(item => item.key === key)) {
      assignments.push({
        key,
        section,
        level,
        topicId,
        title: T(lesson.en, lesson.kh)
      });
      saveAll();
    }
    window.hubLessonTools.showToast(T('Topic assigned for today.', 'បានដាក់ប្រធានបទសម្រាប់ថ្ងៃនេះ។'));
    window.hubLessonTools.renderActiveStage();
  }

  function removeAssignment(key) {
    assignments = assignments.filter(item => item.key !== key);
    saveAll();
    if (window.hubLessonTools) window.hubLessonTools.renderActiveStage();
  }

  function openHubAssignment(key) {
    const item = assignments.find(entry => entry.key === key);
    if (!item || !window.hubLessonTools) return;
    window.hubLessonTools.selectSection(item.section);
    if (item.level) window.hubLessonTools.selectLevel(item.level, true);
    window.hubLessonTools.openLesson(item.topicId);
  }

  function hubAssignmentList() { return ''; }

  function hubAssignmentBanner() { return ''; }

  function studentName(id) {
    if (id === 'class') return T('Whole class', 'ថ្នាក់ទាំងមូល');
    return roster.find(item => item.id === id)?.name || T('Former student', 'សិស្សចាស់');
  }

  function renderHubClass(stage) {
    stage.innerHTML = '<section class="teach-shell classroom-page"><h2>' + E(T('Class list', 'បញ្ជីឈ្មោះសិស្ស')) + '</h2><p class="teach-muted">' +
      E(T('Names stay on this device and are used by the Class Wheel and the progress book.', 'ឈ្មោះនៅលើឧបករណ៍នេះ ហើយប្រើសម្រាប់កង់ជ្រើសរើសសិស្ស និងសៀវភៅវឌ្ឍនភាព។')) +
      '</p><label class="class-name-label" for="class-names">' + E(T('Student names', 'ឈ្មោះសិស្ស')) + '</label><textarea id="class-names" class="class-names" rows="8" placeholder="' + E(T('Add one name per line.', 'សរសេរឈ្មោះមួយក្នុងមួយបន្ទាត់។')) + '">' + E(rosterNames().join('\n')) + '</textarea><div class="teach-actions"><button type="button" class="teach-btn teach-primary" id="save-class-names">' + E(T('Save class list', 'រក្សាទុកបញ្ជីឈ្មោះសិស្ស')) + '</button></div>' +
      '<div class="student-picker"><p>' + E(T('Who is working now?', 'ឥឡូវនេះអ្នកណាកំពុងធ្វើការ?')) + '</p><div class="teach-actions">' +
      '<button type="button" class="teach-btn' + (!activeStudent ? ' teach-primary' : '') + '" data-student="">' + E(T('Whole class', 'ថ្នាក់ទាំងមូល')) + '</button>' +
      roster.map(item => '<button type="button" class="teach-btn' + (item.id === activeStudent ? ' teach-primary' : '') + '" data-student="' + E(item.id) + '">' + E(item.name) + '</button>').join('') +
      '</div></div></section>';
    const save = document.getElementById('save-class-names');
    if (save) save.onclick = () => {
      const names = document.getElementById('class-names').value.split(/[\n,]+/).map(name => name.trim()).filter(Boolean);
      syncHubRosterFromNames(names);
      syncWheel();
      window.hubLessonTools.showToast(T('Class list saved.', 'បានរក្សាទុកបញ្ជីឈ្មោះសិស្ស។'));
      renderHubClass(stage);
    };
    stage.querySelectorAll('[data-student]').forEach(button => {
      button.onclick = () => setActiveStudent(button.dataset.student);
    });
  }

  function renderHubProgress(stage) {
    const rows = [];
    const studentIds = [...roster.map(item => item.id), 'class', ...Object.keys(progress).filter(id => id !== 'class' && !roster.some(item => item.id === id))];
    studentIds.forEach(id => {
      const entries = progress[id] || {};
      Object.values(entries).forEach(entry => {
        rows.push({name: studentName(id), title: entry.title, score: entry.score, total: entry.total, when: entry.completedAt});
      });
    });
    stage.innerHTML = '<section class="teach-shell classroom-page"><h2>' + E(T('Progress', 'វឌ្ឍនភាព')) + '</h2><p class="teach-muted">' +
      E(T('Quiz results are saved on this device for the student selected in the class list.', 'លទ្ធផលសំណួរត្រូវបានរក្សាទុកលើឧបករណ៍នេះសម្រាប់សិស្សដែលបានជ្រើសក្នុងបញ្ជីឈ្មោះ។')) +
      '</p>' + (rows.length
        ? '<div class="progress-table-wrap"><table class="progress-table"><thead><tr><th>' + E(T('Student', 'សិស្ស')) + '</th><th>' + E(T('Topic', 'ប្រធានបទ')) + '</th><th>' + E(T('Quiz', 'សំណួរ')) + '</th></tr></thead><tbody>' +
          rows.map(row => '<tr><td>' + E(row.name) + '</td><td>' + E(row.title) + '</td><td>' + E(row.score + ' / ' + row.total) + '</td></tr>').join('') +
          '</tbody></table></div>'
        : '<p class="teach-note">' + E(T('No quiz results yet. Choose a student, open a topic, and finish the quiz.', 'មិនទាន់មានលទ្ធផលសំណួរទេ។ ជ្រើសរើសសិស្ស បើកប្រធានបទ ហើយធ្វើសំណួរឱ្យចប់។')) + '</p>') +
      '</section>';
  }

  function hubClassroomBackup() {
    return {role, roster, activeStudent, progress, assignments};
  }

  function restoreHubClassroom(data) {
    if (!data || typeof data !== 'object') return;
    role = 'shared';
    if (Array.isArray(data.roster)) roster = data.roster.filter(item => item && typeof item.id === 'string' && typeof item.name === 'string');
    if (typeof data.activeStudent === 'string') activeStudent = data.activeStudent;
    if (data.progress && typeof data.progress === 'object' && !Array.isArray(data.progress)) progress = data.progress;
    if (Array.isArray(data.assignments)) assignments = data.assignments.filter(item => item && item.key && item.topicId);
    saveAll();
    syncWheel();
    applyRole();
  }

  window.hubRole = () => role;
  window.setHubRole = setRole;
  window.recordHubProgress = recordHubProgress;
  window.assignHubTopic = assignHubTopic;
  window.openHubAssignment = openHubAssignment;
  window.hubAssignmentList = hubAssignmentList;
  window.hubAssignmentBanner = hubAssignmentBanner;
  window.renderHubClass = renderHubClass;
  window.renderHubProgress = renderHubProgress;
  window.syncHubRosterFromNames = syncHubRosterFromNames;
  window.hubClassroomBackup = hubClassroomBackup;
  window.restoreHubClassroom = restoreHubClassroom;

  document.addEventListener('click', event => {
    const remove = event.target.closest('[data-remove-assignment]');
    if (remove) removeAssignment(remove.dataset.removeAssignment);
  });

  if (!roster.length) {
    try {
      const savedWheel = JSON.parse(localStorage.getItem('handa_class_wheel_v1') || '[]');
      if (Array.isArray(savedWheel) && savedWheel.length) syncHubRosterFromNames(savedWheel);
    } catch (error) {}
  } else {
    syncWheel();
  }
  applyRole();
})();
