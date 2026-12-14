// The sign-up form. The download appears once the details are saved.
const form = document.getElementById("lead-form");
const message = document.getElementById("form-message");
const download = document.getElementById("download");
const countrySelect = document.getElementById("country");
const { supabaseUrl, supabaseKey } = window.PAGER_CONFIG;

// ----- country codes --------------------------------------------------------

function countryName(code) {
  const extra = { AC: "Ascension Island", TA: "Tristan da Cunha", XK: "Kosovo" };
  if (extra[code]) return extra[code];
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code);
  } catch (error) {
    return code;
  }
}

// Guess where the visitor is, so most people don't have to scroll the list.
function guessCountry() {
  const zones = {
    "Asia/Karachi": "PK", "Asia/Kolkata": "IN", "Asia/Calcutta": "IN", "Asia/Dubai": "AE",
    "Asia/Riyadh": "SA", "Asia/Dhaka": "BD", "Europe/London": "GB",
  };
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (zones[zone]) return zones[zone];
  const region = (navigator.language || "").split("-")[1];
  return region ? region.toUpperCase() : "";
}

const countries = window.PHONE_CODES
  .map(([code, dial]) => ({ code, dial, name: countryName(code) }))
  .sort((a, b) => a.name.localeCompare(b.name));
for (const { code, dial, name } of countries) {
  const option = new Option(`${name} (+${dial})`, code);
  option.dataset.dial = dial;
  countrySelect.add(option);
}
countrySelect.value = guessCountry();
if (countrySelect.selectedIndex < 0) countrySelect.value = "";

// The closed box only needs room for the flag letters and the number.
const shortCode = document.getElementById("dial");
function showDial() {
  const option = countrySelect.selectedOptions[0];
  shortCode.textContent = option && option.value ? `${option.value} +${option.dataset.dial}` : "Code";
}
countrySelect.addEventListener("change", showDial);
showDial();

// ----- the form ---------------------------------------------------------------

function phoneNumber(typed, dial) {
  let digits = typed.replace(/[\s().-]/g, "");
  if (digits.startsWith(`+${dial}`)) digits = digits.slice(dial.length + 1);
  else if (digits.startsWith(`00${dial}`)) digits = digits.slice(dial.length + 2);
  else digits = digits.replace(/^0+/, ""); // 0300... becomes 300...
  return /^\d{4,14}$/.test(digits) && dial.length + digits.length <= 15 ? digits : "";
}

function readLead() {
  const data = new FormData(form);
  const text = (key) => String(data.get(key) || "").trim();
  const option = countrySelect.selectedOptions[0];
  const dial = option && option.value ? option.dataset.dial : "";
  const digits = dial ? phoneNumber(text("phone"), dial) : "";
  return {
    name: text("name"),
    email: text("email") || null,
    country: digits ? countrySelect.value : null,
    phone: digits ? `+${dial} ${digits}` : null,
    role: text("role"),
    company_name: text("company_name") || null,
    company_website: text("company_website") || null,
    consent: data.get("consent") === "on",
    source: (location.search || document.referrer || "").slice(0, 300) || null,
  };
}

// Returns [field id, what to do] for the first problem, or null.
// Email or phone is enough, but whatever is typed has to be right.
function problem(lead) {
  const typedPhone = document.getElementById("phone").value.trim();
  if (!lead.role) return ["role", "Pick the role that fits you best."];
  if (!lead.name) return ["name", "Type your name."];
  if (lead.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email)) return ["email", "Type your email, like you@company.com."];
  if (typedPhone && !lead.country) {
    return countrySelect.value ? ["phone", "Type your phone number, using digits only."] : ["country", "Pick your country code."];
  }
  if (!lead.email && !lead.phone) return ["email", "Add your email or your phone number."];
  if (lead.company_website && !/^\S+\.\S{2,}$/.test(lead.company_website)) {
    return ["website", "Type a website like yourcompany.com, or leave it empty."];
  }
  return null;
}

// ----- what happened: half-filled forms and download clicks ----------------------

// A random id for this browser tab, so one visitor's steps line up.
const visitor = (() => {
  try {
    let id = sessionStorage.getItem("hb-visitor");
    if (!id) sessionStorage.setItem("hb-visitor", (id = crypto.randomUUID()));
    return id;
  } catch (error) {
    return crypto.randomUUID();
  }
})();

// Never gets in the visitor's way: a failed record is only logged.
function track(event, details = {}) {
  const source = (location.search || document.referrer || "").slice(0, 300) || null;
  fetch(`${supabaseUrl}/rest/v1/hollerback_events`, {
    method: "POST",
    keepalive: true, // still sends if the click leaves the page
    headers: { apikey: supabaseKey, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ visitor, event, source, ...details }),
  }).catch((error) => console.warn(error));
}

// One visit per tab, so a refresh isn't counted twice.
try {
  if (!sessionStorage.getItem("hb-viewed")) {
    sessionStorage.setItem("hb-viewed", "1");
    track("viewed");
  }
} catch (error) {
  track("viewed");
}

// ----- the quiz: one question at a time -----------------------------------------

