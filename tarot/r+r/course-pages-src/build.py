#!/usr/bin/env python3
"""Builds the R+R course pages (one self-contained HTML block each) for Heidi's Wix site.
Usage: python3 build.py   -> ../rr-intro/index.html and ../regulation/index.html
Each output is the preview page. For Wix, paste it without the "robots" line.
Format follows the live PTS course pages; colours, strips and drawings follow /r+r/course1."""
import html, json, pathlib

SITE = "https://www.tarottimeswithheidi.ca"
M = "https://static.wixstatic.com/media/"
SHAKE = M + "b8c7c9_490412eacffe459fab2fc1813cbd0c01~mv2.png"
HEART = M + "b8c7c9_d1d55a0f83834c74aa7b604d49642db2~mv2.png"
HANDS = M + "b8c7c9_6c9834cb1ed74266accfb3ac0582a31e~mv2.png"
WAVE = M + "b8c7c9_0a2ccedd9ccd4cf49088858a30271b98~mv2.png"
CALL = SITE + "/service-page/discovery-meeting-with-heidi"
PROGRAM = SITE + "/relationships-and-regulation"
e = html.escape
HERE = pathlib.Path(__file__).parent
CSS = (HERE / "page.css").read_text()
JS = (HERE / "page.js").read_text()

COURSES = ["R+R intro", "regulation", "understanding attachment", "unlearning the drama triangle",
  "anxious to secure", "avoidant to secure", "disordered to secure", "deeper secure attachment",
  "why relationships end", "red flags", "relationships group", "pro-social skills",
  "top problems in relationships", "dysregulated to regulated relationships",
  "closing the container", "triangle of disempowerment"]
LINKS = {"R+R intro": "/rr-intro", "regulation": "/regulation"}

def btn(label, url, cls="btn-buy"):
    return f'<a class="btn {cls}" href="{url}" target="_top">{e(label)}</a>'

def roadmap(current):
    out = []
    for i, c in enumerate(COURSES):
        n = f"{i:02d}"
        if c == current:
            out.append(f'<li class="here" aria-current="page"><small>{n}</small> {e(c)}</li>')
        elif c in LINKS:
            out.append(f'<li><a href="{SITE}{LINKS[c]}" target="_top"><small>{n}</small> {e(c)}</a></li>')
        else:
            out.append(f'<li><small>{n}</small> {e(c)}</li>')
    return '<ol class="road" aria-label="Courses in the program">' + "".join(out) + "</ol>"

def tabs(units):
    t = "".join(f'<button type="button" role="tab" id="tab-{i}" aria-controls="panel-{i}" aria-selected="{"true" if i==0 else "false"}" tabindex="{0 if i==0 else -1}"><small>Unit {i+1}</small><span>{e(u)}</span></button>'
                for i, (u, _) in enumerate(units))
    p = "".join(f'<div role="tabpanel" id="panel-{i}" aria-labelledby="tab-{i}" class="panel{"" if i==0 else " off"}"><h3>Unit {i+1}: {e(u)}</h3><ol class="lessons{" two" if len(ls)>4 else ""}">' +
                "".join(f"<li>{e(l)}</li>" for l in ls) + "</ol></div>" for i, (u, ls) in enumerate(units))
    return f'<div class="tabs" role="tablist" aria-label="units" style="--n:{len(units)}">{t}</div><div class="panels">{p}</div>'

def ticks(items): return '<ul class="ticks">' + "".join(f"<li>{e(i)}</li>" for i in items) + "</ul>"

STAR = '<svg class="star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.7 6 6.5.6-4.9 4.3 1.5 6.4L12 16.8l-5.8 3.3 1.5-6.4-4.9-4.3 6.5-.6z" stroke-linejoin="round"/></svg>'
def reasons(items):
    return '<ul class="reasons">' + "".join(f'<li><button type="button" class="reason" aria-pressed="false">{STAR}<span><b>{e(a)}</b><span class="why">{e(b)}</span></span></button></li>' for a, b in items) + "</ul>"

def facts(fs): return '<ul class="facts">' + "".join(f"<li><strong>{e(a)}</strong><span>{e(b)}</span></li>" for a, b in fs) + "</ul>"

def pola(img, w, h, cls=""): return f'<figure class="pola {cls}" aria-hidden="true"><img src="{img}" alt="" width="{w}" height="{h}"></figure>'

