# Brain

The 3D office at `/brain`, and the central map of every project. Sign in with the FMMM login.

This repository is public, so this folder holds code only. Playbooks, goals, priorities, notes and reviews live in Supabase and only the owner's account can read them. Never commit them here.

| File | What it is |
|---|---|
| `rooms.js` | One line per project: room name, place, colour, and which FMMM task categories show inside it |
| `scene.js` | The 3D world: gate, bot, people, rooms, camera |
| `brain.js` | Login check, room screens, files, playbook versions |
| `markdown.js`, `markdown.css` | Turns saved Markdown into safe, tidy HTML: tables, nested lists, checklists, links |
| `playbook-prompt.md` | The prompt to paste into other Claude projects. The page shows this same file |
| `vendor/` | three.js 0.188.0 (MIT), bundled with only the parts used |

## Data (Supabase)
- `brain_playbooks`: every version of every room's playbook. Save only with `brain_save_playbook(room, title, body, source)`, which keeps older versions.
- `brain_docs`: goals, priorities, notes, reviews.
- `todo_tasks`: the FMMM tasks, read only here. Edit them on `/FMMM/tasks`.

## Add a project
1. Add a line to `rooms.js` with the next free `spot`.
2. Add its id to the `room` checks on tables `brain_playbooks` and `brain_docs`, and to the room list inside the function `brain_save_playbook`.
3. Add its id to the list in `playbook-prompt.md`.