const quiz = (() => {
  const steps = [...form.querySelectorAll(".q")];
  const count = document.getElementById("quiz-count");
  const fill = document.getElementById("quiz-fill");
  const back = document.getElementById("quiz-back");
  const nextButton = document.getElementById("quiz-next");
  const submit = document.getElementById("quiz-submit");
  const roleSelect = document.getElementById("role");
  const chips = document.getElementById("role-chips");
  const api = { step: 0, last: steps.length - 1 };

  // Role answers become big buttons. The hidden select still holds the value.
  for (const option of [...roleSelect.options].filter((o) => o.value || o.text !== "Choose one")) {
    if (!option.text || option.text === "Choose one") continue;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = option.text;
    chip.setAttribute("aria-pressed", "false");
    chip.addEventListener("click", () => {
      roleSelect.value = option.text;
      for (const c of chips.children) c.setAttribute("aria-pressed", String(c === chip));
      message.textContent = "";
      setTimeout(() => api.next(), 180);
    });
    chips.append(chip);
  }

  api.stepOf = (field) => Math.max(0, steps.findIndex((s) => s.contains(field)));

  api.show = (index) => {
    api.step = index;
    steps.forEach((s, i) => { s.hidden = i !== index; });
    count.textContent = `Question ${index + 1} of ${steps.length}`;
    fill.style.width = `${((index + 1) / steps.length) * 100}%`;
    back.hidden = index === 0;
    nextButton.hidden = index === api.last || index === 0; // question 1 moves on when a button is tapped
    submit.hidden = index !== api.last;
    const first = steps[index].querySelector("input:not([tabindex])");
    if (first && index > 0) first.focus();
  };

  api.next = () => {
    message.textContent = "";
    for (const field of form.querySelectorAll("[aria-invalid]")) field.removeAttribute("aria-invalid");
    // problem() reports the first issue in form order; only stop for this step's.
    const found = problem(readLead());
    const bad = found && api.stepOf(document.getElementById(found[0])) === api.step ? found : null;
    if (bad) {
      const field = document.getElementById(bad[0]);
      field.setAttribute("aria-invalid", "true");
      if (!field.hidden) field.focus();
      message.textContent = bad[1];
      return;
    }
    const lead = readLead();
    if (api.step === 0) track("answered_role", { role: lead.role });
    if (api.step === 1) track("answered_contact", { role: lead.role, name: lead.name, email: lead.email, phone: lead.phone });
    if (api.step < api.last) api.show(api.step + 1);
  };

  nextButton.addEventListener("click", api.next);
  back.addEventListener("click", () => { message.textContent = ""; api.show(api.step - 1); });
  api.show(0);
  return api;
})();

async function save(lead) {
  const response = await fetch(`${supabaseUrl}/rest/v1/hollerback_leads`, {
    method: "POST",
    headers: { apikey: supabaseKey, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(lead),
  });
  if (!response.ok) throw new Error(`Save failed: ${response.status}`);
}

function showDownload() {
  form.hidden = true;
  const warn = document.querySelector(".warn");
  if (warn) warn.hidden = true; // the download card repeats these steps
  download.hidden = false;
  const site = new URL("/hollerback", location.origin).href;
  const mac = /Mac/i.test(navigator.platform || navigator.userAgent);
  pickSystem(mac ? "mac" : "windows");
  // A download is no use on a phone: help them get the page to their computer.
  if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
    document.getElementById("on-phone").hidden = false;
    document.getElementById("page-link").textContent = site;
    document.getElementById("mail-link").href =
      `mailto:?subject=${encodeURIComponent("Install Hollerback on my computer")}&body=${encodeURIComponent(site)}`;
  }
  document.getElementById("mac-command").textContent = `curl -fsSL ${site}/mac.sh | bash`;
  document.getElementById("prompt").textContent =
    `Download ${site}/downloads/hollerback-skill.zip, unzip it into the .claude/skills folder in my home folder, then use the setup-hollerback skill to set up Hollerback, including opening each of my Chrome profiles so I can add the browser extension. Ask me only which profiles to use, then do everything in one go and give me one summary at the end.`;
  download.focus();
}

function pickSystem(system) {
  for (const button of download.querySelectorAll("[data-system]")) {
    button.setAttribute("aria-pressed", String(button.dataset.system === system));
  }
  for (const panel of download.querySelectorAll("[data-panel]")) {
    panel.hidden = panel.dataset.panel !== system;
  }
}

for (const button of download.querySelectorAll("[data-system]")) {
  button.addEventListener("click", () => pickSystem(button.dataset.system));
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";
  for (const field of form.querySelectorAll("[aria-invalid]")) field.removeAttribute("aria-invalid");

  // Enter on a middle question means "next", not "send".
  if (quiz.step < quiz.last) return quiz.next();

  const lead = readLead();
  const found = problem(lead);
  if (found) {
    const field = document.getElementById(found[0]);
    quiz.show(quiz.stepOf(field));
    field.setAttribute("aria-invalid", "true");
    if (!field.hidden) field.focus();
    message.textContent = found[1];
    return;
  }
  if (new FormData(form).get("fax")) return showDownload(); // a bot: save nothing

  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  try {
    await save(lead);
    track("submitted", { role: lead.role, name: lead.name, email: lead.email, phone: lead.phone });
    showDownload();
    showSpots();
  } catch (error) {
    console.warn(error);
    message.textContent = "That didn't send. Check your internet and press the button again.";
  } finally {
    button.disabled = false;
  }
});

