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
    email: text("email"),
    country: countrySelect.value,
    phone: digits ? `+${dial} ${digits}` : "",
    use_case: text("use_case"),
    role: text("role"),
    company_name: text("company_name") || null,
    company_website: text("company_website") || null,
    consent: data.get("consent") === "on",
    source: (location.search || document.referrer || "").slice(0, 300) || null,
  };
}

// Returns [field id, what to do] for the first problem, or null.
function problem(lead) {
  if (!lead.name) return ["name", "Type your name."];
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email)) return ["email", "Type your email, like you@company.com."];
  if (!lead.country) return ["country", "Pick your country code."];
  if (!lead.phone) return ["phone", "Type your phone number, using digits only."];
  if (!lead.use_case) return ["use", "Tell me what you use Claude for."];
  if (!lead.role) return ["role", "Pick the role that fits you best."];
  if (lead.company_website && !/^\S+\.\S{2,}$/.test(lead.company_website)) {
    return ["website", "Type a website like yourcompany.com, or leave it empty."];
  }
  return null;
}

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
  download.hidden = false;
  const site = new URL("/hollerback", location.origin).href;
  const mac = /Mac/i.test(navigator.platform || navigator.userAgent);
  pickSystem(mac ? "mac" : "windows");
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

  const lead = readLead();
  const found = problem(lead);
  if (found) {
    const field = document.getElementById(found[0]);
    field.setAttribute("aria-invalid", "true");
    field.focus();
    message.textContent = found[1];
    return;
  }
  if (new FormData(form).get("fax")) return showDownload(); // a bot: save nothing

  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  try {
    await save(lead);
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
