(function () {
  let stepIndex = 0;
  let tourOpen = false;
  let placing = false;
  let advancing = false;
  let dragStarted = false;
  let languageChosen = false;
  let themeChosen = false;
  let openedSection = '';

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
  function dialogCard() {
    return document.querySelector('#home-help-dialog .home-help-body') || document.querySelector('#home-help-dialog .home-help-dialog-card');
  }
  function dialogAtBottom() {
    const card = dialogCard();
    if (!card || !dialogOpen()) return false;
    return card.scrollTop + card.clientHeight >= card.scrollHeight - 16;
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
    return landingVisible() ? '.landing-language' : '.workspace-language';
  }
  function themeTarget() {
    return landingVisible() ? '.landing-theme-toggle' : '.workspace-bar .theme-toggle';
  }
  function moduleTarget() {
    return openedSection ? '[data-section="' + openedSection + '"]' : '.module-menu-item';
  }
  function titleReady() {
    const en = (document.getElementById('title-en')?.value || '').trim();
    const km = (document.getElementById('title-kh')?.value || '').trim();
    return en.length > 0 || km.length > 0;
  }

  const steps = [
    {
      target: '.welcome-landing-link',
      title: ['Landing page', 'ទំព័រដំបូង'],
      body: ['Landing page takes you back to the opening screen, with the map, Enter, FAQ, and the note from the creator.', 'ទំព័រដំបូងនាំអ្នកត្រឡប់ទៅអេក្រង់ដំបូង ដែលមានផែនទី ចូល សំណួរដែលសួរញឹកញាប់ និងសារពីអ្នកបង្កើត។'],
      action: ['Click Landing page.', 'ចុច ទំព័រដំបូង។'],
      done: landingVisible
    },
    {
      target: '#open-landing-faq',
      title: ['FAQ', 'សំណួរដែលសួរញឹកញាប់'],
      body: ['FAQ opens short answers about saving, language, colours, modules, lessons, Quiz, and backup.', 'សំណួរដែលសួរញឹកញាប់ បើកចម្លើយខ្លីអំពីការរក្សាទុក ភាសា ពណ៌ មុខវិជ្ជា មេរៀន សំណួរ និងការបម្រុងទុក។'],
      action: ['Click FAQ to open the list.', 'ចុច សំណួរដែលសួរញឹកញាប់ ដើម្បីបើកបញ្ជី។'],
      done: function () { return document.getElementById('open-landing-faq')?.getAttribute('aria-expanded') === 'true'; }
    },
    {
      target: '#landing-faq-menu',
      title: ['Read the FAQ', 'អានសំណួរដែលសួរញឹកញាប់'],
      body: ['Open any question and read the answer. You can open more than one if you want.', 'បើកសំណួរណាមួយ ហើយអានចម្លើយ។ អ្នកអាចបើកច្រើនជាងមួយបាន បើអ្នកចង់។'],
      action: ['Open a question and read it.', 'បើកសំណួរមួយ ហើយអានវា។'],
      done: function () { return !!document.querySelector('#landing-faq-menu details[open]'); }
    },
    {
      target: languageTarget,
      title: ['Language', 'ភាសា'],
      body: ['English and Khmer change the words on the site. The choice stays on this device.', 'អង់គ្លេស និងខ្មែរ ប្តូរពាក្យនៅលើគេហទំព័រ។ ជម្រើសនេះនៅលើឧបករណ៍នេះ។'],
      action: ['Choose English or Khmer.', 'ជ្រើស អង់គ្លេស ឬ ខ្មែរ។'],
      pick: 'language',
      done: function () { return languageChosen; }
    },
    {
      target: themeTarget,
      title: ['Light and dark mode', 'របៀបភ្លឺ និងងងឹត'],
      body: ['Dark and Light change the colours of the site. You can switch again later whenever you want.', 'ងងឹត និងភ្លឺ ប្តូរពណ៌របស់គេហទំព័រ។ អ្នកអាចប្តូរម្តងទៀតនៅពេលក្រោយបាន។'],
      action: ['Choose Dark or Light.', 'ជ្រើស ងងឹត ឬ ភ្លឺ។'],
      pick: 'theme',
      done: function () { return themeChosen; }
    },
    {
      target: '.landing-start',
      title: ['Enter', 'ចូល'],
      body: ['Enter opens the classroom home. The map zooms into Battambang, then the welcome page appears.', 'ចូល បើកទំព័រដើមនៃថ្នាក់រៀន។ ផែនទីពង្រីកចូលបាត់ដំបង រួចទំព័រស្វាគមន៍បង្ហាញ។'],
      action: ['Click Enter.', 'ចុច ចូល។'],
      done: homeVisible
    },
    {
      target: '#home-guide-card',
      title: ['Guide', 'ការណែនាំ'],
      body: ['Guide holds the written steps for each part of the site. Use it when you want to read how something works.', 'ការណែនាំមានជំហានសរសេរសម្រាប់ផ្នែកនីមួយៗនៃគេហទំព័រ។ ប្រើវាពេលអ្នកចង់អានថាអ្វីមួយដំណើរការយ៉ាងដូចម្តេច។'],
      action: ['Click Guide.', 'ចុច ការណែនាំ។'],
      done: dialogOpen
    },
    {
      target: function () { return dialogAtBottom() ? '.home-help-x' : '#home-help-dialog .home-help-body'; },
      title: ['Read the Guide', 'អានការណែនាំ'],
      body: ['Read the guide and scroll down through the steps. Take your time.', 'អានការណែនាំ ហើយរំកិលចុះតាមជំហាន។ សូមអានដោយស្ងប់។'],
      action: ['Scroll to the bottom, then click the red X.', 'រំកិលដល់បាត រួចចុច X ក្រហម។'],
      readDialog: true,
      done: function () { return !dialogOpen(); }
    },
    {
      target: '[data-help="food"]',
      title: ['Food banks', 'ឃ្លាំងអាហារ'],
      body: ['Food banks opens Battambang contact details. Special services and Local police work the same way.', 'ឃ្លាំងអាហារ បើកព័ត៌មានទំនាក់ទំនងនៅបាត់ដំបង។ សេវាពិសេស និងនគរបាលមូលដ្ឋាន ដំណើរការដូចគ្នា។'],
      action: ['Click Food banks.', 'ចុច ឃ្លាំងអាហារ។'],
      done: dialogOpen
    },
    {
      target: function () { return dialogAtBottom() ? '.home-help-x' : '#home-help-dialog .home-help-body'; },
      title: ['Read the contacts', 'អានទំនាក់ទំនង'],
      body: ['Read the contact details and scroll if the list is long.', 'អានព័ត៌មានទំនាក់ទំនង ហើយរំកិលប្រសិនបើបញ្ជីវែង។'],
      action: ['When you reach the bottom, click the red X.', 'ពេលដល់បាត សូមចុច X ក្រហម។'],
      readDialog: true,
      done: function () { return !dialogOpen(); }
    },
    {
      target: '#sidebar-arrow-hide',
      title: ['Hide the sidebar', 'លាក់របារចំហៀង'],
      body: ['The arrow hides the sidebar so the page can use the full screen.', 'ព្រួញលាក់របារចំហៀង ដើម្បីឱ្យទំព័រប្រើពេញអេក្រង់។'],
      action: ['Click the arrow to hide the sidebar.', 'ចុចព្រួញដើម្បីលាក់របារចំហៀង។'],
      skipIfDone: true,
      done: function () { return !sidebarShown(); }
    },
    {
      target: '#sidebar-arrow-show',
      title: ['Show the sidebar', 'បង្ហាញរបារចំហៀង'],
      body: ['The arrow brings the sidebar back, with the modules, Quiz, and classroom tools.', 'ព្រួញនាំរបារចំហៀងត្រឡប់មកវិញ ជាមួយមុខវិជ្ជា សំណួរ និងឧបករណ៍ក្នុងថ្នាក់។'],
      action: ['Click the arrow to show the sidebar.', 'ចុចព្រួញដើម្បីបង្ហាញរបារចំហៀង។'],
      done: sidebarShown
    },
    {
      target: '.module-menu-item',
      title: ['Open a module', 'បើកមុខវិជ្ជា'],
      body: ['Each module holds the lessons for that subject. Open the module you want to look at.', 'មុខវិជ្ជានីមួយៗមានមេរៀនសម្រាប់មុខវិជ្ជានោះ។ បើកមុខវិជ្ជាដែលអ្នកចង់មើល។'],
      action: ['Choose a module.', 'ជ្រើសមុខវិជ្ជាមួយ។'],
      needSidebar: true,
      rememberModule: true,
      done: function () { return !!document.getElementById('create-lesson-button'); }
    },
    {
      target: '#create-lesson-button',
      title: ['Create Lesson', 'បង្កើតមេរៀន'],
      body: ['Create Lesson starts a new lesson in the module you opened.', 'បង្កើតមេរៀន ចាប់ផ្តើមមេរៀនថ្មីក្នុងមុខវិជ្ជាដែលអ្នកបានបើក។'],
      action: ['Click Create Lesson.', 'ចុច បង្កើតមេរៀន។'],
      done: function () { return !!document.querySelector('.lesson-type-choice'); }
    },
    {
      target: '.lesson-type-choice',
      title: ['Lesson type', 'ប្រភេទមេរៀន'],
      body: ['Each lesson type is a different way to teach. Choose the type you want to try.', 'ប្រភេទមេរៀននីមួយៗជាវិធីបង្រៀនខុសៗគ្នា។ ជ្រើសប្រភេទដែលអ្នកចង់សាក។'],
      action: ['Choose a lesson type.', 'ជ្រើសប្រភេទមេរៀនមួយ។'],
      done: function () { return !!document.getElementById('lesson-editor'); }
    },
    {
      target: '#title-en, #title-kh',
      title: ['Lesson title', 'ចំណងជើងមេរៀន'],
      body: ['The title is the name students will see. Type any short title in English, Khmer, or both. This demo will not save the lesson.', 'ចំណងជើងគឺជាឈ្មោះដែលសិស្សនឹងឃើញ។ វាយចំណងជើងខ្លីជាភាសាអង់គ្លេស ខ្មែរ ឬទាំងពីរ។ ការបង្ហាញនេះនឹងមិនរក្សាទុកមេរៀនទេ។'],
      action: ['Type a short title.', 'វាយចំណងជើងខ្លី។'],
      event: 'input',
      done: titleReady
    },
    {
      target: '#editor-back-button',
      title: ['Leave the lesson', 'ចាកចេញពីមេរៀន'],
      body: ['Back leaves the editor. This demo lesson is not saved.', 'ត្រឡប់ ចាកចេញពីកម្មវិធីកែ។ មេរៀនបង្ហាញនេះមិនត្រូវបានរក្សាទុកទេ។'],
      action: ['Click Back.', 'ចុច ត្រឡប់។'],
      done: function () { return !!document.getElementById('create-lesson-button') || !!document.querySelector('.lesson-type-choice'); }
    },
    {
      target: '.create-subject-open:not(.upload-module-open):not(.download-module-open)',
      title: ['Create new module', 'បង្កើតមុខវិជ្ជាថ្មី'],
      body: ['Create new module adds a subject that is not already in the list.', 'បង្កើតមុខវិជ្ជាថ្មី បន្ថែមមុខវិជ្ជាដែលមិនទាន់មានក្នុងបញ្ជី។'],
      action: ['Click Create new module.', 'ចុច បង្កើតមុខវិជ្ជាថ្មី។'],
      needSidebar: true,
      done: function () { return !!document.getElementById('subject-name-en'); }
    },
    {
      target: '#subject-name-en, #subject-name-kh',
      title: ['Module name', 'ឈ្មោះមុខវិជ្ជា'],
      body: ['Type the module name you want. English, Khmer, or both is fine. This demo will not save the module.', 'វាយឈ្មោះមុខវិជ្ជាដែលអ្នកចង់បាន។ អង់គ្លេស ខ្មែរ ឬទាំងពីរក៏បាន។ ការបង្ហាញនេះនឹងមិនរក្សាទុកមុខវិជ្ជាទេ។'],
      action: ['Type a module name.', 'វាយឈ្មោះមុខវិជ្ជា។'],
      event: 'input',
      done: function () {
        const en = (document.getElementById('subject-name-en')?.value || '').trim();
        const km = (document.getElementById('subject-name-kh')?.value || '').trim();
        return en.length > 0 || km.length > 0;
      }
    },
    {
      target: '#emoji-current',
      title: ['Icon dropdown', 'បញ្ជីរូបតំណាង'],
      body: ['The icon dropdown lets you choose the picture shown beside the module name.', 'បញ្ជីរូបតំណាងឱ្យអ្នកជ្រើសរូបដែលបង្ហាញនៅក្បែរឈ្មោះមុខវិជ្ជា។'],
      action: ['Click the icon dropdown.', 'ចុចបញ្ជីរូបតំណាង។'],
      done: function () { return document.getElementById('emoji-picker') && !document.getElementById('emoji-picker').hidden; }
    },
    {
      target: '#emoji-search',
      title: ['Search for an icon', 'ស្វែងរករូបតំណាង'],
      body: ['Search by typing a word for the icon you want, such as book, star, or music.', 'ស្វែងរកដោយវាយពាក្យសម្រាប់រូបដែលអ្នកចង់បាន ដូចជា សៀវភៅ ផ្កាយ ឬតន្ត្រី។'],
      action: ['Type a word to search.', 'វាយពាក្យដើម្បីស្វែងរក។'],
      event: 'input',
      done: function () { return (document.getElementById('emoji-search')?.value || '').trim().length > 0 && !!document.querySelector('.emoji-choice'); }
    },
    {
      target: '.emoji-choice',
      title: ['Choose the icon', 'ជ្រើសរូបតំណាង'],
      body: ['The search results are the icons that match your word. Choose the one you want.', 'លទ្ធផលស្វែងរកគឺរូបដែលត្រូវនឹងពាក្យរបស់អ្នក។ ជ្រើសរូបដែលអ្នកចង់បាន។'],
      action: ['Click one icon.', 'ចុចរូបមួយ។'],
      done: function () { return document.getElementById('emoji-picker')?.hidden; }
    },
    {
      target: '#subject-cancel-button',
      title: ['Cancel the module', 'បោះបង់មុខវិជ្ជា'],
      body: ['Cancel closes this form without saving. The demo module will not be added.', 'បោះបង់ បិទទម្រង់នេះដោយមិនរក្សាទុក។ មុខវិជ្ជាបង្ហាញនឹងមិនត្រូវបានបន្ថែមទេ។'],
      action: ['Click Cancel.', 'ចុច បោះបង់។'],
      done: homeVisible
    },
    {
      target: moduleTarget,
      title: ['Open a module again', 'បើកមុខវិជ្ជាម្តងទៀត'],
      body: ['Download module saves the module that is open. Open the module you want to download.', 'ទាញយកមុខវិជ្ជា រក្សាទុកមុខវិជ្ជាដែលកំពុងបើក។ បើកមុខវិជ្ជាដែលអ្នកចង់ទាញយក។'],
      action: ['Open a module.', 'បើកមុខវិជ្ជាមួយ។'],
      needSidebar: true,
      done: function () { return !!document.getElementById('create-lesson-button'); }
    },
    {
      target: '.download-module-open',
      title: ['Download module', 'ទាញយកមុខវិជ្ជា'],
      body: ['Download module saves the open module and its lessons as a file on this device.', 'ទាញយកមុខវិជ្ជា រក្សាទុកមុខវិជ្ជាដែលកំពុងបើក និងមេរៀនរបស់វា ជាឯកសារលើឧបករណ៍នេះ។'],
      action: ['Click Download module.', 'ចុច ទាញយកមុខវិជ្ជា។'],
      needSidebar: true,
      done: function () { return true; }
    },
    {
      target: '.upload-module-open',
      title: ['Upload module', 'បញ្ចូលមុខវិជ្ជា'],
      body: ['Upload module reads a module file back into this browser. You can cancel the file window.', 'បញ្ចូលមុខវិជ្ជា អានឯកសារមុខវិជ្ជាត្រឡប់មកក្នុងកម្មវិធីរុករកនេះ។ អ្នកអាចបោះបង់ផ្ទាំងឯកសារ។'],
      action: ['Click Upload module, then cancel if you do not have a file.', 'ចុច បញ្ចូលមុខវិជ្ជា រួចបោះបង់បើអ្នកគ្មានឯកសារ។'],
      needSidebar: true,
      done: function () { return true; }
    },
    {
      target: '.sidebar-quiz .sidebar-tool',
      title: ['Quiz', 'សំណួរ'],
      body: ['Quiz opens matching, fill-in-the-blank, and quiz questions for the class.', 'សំណួរ បើកការផ្គូផ្គង ការបំពេញចន្លោះ និងសំណួរសម្រាប់ថ្នាក់។'],
      action: ['Click Quiz.', 'ចុច សំណួរ។'],
      needSidebar: true,
      done: function () { return !!document.getElementById('create-quiz-button'); }
    },
    {
      target: '#create-quiz-button',
      title: ['Create quiz', 'បង្កើតសំណួរ'],
      body: ['Create quiz opens a blank quiz so you can write the questions yourself.', 'បង្កើតសំណួរ បើកសំណួរទទេ ដើម្បីឱ្យអ្នកសរសេរសំណួរដោយខ្លួនឯង។'],
      action: ['Click Create quiz.', 'ចុច បង្កើតសំណួរ។'],
      done: function () { return !!document.getElementById('lesson-editor'); }
    },
    {
      target: '#editor-back-button',
      title: ['Leave the quiz', 'ចាកចេញពីសំណួរ'],
      body: ['Back leaves the quiz editor. This demo quiz is not saved.', 'ត្រឡប់ ចាកចេញពីកម្មវិធីកែសំណួរ។ សំណួរបង្ហាញនេះមិនត្រូវបានរក្សាទុកទេ។'],
      action: ['Click Back.', 'ចុច ត្រឡប់។'],
      done: function () { return !!document.getElementById('create-quiz-button'); }
    },
    {
      target: '.quiz-lock-panel input',
      title: ['Quiz lock', 'ការចាក់សោសំណួរ'],
      body: ['The teacher PIN is only needed if you want to lock a quiz. A normal quiz stays unlocked, so you do not need to save a PIN now.', 'លេខសម្ងាត់គ្រូត្រូវការតែពេលអ្នកចង់ចាក់សោសំណួរ។ សំណួរធម្មតានៅតែមិនចាក់សោ ដូច្នេះអ្នកមិនចាំបាច់រក្សាទុកលេខសម្ងាត់ឥឡូវទេ។'],
      action: ['Click the teacher PIN box to see where it is.', 'ចុចប្រអប់លេខសម្ងាត់គ្រូ ដើម្បីមើលថាវានៅឯណា។'],
      done: function () { return true; }
    },
    {
      target: '.quiz-page .transfer-upload',
      title: ['Upload quiz questions', 'បញ្ចូលសំណួរ'],
      body: ['Upload quiz questions reads a quiz file back into this browser. You can cancel the file window.', 'បញ្ចូលសំណួរ អានឯកសារសំណួរត្រឡប់មកក្នុងកម្មវិធីរុករកនេះ។ អ្នកអាចបោះបង់ផ្ទាំងឯកសារ។'],
      action: ['Click Upload quiz questions, then cancel if you do not have a file.', 'ចុច បញ្ចូលសំណួរ រួចបោះបង់បើអ្នកគ្មានឯកសារ។'],
      done: function () { return true; }
    },
    {
      target: '.sidebar-tools .sidebar-tool',
      title: ['Class list', 'បញ្ជីឈ្មោះសិស្ស'],
      body: ['Class list saves the student names and shows who is working.', 'បញ្ជីឈ្មោះសិស្ស រក្សាទុកឈ្មោះសិស្ស និងបង្ហាញអ្នកកំពុងធ្វើការ។'],
      action: ['Click Class list.', 'ចុច បញ្ជីឈ្មោះសិស្ស។'],
      needSidebar: true,
      done: function () { return !!document.getElementById('class-names'); }
    },
    {
      target: '#class-names',
      title: ['Student names', 'ឈ្មោះសិស្ស'],
      body: ['This box holds the student names. You can type them later, then save the list before using Class Wheel.', 'ប្រអប់នេះផ្ទុកឈ្មោះសិស្ស។ អ្នកអាចវាយឈ្មោះនៅពេលក្រោយ រួចរក្សាទុកបញ្ជីមុនប្រើកង់ជ្រើសរើសសិស្ស។'],
      action: ['Click the student names box.', 'ចុចប្រអប់ឈ្មោះសិស្ស។'],
      done: function () { return true; }
    },
    {
      target: '.sidebar-tools .sidebar-tool:nth-of-type(2)',
      title: ['Progress', 'វឌ្ឍនភាព'],
      body: ['Progress shows the quiz results saved on this device.', 'វឌ្ឍនភាព បង្ហាញលទ្ធផលសំណួរដែលបានរក្សាទុកលើឧបករណ៍នេះ។'],
      action: ['Click Progress.', 'ចុច វឌ្ឍនភាព។'],
      needSidebar: true,
      done: function () { return !!document.querySelector('.classroom-page') && !document.getElementById('class-names'); }
    },
    {
      target: '#open-wheel',
      title: ['Class Wheel', 'កង់ជ្រើសរើសសិស្ស'],
      body: ['Class Wheel picks a student from the saved names. Each name is chosen once per round.', 'កង់ជ្រើសរើសសិស្ស ជ្រើសសិស្សពីឈ្មោះដែលបានរក្សាទុក។ ឈ្មោះនីមួយៗត្រូវបានជ្រើសម្តងក្នុងមួយជុំ។'],
      action: ['Click Class Wheel.', 'ចុច កង់ជ្រើសរើសសិស្ស។'],
      needSidebar: true,
      done: function () { return !!document.getElementById('wheel-names'); }
    },
    {
      target: '#wheel-names',
      title: ['Wheel names', 'ឈ្មោះលើកង់'],
      body: ['This box holds the names for the wheel. Save the names before you spin.', 'ប្រអប់នេះផ្ទុកឈ្មោះសម្រាប់កង់។ រក្សាទុកឈ្មោះមុនពេលបង្វិល។'],
      action: ['Click the names box.', 'ចុចប្រអប់ឈ្មោះ។'],
      done: function () { return true; }
    },
    {
      target: '#open-globe',
      title: ['World Globe', 'ផែនដីពិភពលោក'],
      body: ['World Globe shows countries and places. You can turn it, zoom it, and open a country.', 'ផែនដីពិភពលោក បង្ហាញប្រទេស និងទីកន្លែង។ អ្នកអាចបង្វិល ពង្រីក និងបើកប្រទេសមួយ។'],
      action: ['Click World Globe.', 'ចុច ផែនដីពិភពលោក។'],
      needSidebar: true,
      done: function () { return !!document.querySelector('.globe-board canvas'); }
    },
    {
      target: '.globe-board canvas',
      title: ['Move the globe', 'ផ្លាស់ទីផែនដី'],
      body: ['Drag the globe to turn it. Scroll or pinch to zoom, and click a place to see the country.', 'អូសផែនដីដើម្បីបង្វិល។ រំកិល ឬច្របាច់ដើម្បីពង្រីក ហើយចុចកន្លែងមួយដើម្បីមើលប្រទេស។'],
      action: ['Drag the globe.', 'អូសផែនដី។'],
      event: 'drag',
      done: function () { return dragStarted; }
    },
    {
      target: '.sidebar-foot .transfer-download',
      title: ['Download all', 'ទាញយកទាំងអស់'],
      body: ['Download all saves the classroom on this device. Use it before you clear browser data or move to another computer.', 'ទាញយកទាំងអស់ រក្សាទុកថ្នាក់រៀនលើឧបករណ៍នេះ។ ប្រើវាមុនពេលលុបទិន្នន័យកម្មវិធីរុករក ឬផ្លាស់ទៅកុំព្យូទ័រផ្សេង។'],
      action: ['Click Download all.', 'ចុច ទាញយកទាំងអស់។'],
      needSidebar: true,
      done: function () { return true; }
    },
    {
      target: '.workspace-home',
      title: ['Home', 'ទំព័រដើម'],
      body: ['Home returns to the welcome page with the quote, Guide, and Demo.', 'ទំព័រដើម ត្រឡប់ទៅទំព័រស្វាគមន៍ ដែលមានសម្រង់សម្ដី ការណែនាំ និងការបង្ហាញ។'],
      action: ['Click Home.', 'ចុច ទំព័រដើម។'],
      done: homeVisible
    },
    {
      target: '#home-demo-card',
      title: ['Demo finished', 'ការបង្ហាញបានបញ្ចប់'],
      body: ['The demo is finished. These instructions will stay away until you click Demo again.', 'ការបង្ហាញបានបញ្ចប់។ ការណែនាំនេះនឹងមិនបង្ហាញទៀត រហូតដល់អ្នកចុច ការបង្ហាញ ម្តងទៀត។'],
      action: ['Click Finish to close the demo.', 'ចុច បញ្ចប់ ដើម្បីបិទការបង្ហាញ។'],
      finish: true
    }
  ];

  function stepTarget(step) {
    if (step.needSidebar && !sidebarShown()) return '#sidebar-arrow-show';
    return typeof step.target === 'function' ? step.target() : step.target;
  }
  function stepBody(step) {
    if (step.needSidebar && !sidebarShown()) return text('The sidebar is hidden. Open it so you can reach the next control.', 'របារចំហៀងត្រូវបានលាក់។ បើកវាដើម្បីឈានដល់ប៊ូតុងបន្ទាប់។');
    if (step.readDialog && dialogAtBottom()) return text('You have reached the bottom. Close this window when you are ready.', 'អ្នកបានដល់បាតហើយ។ បិទផ្ទាំងនេះពេលអ្នករួចរាល់។');
    return text(step.body[0], step.body[1]);
  }
  function stepAction(step) {
    if (step.needSidebar && !sidebarShown()) return text('Click the arrow to open the sidebar.', 'ចុចព្រួញដើម្បីបើករបារចំហៀង។');
    if (step.readDialog && !dialogAtBottom()) return text(step.action[0], step.action[1]);
    if (step.readDialog) return text('Click the red X to close it.', 'ចុច X ក្រហមដើម្បីបិទ។');
    return text(step.action[0], step.action[1]);
  }

  function tourRoot() {
    let root = document.getElementById('site-tour');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'site-tour';
    root.className = 'site-tour';
    root.hidden = true;
    root.innerHTML = '<div class="site-tour-shade"></div><div class="site-tour-ring" hidden></div><svg class="site-tour-arrow" aria-hidden="true"><defs><marker id="site-tour-head" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#e0b000"></path></marker></defs><line x1="0" y1="0" x2="0" y2="0" stroke="#e0b000" stroke-width="3" marker-end="url(#site-tour-head)"></line></svg><div class="site-tour-card" role="dialog" aria-modal="true" aria-labelledby="site-tour-title"><p class="site-tour-kicker"></p><p class="site-tour-count"></p><div class="site-tour-progress" aria-hidden="true"><span></span></div><h2 id="site-tour-title"></h2><p class="site-tour-body"></p><p class="site-tour-action"></p><div class="site-tour-actions"><button type="button" class="site-tour-close"></button><button type="button" class="site-tour-next" hidden></button></div></div>';
    document.body.appendChild(root);
    root.querySelector('.site-tour-close').addEventListener('click', closeSiteTour);
    root.querySelector('.site-tour-next').addEventListener('click', closeSiteTour);
    return root;
  }

  function findTargets(selector) {
    if (!selector) return [];
    const nodes = [];
    selector.split(',').forEach(function (part) {
      document.querySelectorAll(part.trim()).forEach(function (node) {
        if (visible(node) && nodes.indexOf(node) === -1) nodes.push(node);
      });
    });
    return nodes;
  }
  function findTarget(selector) {
    return findTargets(selector)[0] || null;
  }
  function targetsRect(selector) {
    const nodes = findTargets(selector);
    if (!nodes.length) return null;
    const rects = nodes.map(function (node) { return node.getBoundingClientRect(); });
    const left = Math.min.apply(null, rects.map(function (rect) { return rect.left; }));
    const top = Math.min.apply(null, rects.map(function (rect) { return rect.top; }));
    const right = Math.max.apply(null, rects.map(function (rect) { return rect.right; }));
    const bottom = Math.max.apply(null, rects.map(function (rect) { return rect.bottom; }));
    return { left: left, top: top, right: right, bottom: bottom, width: right - left, height: bottom - top };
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
    const rect = targetsRect(stepTarget(step));
    const ring = root.querySelector('.site-tour-ring');
    const card = root.querySelector('.site-tour-card');
    const line = root.querySelector('.site-tour-arrow line');
    const shade = root.querySelector('.site-tour-shade');
    if (!rect) {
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
    const focus = findTarget(stepTarget(step));
    if (!step.readDialog) focus?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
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
    const fromX = cardRect.left + cardRect.width / 2;
    const fromY = cardRect.top < rect.top ? cardRect.bottom : cardRect.top;
    const endX = Math.min(Math.max(fromX, rect.left), rect.right);
    const endY = Math.min(Math.max(fromY, rect.top), rect.bottom);
    line.setAttribute('x1', String(fromX));
    line.setAttribute('y1', String(fromY));
    line.setAttribute('x2', String(endX));
    line.setAttribute('y2', String(endY));
    placing = false;
  }

  function paintStep() {
    const root = tourRoot();
    const step = steps[stepIndex];
    root.querySelector('.site-tour-kicker').textContent = text('Demo', 'ការបង្ហាញ');
    root.querySelector('.site-tour-count').textContent = text('Step ' + (stepIndex + 1) + ' of ' + steps.length, 'ជំហាន ' + (stepIndex + 1) + ' នៃ ' + steps.length);
    root.querySelector('.site-tour-progress span').style.width = Math.round(((stepIndex + 1) / steps.length) * 100) + '%';
    root.querySelector('#site-tour-title').textContent = text(step.title[0], step.title[1]);
    root.querySelector('.site-tour-body').textContent = stepBody(step);
    root.querySelector('.site-tour-action').textContent = stepAction(step);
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
    const waitsForPage = step.done === homeVisible || step.done === landingVisible || step.readDialog;
    const finished = await waitUntil(function () { return step.done(); }, waitsForPage ? 8000 : 900);
    advancing = false;
    if (!tourOpen) return;
    if (!finished) {
      paintStep();
      return;
    }
    if (step.rememberModule) {
      const open = document.querySelector('.module-menu-item[aria-current="true"]');
      openedSection = open?.getAttribute('data-section') || openedSection;
    }
    if (stepIndex >= steps.length - 1) return;
    stepIndex += 1;
    dragStarted = false;
    languageChosen = false;
    themeChosen = false;
    paintStep();
  }

  function startSiteTour() {
    if (!document.getElementById('home-demo-card')) return;
    tourOpen = true;
    stepIndex = 0;
    dragStarted = false;
    advancing = false;
    languageChosen = false;
    themeChosen = false;
    openedSection = '';
    paintStep();
  }

  function closeSiteTour() {
    tourOpen = false;
    advancing = false;
    dragStarted = false;
    languageChosen = false;
    themeChosen = false;
    liftDialogs();
    const root = document.getElementById('site-tour');
    if (root) root.hidden = true;
  }

  function eventInside(event, selector) {
    return findTargets(selector).some(function (target) {
      return target === event.target || target.contains(event.target);
    });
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
    if (step.readDialog && !dialogAtBottom() && event.target.closest('.home-help-x')) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (!eventInside(event, selector)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (step.pick === 'language') languageChosen = true;
    if (step.pick === 'theme') themeChosen = true;
    if (step.readDialog) {
      setTimeout(function () { if (tourOpen) advance(); }, 0);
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
  window.addEventListener('scroll', function () {
    if (!tourOpen) return;
    const step = steps[stepIndex];
    if (step.readDialog) {
      const root = tourRoot();
      root.querySelector('.site-tour-body').textContent = stepBody(step);
      root.querySelector('.site-tour-action').textContent = stepAction(step);
      placeTour();
    } else placeTour();
  }, true);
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
