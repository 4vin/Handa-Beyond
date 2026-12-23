# Handa Beyond

Handa Beyond is a classroom site for Handa Academy in Battambang.

A classroom learning site for Handa Academy. Everyone uses the same hub. It runs entirely in the browser. Lessons, class lists, and quiz results stay on the device.

## What it does

- English, Khmer, and Mathematics start blank so a teacher can add the class lessons
- Digital Tech and Health Promotion start empty, like the other subjects
- Teachers can create more modules and lessons, and Edit module can change a module name, sidebar group, and icon
- Creating or editing a module opens an icon dropdown. Search for an emoji, then choose it
- Opening a module shows the lessons already created on that module, and how many lessons it has
- Create Lesson sits at the top right of each module. Its menu can upload one lesson into an existing or new module
- Each lesson shows Edit lesson, Upload lesson, Download lesson, and Delete lesson at the bottom of the lesson. Each module shows Edit module. Upload module and Download module stay in the sidebar. A module download includes every lesson in that module
- A new module can be saved empty, then filled with several lessons
- Flashcards stay a lesson option in every core subject and elective
- English and Khmer lessons can use flashcards, learning words, a case scenario, a reading passage, or a short writing task. Teachers write the countries, animals, people, phrases, and sentences themselves
- Mathematics lets the teacher choose the lesson format
- Digital Tech, Health Promotion, and new modules have teaching formats for presenting a lesson
- Quiz is one Create quiz section. It starts blank. Teachers write the questions, and they can download or upload quiz questions
- A quiz stays unlocked unless the teacher turns on the optional full-screen lock. The teacher PIN on that device unlocks it
- After a lesson or a quiz is saved, Print lesson or Print quiz opens the print window
- A backup reminder asks the teacher to use Download all before browser data is cleared
- The landing page FAQ is a button under A note from the creator. It opens a dropdown about how the site works
- English or Khmer, and a sun and moon switch for light mode and dark mode
- The landing page FAQ explains how saving, language, modules, lessons, Quiz, the optional quiz lock, and upload and download work
- Class list, Class Wheel, World Globe, and a local progress book
- A note from the creator, with the class photo at the bottom of the letter
- Home has Guide and Demo under Landing page. Guide opens the written steps. Demo walks through the site with arrows and short instructions. On home, Battambang is filled with the Cambodian flag
- Lesson import and export as JSON, including a full backup

A saved lesson appears on its module. An unfinished lesson stays on that module and is marked as needing content.

## How to use it

1. Press Enter. In Khmer the button says ចូល. Home returns to the welcome page that appears after Enter. Enter zooms into the shaded Battambang area on the splash map, then opens the welcome page with that zoomed Battambang map as the background. The welcome page shows the quote Aim for the stars. If you miss, you’ll land on the clouds. with the Khmer សំដៅទៅផ្កាយ។ បើខក អ្នកនឹងធ្លាក់លើពពក។. The Landing page link zooms back out from that home map and returns to the splash map. At the bottom of home, three small containers open like the note from the creator: a popup that zooms in for special services and NGOs, food support, and Battambang police contacts. A red X closes the popup.
2. On home, Guide and Demo sit side by side under Landing page. Guide opens the written steps. Demo starts only when you click it, then explains each part, lets you choose the language and colours, and asks you to read and scroll the Guide before you close it. The instructions leave when the demo ends, and they stay away until you click Demo again. The splash map keeps Battambang shaded dark blue. On home only, that Battambang region is filled with the Cambodian flag.
3. Press the left arrow on the sidebar edge to hide the sidebar and use the full screen. Press the right arrow on the left edge to bring the sidebar back. Open a module from the sidebar. Create new module, Upload module, and Download module sit under the subject list, between two divider lines. Download module is directly under Upload module. Open a module first, then Download module saves that whole module and its lessons. A module can still be downloaded after lessons are removed. Upload module brings back a whole module, including its lessons.
4. Open a module to see the lessons already created there. Choose Create Lesson, pick the lesson type, and save. Use Return to Module to see the lesson, or Create another lesson to keep going. Create new module can also add a lesson in the same step. A new module can stay empty until you add lessons.
5. Each subject and elective shows Create Lesson and Edit module. When a module asks for an icon, open the dropdown and search for an emoji. Each lesson has Edit lesson, Upload lesson, Download lesson, and Delete lesson at the bottom. Upload module and Download module stay in the sidebar. Downloaded lessons and modules can be uploaded again.
6. Open the lesson to present it. After a lesson or a quiz is saved, use Print lesson or Print quiz. Open Quiz and add matching, fill-in-the-blank, or quiz practice yourself. A quiz stays unlocked. To lock one, set a teacher PIN on the Quiz page, then choose Lock quiz. Only that PIN unlocks the full-screen quiz.
7. Use Download all before clearing browser data or moving to another computer. The backup reminder points to that download.

## Run locally

From this folder:

```bash
python3 -m http.server 4177 --bind 127.0.0.1
```

Open `http://127.0.0.1:4177/`.

No account, server, or database is required. Use Download all before clearing browser data or moving to another computer.

The emoji picker uses Unicode emoji names and characters from the Unicode emoji data files. The landing-page map of Cambodia is adapted from the svg-country-maps Cambodia map by MapSVG, licensed under CC BY 4.0. Battambang is highlighted because Handa Academy is there. The Australian flag is the public-domain flag drawing from Wikimedia Commons. The World Globe uses public-domain country and province outlines from Natural Earth. Drag to turn and move it, scroll or pinch to zoom, and click a place to see the country and the area.