def leaf(sid, n, title, body):
    return f'<section class="leaf" id="{sid}" aria-labelledby="h-{sid}"><h2 id="h-{sid}"><span class="u">{e(title)}</span></h2>{body}<span class="pg" aria-hidden="true">{n}</span></section>'

BAND = f'<section class="callband" aria-label="Discovery call">{btn("book your free discovery call with heidi", CALL, "btn-call")}</section>'

TUTORING = """<p>Online learning, with a more personal way in, so you're not just left figuring everything out on your own.</p>
<ol class="loop"><li><b>you bring a question</b><span>about a lesson, something that isn't landing, or an exercise you're working through.</span></li>
<li><b>we talk it through</b><span>you get personalized support, and the session is recorded.</span></li>
<li><b>the course grows</b><span>the recording goes under that video, so other students learn from your question.</span></li></ol>
<p>If you'd prefer a private, non-recorded session, you can always book a separate 1:1 session.</p>"""

def tier(name, price, desc, label, url, badge=""):
    b = f'<span class="badge">{e(badge)}</span>' if badge else '<span class="badge empty">&nbsp;</span>'
    return f'<article class="tier">{b}<h3>{e(name)}</h3><p class="price">{e(price)}</p><p class="desc">{e(desc)}</p>{btn(label, url)}</article>'