for (const button of document.querySelectorAll("[data-copy]")) {
  button.addEventListener("click", async () => {
    track(button.dataset.copy === "prompt" ? "copied_claude_code" : "copied_mac_line");
    const source = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(source.textContent);
      button.textContent = "Copied";
    } catch (error) {
      getSelection().selectAllChildren(source);
      button.textContent = "Now press copy on your keyboard";
    }
  });
}

// Tap the bot and it does a flip.
const bot = document.getElementById("bot");
bot.addEventListener("click", () => bot.classList.add("flip"));
bot.addEventListener("animationend", (event) => {
  if (event.animationName === "bot-flip") bot.classList.remove("flip");
});

// ----- founding spots: the real number of sign-ups ---------------------------

const FOUNDING = 100;

async function showSpots() {
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/hollerback_signups`, {
      method: "POST",
      headers: { apikey: supabaseKey, "Content-Type": "application/json" },
      body: "{}",
    });
    if (!response.ok) return;
    const joined = Number(await response.json());
    if (!Number.isFinite(joined)) return;
    const left = Math.max(0, FOUNDING - joined);
    const text = left ? `${left} of ${FOUNDING} founding spots left` : "Founding spots are full. Still free!";
    for (const el of document.querySelectorAll("[data-spots-text]")) el.textContent = text;
    for (const el of document.querySelectorAll("[data-spots]")) el.hidden = false;
    for (const el of document.querySelectorAll("[data-joined]")) {
      if (joined >= 10) { el.textContent = `${joined} people have joined`; el.hidden = false; }
    }
    for (const el of document.querySelectorAll("[data-spots-bar]")) {
      el.style.width = `${Math.max(3, Math.min(100, (joined / FOUNDING) * 100))}%`;
    }
  } catch (error) {
    console.warn(error); // no number is better than a made-up one
  }
}
showSpots();

// ----- the time calculator ----------------------------------------------------

const tasks = document.getElementById("tasks");
const wait = document.getElementById("wait");
function calculate() {
  const hours = (tasks.value * wait.value * 5) / 60;
  document.getElementById("tasks-out").textContent = tasks.value;
  document.getElementById("wait-out").textContent = wait.value;
  document.getElementById("saved").textContent =
    hours < 1 ? `${Math.round(hours * 60)} minutes` : `${Math.round(hours * 10) / 10} hours`;
}
tasks.addEventListener("input", calculate);
wait.addEventListener("input", calculate);
calculate();

// ----- the bar that follows you down the page ----------------------------------

const sticky = document.getElementById("sticky-cta");
const hero = document.querySelector(".hero");
const getSection = document.getElementById("get");
const watch = { pastHero: false, atForm: false };
function showSticky() {
  sticky.classList.toggle("show", watch.pastHero && !watch.atForm);
}
new IntersectionObserver(([entry]) => { watch.pastHero = !entry.isIntersecting; showSticky(); }, { threshold: 0 })
  .observe(document.querySelector(".hero-copy .button"));
new IntersectionObserver(([entry]) => { watch.atForm = entry.isIntersecting; showSticky(); }, { threshold: 0.15 })
  .observe(getSection);

// ----- "I downloaded it" and "I ran into an issue" ------------------------------

const downloaded = document.getElementById("did-download");
if (downloaded) {
  downloaded.addEventListener("click", () => {
    document.getElementById("next-steps").hidden = false;
    downloaded.textContent = "Downloaded \u2713";
    downloaded.disabled = true;
  });
  // A ready-to-send email: the person only has to say what went wrong.
  const note = encodeURIComponent(
    "Hi Murtaza,\n\nI had a problem with Hollerback.\n\nWhat I was doing:\n\nWhat happened:\n\n" +
    "(Helpful details, filled in for you)\nComputer: " + navigator.platform + "\nBrowser: " + navigator.userAgent + "\n");
  const subject = encodeURIComponent("Hollerback: I need help");
  for (const link of document.querySelectorAll("#had-issue, [data-help]")) {
    link.href = `mailto:murtazamustafaa02@gmail.com?subject=${subject}&body=${note}`;
  }
}

document.querySelector('a[href$="HollerbackSetup.exe"]').addEventListener("click", () => track("clicked_windows"));
document.getElementById("did-download").addEventListener("click", () => track("said_downloaded"));
document.getElementById("had-issue").addEventListener("click", () => track("reported_issue"));

// ----- the by-hand guide opens when someone asks for it ---------------------------

const byHand = document.getElementById("by-hand");
function openGuide() {
  if (byHand) byHand.open = true;
}
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href="#by-hand"]');
  if (link) {
    openGuide();
    setTimeout(() => byHand.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    event.preventDefault();
  }
});
if (location.hash === "#by-hand") openGuide();
