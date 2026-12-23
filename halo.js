(() => {
  const HALO_SVG = '<svg viewBox="0 0 140 140" aria-hidden="true"><g class="halo-bob"><path d="M23 28 Q23 15 36 15 H45 Q58 15 58 28 V51 H82 V28 Q82 15 95 15 H104 Q117 15 117 28 V112 Q117 125 104 125 H95 Q82 125 82 112 V94 H58 V112 Q58 125 45 125 H36 Q23 125 23 112 Z" fill="#38BDF8" stroke="#075985" stroke-width="4.5" stroke-linejoin="round"/><path d="M30 27 V45 M110 27 V45" stroke="#BAE6FD" stroke-width="4" stroke-linecap="round" opacity=".8"/><g class="halo-eyes"><ellipse cx="41" cy="43" rx="8" ry="9" fill="white"/><circle cx="42" cy="44" r="5" fill="#1E293B"/><circle cx="43" cy="41" r="2" fill="white"/><ellipse cx="99" cy="43" rx="8" ry="9" fill="white"/><circle cx="100" cy="44" r="5" fill="#1E293B"/><circle cx="101" cy="41" r="2" fill="white"/></g><circle cx="38" cy="56" r="4.5" fill="#FB7185" opacity=".75"/><circle cx="102" cy="56" r="4.5" fill="#FB7185" opacity=".75"/><g class="halo-mouth"><path d="M57 65 Q70 71 83 65 Q82 84 70 86 Q58 84 57 65Z" fill="#78350F" stroke="#78350F" stroke-width="2" stroke-linejoin="round"/><path d="M62 79 Q70 73 78 79 Q74 84 70 84 Q66 84 62 79Z" fill="#FB7185"/></g></g></svg>';

  let announceTimer = 0;
  let judgeTimer = 0;
  let lastKey = '';

  function km() { return document.body.classList.contains('lang-km'); }
  function say(en, kh) { return km() ? kh : en; }
  function workspaceOpen() {
    const workspace = document.getElementById('lab-workspace');
    return workspace && !workspace.classList.contains('hidden');
  }

  function host() {
    return document.querySelector('.hub-main') || document.body;
  }

  function ensure() {
    const main = host();
    let dock = document.getElementById('halo-dock');
    if (!dock) {
      dock = document.createElement('div');
      dock.id = 'halo-dock';
      dock.className = 'halo-dock';
      dock.hidden = true;
      dock.innerHTML = '<p id="halo-speech" class="halo-speech" role="status" hidden></p><div id="halo-mascot" class="halo-mascot" aria-hidden="true">' + HALO_SVG + '</div>';
    }
    if (dock.parentElement !== main) main.appendChild(dock);
    const chat = document.getElementById('halo-chat');
    if (chat) chat.remove();
    document.body.classList.remove('halo-chat-open');
  }

  function suggestion() {
    if (document.querySelector('.welcome-quote')) return ['Choose a subject in the sidebar, or open Quiz.', 'ជ្រើសមុខវិជ្ជាក្នុងរបារចំហៀង ឬបើកសំណួរ។'];
    if (document.getElementById('home-help-dialog') && !document.getElementById('home-help-dialog').hidden && /How to use Handa Beyond|របៀបប្រើ Handa Beyond/.test(document.getElementById('home-help-title')?.textContent || '')) return ['Follow each guide step, then choose a subject to begin.', 'ធ្វើតាមជំហានការណែនាំនីមួយៗ រួចជ្រើសមុខវិជ្ជាដើម្បីចាប់ផ្តើម។'];
    if (document.querySelector('.quiz-page')) return ['Choose Create quiz, then write the questions yourself.', 'ជ្រើស បង្កើតសំណួរ រួចសរសេរសំណួរដោយខ្លួនឯង។'];
    if (document.getElementById('lesson-editor') && document.querySelector('.teach-shell h2') && /Create quiz|Edit quiz|បង្កើតសំណួរ|កែប្រែសំណួរ/.test(document.querySelector('.teach-shell h2').textContent || '')) return ['Add the questions, then save the quiz.', 'បន្ថែមសំណួរ រួចរក្សាទុកសំណួរ។'];
    if (document.getElementById('lesson-editor')) return ['Choose a lesson type, write the lesson, then save it.', 'ជ្រើសប្រភេទមេរៀន សរសេរមេរៀន រួចរក្សាទុក។'];
    if (document.querySelector('.revision-page') && document.querySelector('.quiz-nav')) return ['Answer the question. I will say if it is right or wrong.', 'ឆ្លើយសំណួរ។ ខ្ញុំនឹងប្រាប់ថាត្រូវ ឬខុស។'];
    if (document.querySelector('.revision-page')) return ['Tap the card to see the other side, then go to the next card.', 'ចុចកាតដើម្បីមើលម្ខាងទៀត រួចទៅកាតបន្ទាប់។'];
    if (document.querySelector('.lesson-present')) return ['Read the lesson together, then open Flashcards if this lesson has them.', 'អានមេរៀនជាមួយគ្នា រួចបើកកាត ប្រសិនបើមេរៀននេះមាន។'];
    if (document.querySelector('.wheel-page')) return ['Save the names, then spin the wheel.', 'រក្សាទុកឈ្មោះ រួចបង្វិលកង់។'];
    if (document.querySelector('.globe-page')) return ['Drag to turn the globe, then click a place. Clear pins to face Cambodia again.', 'អូសដើម្បីបង្វិលផែនដី រួចចុចកន្លែងមួយ។ លុបម្ជុលដើម្បីបែរមកកម្ពុជាវិញ។'];
    if (document.getElementById('hub-class-root') || document.querySelector('.class-page, .hub-page') && /Class list|បញ្ជីឈ្មោះសិស្ស/.test(document.getElementById('workspace-bar-title')?.textContent || '')) return ['Add the student names, then save the class list.', 'បន្ថែមឈ្មោះសិស្ស រួចរក្សាទុកបញ្ជីឈ្មោះ។'];
    if (/Progress|វឌ្ឍនភាព/.test(document.getElementById('workspace-bar-title')?.textContent || '')) return ['Quiz results saved on this device appear here.', 'លទ្ធផលសំណួរដែលបានរក្សាទុកលើឧបករណ៍នេះបង្ហាញនៅទីនេះ។'];
    if (/Create a new module|បង្កើតមុខវិជ្ជាថ្មី/.test(document.getElementById('workspace-bar-title')?.textContent || '')) return ['Name the module, then choose Core subjects or Electives.', 'ដាក់ឈ្មោះមុខវិជ្ជា រួចជ្រើស មុខវិជ្ជាស្នូល ឬ មុខវិជ្ជាជ្រើសរើស។'];
    const title = document.getElementById('workspace-bar-title')?.textContent || '';
    if (document.querySelector('.subject-page')) return ['Open a lesson on this module, or choose Add a lesson and pick its type.', 'បើកមេរៀនក្នុងមុខវិជ្ជានេះ ឬជ្រើស បន្ថែមមេរៀន ហើយជ្រើសប្រភេទរបស់វា។'];
    if (/Khmer|ភាសាខ្មែរ/.test(title)) return ['Add a lesson for countries, animals, people, phrases, or sentences, then choose its type.', 'បន្ថែមមេរៀនអំពីប្រទេស សត្វ មនុស្ស ឃ្លា ឬប្រយោគ រួចជ្រើសប្រភេទរបស់វា។'];
    if (/English|ភាសាអង់គ្លេស/.test(title)) return ['Add a lesson, choose a format, and write it in English, Khmer, or both.', 'បន្ថែមមេរៀន ជ្រើសទម្រង់ ហើយសរសេរជាភាសាអង់គ្លេស ខ្មែរ ឬទាំងពីរ។'];
    if (/Mathematics|គណិតវិទ្យា/.test(title)) return ['Add a lesson and choose Flashcards, a worked example, practice problems, or a word problem.', 'បន្ថែមមេរៀន ហើយជ្រើសកាត ឧទាហរណ៍ដែលបានដោះស្រាយ លំហាត់អនុវត្ត ឬចំណោទពាក្យ។'];
    if (/Digital Tech|បច្ចេកវិទ្យាឌីជីថល/.test(title)) return ['Open Computer parts, or add a new lesson.', 'បើក ផ្នែកកុំព្យូទ័រ ឬបន្ថែមមេរៀនថ្មី។'];
    if (/Health Promotion|ការលើកកម្ពស់សុខភាព/.test(title)) return ['Open Handwashing, Hygiene and Manners, or add a new lesson.', 'បើក ការលាងដៃ អនាម័យ និងសុជីវធម៌ ឬបន្ថែមមេរៀនថ្មី។'];
    if (title && title !== 'Handa Beyond') return ['Open a lesson, or choose Add a lesson.', 'បើកមេរៀន ឬជ្រើស បន្ថែមមេរៀន។'];
    return ['Choose a subject, Quiz, or a classroom tool.', 'ជ្រើសមុខវិជ្ជា សំណួរ ឬឧបករណ៍ក្នុងថ្នាក់។'];
  }

  function showSpeech(en, kh, talking) {
    ensure();
    const speech = document.getElementById('halo-speech');
    const dock = document.getElementById('halo-dock');
    if (!speech || !dock) return;
    speech.hidden = false;
    speech.dataset.en = en;
    speech.dataset.km = kh;
    speech.textContent = say(en, kh);
    dock.classList.toggle('is-talking', !!talking);
  }

  function showSuggestion() {
    const line = suggestion();
    showSpeech(line[0], line[1], false);
  }

  function announce(en, kh) {
    showSpeech(en, kh, true);
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
      const dock = document.getElementById('halo-dock');
      if (dock) dock.classList.remove('is-talking');
    }, 5200);
  }

  window.haloSync = function () {
    ensure();
    const dock = document.getElementById('halo-dock');
    const show = workspaceOpen();
    dock.hidden = !show;
    document.body.classList.toggle('halo-visible', show);
    if (!show) {
      clearTimeout(announceTimer);
      clearTimeout(judgeTimer);
      return;
    }
    const key = document.getElementById('active-stage')?.dataset.haloView || [
      document.querySelector('.welcome-quote') ? 'welcome' : '',
      document.querySelector('.quiz-page') ? 'quiz-page' : '',
      document.getElementById('lesson-editor') ? 'editor' : '',
      document.querySelector('.quiz-nav') ? 'quiz-play' : '',
      document.querySelector('.subject-page') ? 'module' : '',
      document.querySelector('.wheel-page') ? 'wheel' : '',
      document.querySelector('.globe-page') ? 'globe' : ''
    ].join('|');
    if (key !== lastKey) {
      lastKey = key;
      clearTimeout(judgeTimer);
      showSuggestion();
    } else if (document.getElementById('halo-speech')?.hidden) {
      showSuggestion();
    }
  };

  window.haloJudge = function (correct) {
    if (correct) announce('Right. Well done.', 'ត្រូវហើយ។ ល្អណាស់។');
    else announce('Wrong. Try again.', 'ខុសហើយ។ សូមព្យាយាមម្តងទៀត។');
    clearTimeout(judgeTimer);
    judgeTimer = setTimeout(showSuggestion, 4200);
  };

  window.haloAnnounceWheel = function (name) {
    if (!name) return;
    announce(name + ' has been selected.', name + ' ត្រូវបានជ្រើស។');
  };

  window.haloAnnounceGlobe = function (place) {
    if (!place) return;
    if (!place.country) {
      announce('That spot is in the ocean.', 'កន្លែងនោះនៅក្នុងមហាសមុទ្រ។');
      return;
    }
    if (place.area) announce(place.country + '. Area: ' + place.area + '.', place.country + '។ តំបន់៖ ' + place.area + '។');
    else announce(place.country + '. No smaller area is named for this spot.', place.country + '។ មិនមានឈ្មោះតំបន់តូចសម្រាប់កន្លែងនេះទេ។');
  };

  window.haloRefreshLanguage = function () {
    const speech = document.getElementById('halo-speech');
    if (speech && !speech.hidden && speech.dataset.en) speech.textContent = say(speech.dataset.en, speech.dataset.km);
    else if (workspaceOpen()) showSuggestion();
  };

  document.addEventListener('DOMContentLoaded', () => { ensure(); window.haloSync(); });
})();