def page(p):
    rail = "".join(f'<li><a href="#{sid}" data-i="{i}" class="c{i%3}">{e(lbl)}</a></li>' for i, (sid, lbl) in enumerate(p["rail"]))
    cover = f"""<section class="cover" aria-labelledby="h-title"><div><h1 id="h-title"><span class="strip">{e(p["title"])}</span></h1>
<p class="sub"><span class="strip">{e(p["sub"])}</span></p><ul class="meta">{"".join(f"<li>{e(m)}</li>" for m in p["meta"])}</ul></div>
<div class="art" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fbf9f6"/><circle cx="50" cy="50" r="46" fill="none" stroke="#0e2523" stroke-width=".9" stroke-dasharray=".2 3" stroke-linecap="round"/></svg><img src="{p["art"][0]}" alt="" width="{p["art"][1]}" height="{p["art"][2]}"></div></section>"""
    get = f'<section class="pricing" id="get" aria-labelledby="h-get"><div class="sheet"><h2 id="h-get">{e(p["get"]["h"])}</h2><div class="tiers n{len(p["get"]["tiers"])}">' + "".join(tier(*t) for t in p["get"]["tiers"]) + f'</div><p class="gst">{e(p["get"]["fine"])}</p></div></section>'
    body = f'<a class="skip" href="#main">skip to content</a><main id="main">{cover}<nav class="rail" aria-label="On this page"><ul style="--n:{len(p["rail"])}">{rail}</ul></nav>{p["body"]}{get}{BAND}</main>'
    ids = json.dumps(p["anchors"])
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{e(p["doc"])}</title><meta name="description" content="{e(p["desc"])}">
<style>
{CSS}</style></head><body>{body}
<script>
var PAGE={json.dumps(SITE + p["path"])},IDS={ids};
{JS}</script></body></html>
"""

REG_UNITS = [
 ("Welcome to Regulation", ["Welcome to the Regulation Course", "This Course Is for You If..."]),
 ("Understanding Regulation", ["Understanding Your Nervous System & Regulation", "Understanding Triggers, Activation, and Dysregulation", "Understanding Your Window (Zone) of Tolerance", "Responding vs. Reacting: Why It Matters to Pause When Dysregulated", "Thinking vs. Feeling: Two Systems, One Integrated Self", "Integrating What You've Learned"]),
 ("Triggers + Your Growth Edge", ["Triggers, Patterns & Your Growth Edge", "Understanding Your Triggers: What Happens, Why It Happens, and What You Can Do", "Projection: Understanding Your Assumptions, Discernment & Judgment", "Personal Responsibility, Projection, and Repair", "Practising Personal Responsibility, Projection, and Repair", "Cultivating Curiosity: Staying Open to Yourself and Others", "Understanding Trauma, PTSD, and C-PTSD", "Understanding C-PTSD, Diagnosis, and Medication", "Leaning Into Your Growth Edge", "Integration Practice: Working With Your Growth Edge", "Integrating What You've Learned"]),
 ("Attachment", ["Understanding Attachment + Childhood Imprints", "Childhood Imprints and Attachment Wounds", "Secure Attachment", "Anxious/Preoccupied Attachment", "Avoidant/Dismissive Attachment", "Disorganized/Fearful-Avoidant Attachment", "Bringing the Attachment Work Together"]),
 ("Secure Attachment in Practice", ["Continuing the Journey Toward Secure Attachment", "Reparenting and Attachment", "Secure Attachment in Practice"]),
 ("Where to Go From Here", ["Available Programs", "Where to Go From Here", "Closing the Regulation Course"]),
]
INTRO_UNITS = [
 ("Welcome to R+R", ["Welcome to the Relationships + Regulation Program!", "This Program Is for You If...", "Moving Through the Program", "What I'm Asking From You", "Free Tutoring: Bringing the Material Into Your Actual Life"]),
 ("How We Learn Together", ["Before We Go Deeper: Sovereignty + Relationships", "How I Want Us to Learn Together", "Sovereignty + Self-Knowing", "Sovereignty + Interdependence", "Belonging to Yourself While Belonging With Others", "Responsibility, Context + Choice in Relationships", "Taking Sovereignty With You"]),
 ("Support Around the Work", ["Putting Support Around the Work", "Your Trigger Journal: Learning to Notice Yourself Over Time", "Choosing Your Support People: Who You Bring Different Parts of Yourself To", "Needing Support When Everybody Still Gets to Have Choices", "Closing This Section: Your Support Around the Work"]),
 ("Getting Oriented", ["Getting Oriented to the Relationships + Regulation Program", "What You've Actually Signed Up For", "How the Relationships + Regulation Program Is Built", "How to Move Through the Relationships + Regulation Program", "What This Program Can and Can't Hold", "You Have What You Need to Keep Going"]),
 ("The Bigger Map", ["The Bigger Map: Where Relationships + Regulation Fits", "Psychic Training School: Where the Psychic and Spiritual Work Lives", "Private Work With Me: Different Containers Have Different Jobs", "You Don't Need Everything I Offer", "We're Ready to Begin"]),
]

LIVING = "<p>This is a living program. Courses are added as they're developed, and Free Tutoring videos keep growing under the lessons.</p>"
CARE = "<p class=\"aside\"><strong>Taught with care:</strong> trauma-informed, attachment-based, regulation-based, neurodivergent-affirming, grounded in real relational experience, and taught through a Culturally Responsive Social Justice lens.</p>"
SEE = f'<p><a href="{PROGRAM}" target="_top">see the whole program</a></p>'
ANCH = ["start", "program", "inside", "foryou", "tutoring", "get"]

INTRO = dict(
 slug="rr-intro", path="/rr-intro", title="r+r intro", sub="start here before you begin relationships + regulation",
 doc="R+R Intro", desc="Start here before you begin the Relationships + Regulation program: how to use the material, what support is available, and what to expect.",
 meta=["8.58 hours of video", "206-page workbook", "Free Tutoring", "free with any R+R course"], art=(SHAKE, 231, 231), anchors=["comp-my7gqsui","comp-my7gqsur","comp-my7gqsuw","comp-my7gqsv3","comp-my7gqsv7","comp-my7gzgai"],
 rail=[("start", "start here"), ("program", "relationships + regulation"), ("inside", "what's inside"), ("foryou", "this course is for you if..."), ("tutoring", "free tutoring"), ("get", "how do i get the intro?")],
 body=leaf("start", 1, "start here before you begin", """<p>Most people who get this Intro course will be taking the entire Relationships + Regulation program, but some people will be here because they're taking one individual course. <strong>Everybody gets the Intro course either way.</strong></p>
