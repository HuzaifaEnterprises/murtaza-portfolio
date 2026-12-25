# Murtaza AI Automation (the office)

The 3D office at `/brain`, and the central map of every project. The office is named Murtaza AI Automation; "brain" stays in the address, folder, table and function names because saved prompts use them. Sign in with the FMMM login.

This repository is public, so this folder holds code only. Playbooks, goals, priorities, notes and reviews live in Supabase and only the owner's account can read them. Never commit them here.

| File | What it is |
|---|---|
| `rooms.js` | One line per project: room name, place, colour, and which FMMM task categories show inside it |
| `demo/` | The public visit at `/office` (visitors give their name, which `sign` saves in the visitor book, and may leave an email or LinkedIn link, which `contactSend` saves; it can read nothing). `work.js` is what each room shows, `visit.js` the front door, receptionist, tour, project pages and contact box, `visit.css` the look. Only work that is already public on the main site goes in `work.js`: no new claims, results or quotes, no proposal pages, nothing from the private office |
| `scene.js` | The 3D world and camera: gate, garden, lobby, rooms (`buildRoom`, `PROP`), the live boards (`DRAW`), walking, light by time of day (`SKY`), who works where (`CAST`) |
| `still.js`, `assets/still/` | `/brain` for the owner, when the browser gives no 3D: the same rooms as pictures with the live screens and the computer on them. Same functions as `scene.js`. See "Without 3D" |
| `kit.js` | Materials drawn in code, furniture, and the batcher that joins still things into a few draw calls |
| `people.js` | Loads the realistic people and moves them: motion clips, typing, waving, looking at you. In `/brain` you are the CEO at the desk of the CEO Office. In the demo the visitor walks as the character they picked at the door (`LOOKS` in `demo/visit.js`), and the CEO sits in his own office |
| `office.css` | The receptionist's question, the loading picture, the menu, the list of rooms on phones |
| `assets/` | People, moves and furniture models. Sources and licences: `assets/CREDITS.md`. After changing a file here, raise `VER` in `people.js`: browsers keep these files for a year (`vercel.json`). The same goes for `vendor/` and its `?v=` in both `index.html` files |
| `brain.js` | `/brain` only: login check, data, the card inside a room, adding and ticking tasks, playbook versions, review drafts, opening and closing the big screens |
| `hub.js`, `hub.css` | `/brain` only: the big screens (Today, Planner 2027, Projects, one per project) and the small pictures of them on the walls (`draw`). "My links" on Today are CEO Office notes whose text is only an https address; the addresses are private data and stay in `brain_docs`. Parts that have no data yet (Claude at work, Gmail, Drive) say so: never fill them with samples |
| `app.webmanifest` | Lets a phone keep `/brain` as an app, with shortcuts and "share to the office" (`FLOW.arrive` reads what was shared) |
| `studio.js`, `studio.css` | `/brain` only, the recorder of the Content room: reads `reels_scripts`, writes `status` and `reels_posts`. Videos never leave the device |
| `flow.js`, `flow.css` | `/brain` only, the daily flow: "Pick up here" and the work timer of a project, the box behind Ctrl K (`route` finds the project and the day in a line), "Start here", late tasks, "Close my day" (picks tomorrow's 3, saved as `three` in `day:<date>`), and Clients (`#clients`). A LinkedIn profile address in any box adds a person. It never sends a message to anyone: it only copies drafts |
| `papers.js`, `papers.css` | `/brain` only, Documents (`#docs`, one document at `#doc-<slug>`): plans and drafts that used to be Claude artifacts. Read, copy, edit. The text is private and lives in `office_papers`, never in this repository |
| `files.js`, `files.css`, `room-files/` | `/brain` only: the files of a room (`files:true` in `rooms.js`), full screen, one after the other (`#files-<room>`). They open when you walk into the room. The files in `room-files/<room>/` are locked with AES-GCM because this repository is public; the key is in `office_room_files`. To add or replace a file, run `room-files/pack.py` (how is written at its top) and push |
| `planner.js`, `planner.css` | `/brain` only: Planner 2027 with Day, Week, 2027 and Map (`#planner`, `#planner-week`, `#planner-year`, `#planner-map`). "Clear your head" sorts lines by the day and time in them (`parse`) |
| `enhance-prompt.md` | A prompt to paste into Claude to improve this page further |
| `markdown.js`, `markdown.css` | Turns saved Markdown into safe, tidy HTML: tables, nested lists, checklists, links |
| `playbook-prompt.md` | The prompt to paste into other Claude projects. The page shows this same file |
| `vendor/` | three.js 0.188.0 (MIT), bundled with only the parts used |

## Data (Supabase)
- `brain_playbooks`: every version of every room's playbook. Save only with `brain_save_playbook(room, title, body, source)`, which keeps older versions.
- `brain_docs`: goals, priorities, notes, reviews.
- `planner_items`: the planner, private per user. Keys: `setup`, `day:<date>`, `plan:<id>`. Save with `planner_set(key, day, patch)`, which merges the patch into the row. Main goals are goals of the CEO Office in `brain_docs`; a checklist in a goal's text becomes its ideas on the map.
- `planner_items` also holds the daily flow: `work:<room>` (where you stopped, the link to the Claude project), `work:now` (running timer), `log:<date>` (seconds per room), `out:<monday>` (outreach counted by hand). Claude saves a stopping note through the connector with `brain_park(room, note)`.
- Personal numbers (income goal, weekly targets) are only in `planner_items`, key `setup`. This repository is public.
- `office_leads`: the people of the client pipeline, owner only. `history` keeps every stage change; the weekly counts come from it. Real names: never show it on `/office`.
- `office_visits`: the visitor book of `/office`: name, time, and the room if the link had one. Visitors can only add a line, through `office_visit(name, room)`, which cleans the name and stops at 300 visits an hour and 1,000 a day. Only the owner's login can read it (Menu > Visitors, or the computer in the CEO Office).
- `office_contacts`: visitors of `/office` who left an email or LinkedIn link in the Get in touch box, with the process they named. Written only through `office_contact(name, contact, process)` (30 an hour, 150 a day), read only by the owner: Clients page, Today and Menu > Visitors.
- `office_papers`: the documents, owner only. `kind` `text` is Markdown (a ```` ```chart ```` block with JSON draws a line chart), `page` is a whole HTML page shown in a closed frame. A change keeps the text before it in `previous`. Claude edits one through the connector with `update public.office_papers set body = replace(body, 'old', 'new') where slug = '...'`.
- `office_room_files`: one key per room for its locked files, read by the owner and by a hired person with `study` on in that room. Closing a login does not take back a key that was already read: pack the files again with a new key if that matters. Whoever has the key can read the files, so never print it in a commit, a page or a playbook.
- `todo_tasks`: the FMMM tasks. Here they can be added and marked done (with undo). Edit them on `/FMMM/tasks`. A project without its own category gets one (`todo_lists`) with its first task.

## Who sees what
`brain.js` asks who signed in and starts the right office. The pages only hide things; the database rules decide, so every new private table needs its own rule.

| Person | Page | Can read |
|---|---|---|
| Owner | `brain.js` | Everything in the office |
| Fatema | `MEMBER.partner` in `member.js` | Their own tasks, planner and goals (`brain_docs`, room `fatema`), the shared Dua e Kaamil and exercise tables, and how many tasks the owner finished today (`office_partner_done`, a number only). Other rooms open without their boards |
| A hired person | `MEMBER.hire` in `member.js` | Their own line in `office_members` and their own rows in `office_team_tasks`. They answer through `office_task_answer`, which can only change the state and the note |
| A hired person with `study` on | `study` in `member.js` | The above, plus the current playbook, the `brain_docs` and the locked files (`office_room_files`) of their one room, and the titles of the owner's tasks for it (`office_room_tasks`, room `gwadar` only so far). Every other room is locked, grey and without its name, except Murtaza's office, where they can only send a message. The CEO Office can never be read this way |
| Any other login, or none | sign in page | Nothing |

- `team.js` (Menu > Team) is where the owner adds a person, gives tasks and closes a login.
- The edge function `office-team` makes logins and codes. It checks that the caller is the owner. Nothing else can write to `office_members`.
- A new login starts with a code (`office_members.code_until`, 7 days). Their page asks for an own password first, and the rules give nothing until `office_code_used` has cleared it.
- `door.js` is the sign-in page: name or email first, then a password or a code. The edge function `office-door` answers before anyone is signed in. For a person in the Team with an email it sends a 10-digit code (10 minutes, 5 tries, one a minute, 5 an hour, 10 a day, all counted in `office_codes`). A right code becomes the password for one hour and `code_until` is set, so the normal first-time page follows. Everyone else, and everyone when the function is down, gets the password box.
- `office-door` sends through the owner's Gmail with the secret `GMAIL_APP_PASSWORD` (Supabase > Edge Functions > Secrets). Without it no email goes out and only codes from the Team window work. Emails never hold a link.
- Someone who studies a room sees one more named room, Murtaza's office. The only thing in it is a pop-up to write to the owner (`office_note_send`, 30 a day, into `office_notes`). They cannot read messages back. The owner reads them on Today and under Menu > Messages.
- A new table that a public page may read with `true` is also readable with a Team login. Add the rule `not office_is_hired()` if that matters.
- Closing a login takes effect at once, because the rules check `active` on every read.

## Add a project
1. Add a line to `rooms.js` with the next free `spot`.
2. Add its id to the `room` checks on tables `brain_playbooks` and `brain_docs`, and to the room list inside the function `brain_save_playbook`.
3. Add its id to the list in `playbook-prompt.md`.
   Also add it to the `room` check on `office_members` and to `ROOMS` in the edge function `office-team`, so a person can be hired into it. For task titles to show to someone who studies it, add its category names to `office_room_tasks`.
4. If visitors may see it, add the room to `demo/work.js` with work that is already public. Ask the owner before naming a new client there.

## Speed
- `/brain` runs the light office (`lite` in `scene.js`): you start in the CEO Office, rooms change with a cut, small people, no garden, city, plants or gadgets, fewer dots. `/office` never uses it, so check both after a change to `scene.js`.
- Everything uses one simple material (`K.mat`). Rich materials need large shaders, and some laptops took more than a minute to prepare them.
- Shaders are prepared in the background (`prepare`) while a photo of the gate (`assets/gate-*.jpg`) shows. After 4.5 seconds the reception opens anyway.
- The demo's arrival (`opt.arrive` in `scene.js`) starts when everything it needs is there, always plays to the end and has no skip. A bar shows the real progress. If loading fails or stands still, the visitor goes straight to the receptionist, and without the 3D files to the list of rooms.
- Standing still, only the people near you are drawn again (`keep`, `onTop`). A person is downloaded when you enter their room.
- Without a graphics chip (`SOFT`) the office is less sharp and changes rooms with a cut. `?full` turns that off for testing.
- `?speed` in the address shows a readout to screenshot: pictures a second, opening time and the graphics chip.
- Keep it to three buttons at most inside a room.

## Without 3D
- A browser can refuse 3D graphics (graphics acceleration off, a crashed driver, low memory). `scene.js` asks three times with less each time and then returns null. `brain.js` (`office`) shows `still.js` instead, which looks for 3D again after 2, 6 and 15 seconds and when you come back to the page, and has a "Try 3D again" button.
- When the graphics stop while the office is open, `lost` in `brain.js` builds it again in the same room. After three times in five minutes it stays with the pictures.
- The pictures come from the real rooms, with empty screens. When a room or the list of rooms changes, make them again with `assets/still/make.cjs`, turn them into `.webp`, join the `spots-*.json` files into `spots.json` (`size`, then per room the three shapes), and raise `V` in `still.js`.
- The offices of Fatema and hired people (`member.js`) still show plain room buttons without 3D. Do not give them these pictures: hired people may not see the other rooms.

## The computer of a room
Clicking the computer (or "Open the computer") opens `#p-<room>`. Its tabs are `TABS` in `hub.js`, with addresses like `#p-bbb.tasks`. In the CEO Office it opens Today. What stands on the monitor in the 3D room is `draw.computer`. `/office` keeps its old computers.

## Views
In `/brain`: all rooms → inside a room (`cur`) → a big screen (`view` in `brain.js`, `#today`, `#clients`, `#planner`, `#projects`, `#docs`, `#doc-<slug>`, `#p-<room>`, `#p-<room>.<tab>` or `#files-<room>` in the address, so the back button closes it) → a window on top (playbook, list). Escape goes one step back.
After changing a file, raise its `?v=` number in `index.html` and `demo/index.html`.
