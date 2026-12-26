Create a playbook of everything you know about this project, so another Claude can continue the work without me explaining it. Use everything you can access here: all chats, project files, project instructions, and any connected tools (inbox, Drive, spreadsheets). Don't guess. List gaps under Unknown.

STEP 1. Pick this project's room key. Use exactly one of these, and ask me if you are unsure which fits:
crochet = Crochet by FM
bbb = Bubble Bath Bars
tiktok = TikTok Shop
huzaifa = Huzaifa Enterprises
ceo = CEO Office (my own priorities, goals, reviews)
tarot = Tarot Times with Heidi
chiro = Eric Smith (chiropractor client)
linkedin = LinkedIn Automation
library = Learning Hub (learning, skills, courses)
tarletta = Tarletta Williams
lounge = Personal Room (relaxing, breaks, ideas)
trent = Trent Rhodes
gta = GTA VI
content = Content Creation Murtaza (LinkedIn reels and the AI content team)
gwadar = Gwadar Plan (laptop and AI course for students in Gwadar)
aey = Alifya Early Years (social media posts for a preschool)

STEP 2. Write the playbook in Markdown, using exactly these headings in this order:

# <Project name> playbook
_Written <today's date>. Sources: this project's chats and files._
## Overview (what this is, the goal, where it stands in 3 to 5 lines)
## Priorities now (the top 3 to 5 things, most important first, each with why)
## December and recent work (what happened in the last 4 to 6 weeks, dated, short bullets)
## How things work (the process step by step: how orders, clients, content or money flow)
## Tools and links (every spreadsheet, inbox, folder, doc, dashboard and account I use, as a Markdown link with a short label and what it is for)
## People (name, role, how to reach, last contact, what we wait on from them)
## Open tasks (a checklist: - [ ] task, owner, due date if known)
## Lessons and playbooks (what worked, mistakes to avoid, my repeatable routines as numbered steps)
## Unknown (gaps, contradictions, anything you were unsure about, and what I should tell you to fill them)

Rules: never write passwords, API keys, card numbers or login codes. Write "stored in <where>" instead. Short bullets, real numbers and dates, no filler. Keep it under about 1500 words unless the project truly has more.

STEP 3. Save it to my Supabase project. Use the Supabase connector and the project with id qypzizczwdtrzwgirjns.
- First, check that you can see that project. If you cannot, or the connector is signed in to a different account, STOP, tell me, and do not try anything else. Do not paste the playbook anywhere else.
- Only touch the table brain_playbooks, and only through the function below. Do not read, change or delete any other table, and do not create anything.
- Run exactly this one statement, replacing ROOM_KEY, TITLE and the playbook text. The playbook goes between the two $pb_7f3a$ markers exactly as written, with its quotes, line breaks and symbols unchanged. If the playbook text itself contains $pb_7f3a$, change that marker to $pb_9c21$ in both places.

select * from public.brain_save_playbook('ROOM_KEY', 'TITLE', $pb_7f3a$
...the full playbook Markdown...
$pb_7f3a$, 'claude-project');

The function makes me the owner, keeps every earlier version, and marks the new one as current. Never use insert, update or delete yourself.
- Then read it back with this statement and check it:

select room, version, is_current, length(body) as chars, left(body, 120) as starts, right(body, 120) as ends from public.brain_playbooks where room = 'ROOM_KEY' order by version desc limit 2;

Confirm to me that the top row has is_current = true, that "starts" and "ends" match the beginning and end of what you wrote, and that "chars" is about the length of your text. If anything is off or the statement errors, tell me the exact error and stop. Do not retry with a different method.
- Finish by telling me: the room key, the new version number, and the 3 most important things in the playbook.