<p>There are things I want you to know about how I teach, how to use the material, what support is available, and what you can expect before we get into whichever course you're taking. This is a program about relationships, but we're obviously going to have to talk about you if we're going to talk about your relationships.</p>""" +
   facts([("8.58 hours", "of orientation, in short videos"), ("5 units", "28 lessons, in order"), ("206-page", "workbook, plus your Trigger Journal"), ("free", "with any R+R course")]) +
   f'<p class="cta">{btn("free with any r+r course", PROGRAM)}</p><div class="polas">{pola(HEART,219,207,"p1")}{pola(SHAKE,231,231,"p2")}{pola(HANDS,150,150,"p3")}</div>')
  + leaf("program", 2, "relationships + regulation", "<p>A collection of online courses designed to help you better understand your relational patterns, emotional responses, and attachment dynamics. The Intro is where everybody starts.</p>" + roadmap("R+R intro") + LIVING + SEE)
  + BAND
  + leaf("inside", 3, "what's inside", "<p>During this Intro, we're going to go over things like:</p>" + ticks(["How to use the course material", "Your workbook and Trigger Journal", "Free Tutoring", "The Support Group", "What I'm expecting from you", "What you can expect from me", "How to ask for help when you need it", "Accessibility, learning needs, and adapting the material", "Pacing yourself through a large amount of personal-development work", "What is in the program and why it's organized this way"]) + tabs(INTRO_UNITS) + CARE +
    "<p class=\"aside\"><strong>Once is enough:</strong> once you've gone through the Intro, you've done it. If you're here for one course now and come back later for the whole program, you don't need to do all of this again.</p>")
  + leaf("foryou", 4, "this course is for you if...", "<p>This course is designed for people who are ready to look more closely at themselves in relationship—not just what is happening to them, but how they are participating in the patterns they experience. Star as many as you feel drawn to.</p>" + reasons([
    ("You've been feeling a pull to go deeper in your relationships","Not just staying at the surface level, but wanting more honesty, depth, and emotional connection"),
    ("You've been curious about your own attachment style","And want to understand how it formed, how it shows up, and how it influences your relational patterns"),
    ("You want to understand how your attachment style impacts your relationships","Including how you respond to conflict, distance, intimacy, and uncertainty"),
    ("There is a desire to take more personal responsibility for how you show up in relationships","Not from a place of blame, but from a place of ownership, growth, and agency"),
    ("You are willing to look at your shadow","And explore the role it plays in repeating patterns, narratives, and experiences—especially the ones that are painful or limiting"),
    ("You want to bring more awareness, sensitivity, and consideration into your relationships","Becoming more attuned to both yourself and others"),
    ("You feel a pull to understand complex relational dynamics","And want language and frameworks to make sense of patterns that feel confusing or overwhelming"),
    ("You want more consciousness in your life and in your relationships","Which creates more freedom, more awareness, and more choice in how you respond"),
    ("You are interested in understanding your nervous system","And the role it plays in triggers, reactions, emotional regulation, and connection"),
    ("You want more intimacy in your life","Not just proximity to others, but deeper emotional closeness, safety, and authenticity"),
    ("You want more positive and grounded interactions","With less reactivity, less confusion, and more clarity in communication"),
    ("You are tired of limiting beliefs","And are ready to question the internal narratives that shape how you see yourself and others"),
    ("It feels exhausting to be triggered so often","And you're ready to understand what's happening in those moments—and how to move through them differently")]) + '<p class="starred" aria-live="polite">nothing starred yet. pick at least one to guide you.</p>')
  + leaf("tutoring", 5, "free tutoring is an exchange", TUTORING),
 get=dict(h="how do i get the intro?", tiers=[("r+r intro", "free", "included with the Relationships + Regulation program, or any individual course you take from the program", "explore the program", PROGRAM)],
   fine="This course isn't about becoming perfect or never getting triggered again. It's about becoming more aware, more regulated, more accountable, and more intentional."))

