# Brain

The 3D office at `/brain`, and the central map of every project. Sign in with the FMMM login.

This repository is public, so this folder holds code only. Playbooks, goals, priorities, notes and reviews live in Supabase and only the owner's account can read them. Never commit them here.

| File | What it is |
|---|---|
| `rooms.js` | One line per project: room name, place, colour, and which FMMM task categories show inside it |
| `demo/` | The visitor demo at `/office`: same page, own neutral room list and invented data in `demo/demo.js`, no database. Put no real client, task or person in it |
| `scene.js` | The 3D world: gate, city, sky by time of day (`SKY`), bot, people, rooms, the view inside a room (`buildShell`) and its live boards (`DRAW`), camera |
| `brain.js` | Login check, the day card, the round, the card inside a room, files, playbook versions, review drafts |
| `enhance-prompt.md` | A prompt to paste into Claude to improve this page further |
| `markdown.js`, `markdown.css` | Turns saved Markdown into safe, tidy HTML: tables, nested lists, checklists, links |
| `playbook-prompt.md` | The prompt to paste into other Claude projects. The page shows this same file |
| `vendor/` | three.js 0.188.0 (MIT), bundled with only the parts used |

## Data (Supabase)
- `brain_playbooks`: every version of every room's playbook. Save only with `brain_save_playbook(room, title, body, source)`, which keeps older versions.
- `brain_docs`: goals, priorities, notes, reviews.
- `todo_tasks`: the FMMM tasks. Here they can only be marked done (with undo). Add and edit them on `/FMMM/tasks`.

## Add a project
1. Add a line to `rooms.js` with the next free `spot`.
2. Add its id to the `room` checks on tables `brain_playbooks` and `brain_docs`, and to the room list inside the function `brain_save_playbook`.
3. Add its id to the list in `playbook-prompt.md`.
4. Add a matching room with a neutral name to `demo/demo.js`.

## Views
Overview (all rooms) → inside a room (`cur` is set, boards and labels open files) → the computer (all files, playbook). Escape goes one step back.
After changing a file, raise its `?v=` number in `index.html` and `demo/index.html`.