REG = dict(
 slug="regulation", path="/regulation", title="regulation", sub="build a better relationship with your nervous system",
 doc="Regulation", desc="The first course in the Relationships + Regulation program: your nervous system, triggers, projections, your growth edge and attachment.",
 meta=["11.51 hours of video", "296-page workbook", "Free Tutoring", "learn at your own pace"], art=(HEART, 219, 207), anchors=["comp-my7hc5rv","comp-my7hc5ry","comp-my7hc5s1","comp-my7hc5s3","comp-my7hc5s5","comp-my7hc5s62"],
 rail=[("start", "welcome to regulation"), ("program", "relationships + regulation"), ("inside", "what's inside"), ("foryou", "this course is for you if..."), ("tutoring", "free tutoring"), ("get", "how do i get the course?")],
 body=leaf("start", 1, "welcome to regulation", """<p>At its core, this course is about helping you build a better relationship with your nervous system. We're going to look at what happens when you're regulated, what happens when you become dysregulated, and how your nervous system can influence your emotions, thoughts, reactions, relationships, and the stories you tell yourself about what's happening around you.</p>
<p><strong>This isn't about learning how to be calm all the time.</strong> Regulation doesn't mean never getting angry, sad, anxious, overwhelmed, triggered, or uncomfortable. It's about developing more awareness of what's happening inside you and gradually building more capacity and choice around what you do next.</p>""" +
   facts([("11.51 hours", "of video lessons"), ("6 units", "32 lessons that build on each other"), ("296-page", "workbook, plus your Trigger Journal"), ("self-paced", "go at a pace that actually works for you")]) +
   f'<p class="cta">{btn("begin with regulation", PROGRAM)}</p><div class="polas">{pola(HANDS,150,150,"p1")}{pola(HEART,219,207,"p2")}{pola(SHAKE,231,231,"p3")}</div>')
  + leaf("program", 2, "relationships + regulation", "<p>This Regulation course lays the groundwork for the relationship-focused courses that follow throughout the Relationships + Regulation program. We're beginning with your nervous system because understanding your own responses gives you an important foundation for exploring the more complex relational work ahead.</p>" + roadmap("regulation") + LIVING + SEE)
  + BAND
  + leaf("inside", 3, "what's inside", "<p>Throughout the course, we're going to explore:</p>" + ticks(["Regulation and dysregulation", "Your window of tolerance and growth edge", "Triggers and projections", "Trauma, PTSD, and C-PTSD", "Childhood imprints and how earlier experiences can continue showing up in adulthood", "Attachment wounds and the four main attachment patterns", "Reparenting and beginning to meet yourself differently", "Moving toward secure attachment", "What it looks like to continue practising and integrating secure attachment in real life"]) + tabs(REG_UNITS) +
    "<p class=\"aside\"><strong>Practice, not perfection:</strong> you don't need to move through this course perfectly, and you definitely don't need to become perfectly regulated by the end of it. I want you to become more conscious of what's happening inside you and how you respond to it.</p>" + CARE)
  + leaf("foryou", 4, "this course is for you if...", "<p>This course is for people who want to better understand their nervous system—what happens when they become overwhelmed, why they respond the way they do, and how they can begin responding with greater awareness, regulation, and self-compassion. Star as many as you feel drawn to.</p>" + reasons([
    ("You've been feeling overwhelmed or emotionally exhausted","You want to feel more grounded and present in your everyday life rather than constantly stressed, rushed, emotionally disconnected, or overwhelmed by what's happening around you."),
    ("You're curious about your nervous system","You want to understand how stress, trauma, and past experiences influence your thoughts, emotions, behaviours, and reactions, including the difference between regulation and dysregulation."),
    ("You're tired of feeling triggered or getting caught in familiar patterns","You recognize patterns such as anxiety, people-pleasing, perfectionism, shutting down, overthinking, emotional overwhelm, or avoiding difficult emotions, and you want to understand what's happening underneath them."),
    ("You want to understand your window of tolerance","You want to recognize when you're moving outside your window of tolerance, understand how your capacity changes, and learn what helps you return to regulation."),
    ("You want to respond instead of react","You want to create more space between what you feel and what you do next, make intentional choices, and take responsibility for your responses without taking responsibility for what belongs to someone else."),
    ("You want a stronger relationship with yourself and your emotions","You want to better understand your feelings and needs, express yourself more clearly, and approach your struggles with curiosity and compassion rather than criticism or shame."),
    ("You want healthier, more connected relationships","You want to understand how your nervous system influences communication, conflict, boundaries, trust, and intimacy while recognizing that healthy relationships also require mutual respect, consent, and safety."),
    ("You're ready to work with your growth edge and build resilience","You want to develop more capacity for manageable discomfort, recognize when you need to slow down, and recover more effectively after periods of stress or dysregulation."),
    ("You want practical tools, not just theory","You want regulation practices and reflective exercises that help you apply what you're learning to situations in your actual life."),
    ("You're willing to explore yourself honestly","You're open to questioning assumptions, recognizing patterns, and taking responsibility where appropriate, even when what you discover challenges how you've understood yourself or your experiences.")]) + '<p class="starred" aria-live="polite">nothing starred yet. pick at least one to guide you.</p>')
  + leaf("tutoring", 5, "free tutoring is an exchange", TUTORING),
 get=dict(h="how do i get the course?", tiers=[("part of r+r", "included", "Regulation comes with the Relationships + Regulation program, together with the free R+R Intro, the workbook and Free Tutoring", "explore the program", PROGRAM)],
   fine="This program is spiritual in nature and is not a replacement for medical or mental health care."))

if __name__ == "__main__":
    for p in (INTRO, REG):
        out = page(p)
        target = HERE.parent / p["slug"]
        target.mkdir(exist_ok=True)
        (target / "index.html").write_text(out)
        print(p["slug"], len(out))
