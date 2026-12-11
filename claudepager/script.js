// The sign-up form. The download appears once the details are saved.
const form = document.getElementById("lead-form");
const message = document.getElementById("form-message");
const download = document.getElementById("download");
const { supabaseUrl, supabaseKey } = window.PAGER_CONFIG;

function readLead() {
  const data = new FormData(form);
  const text = (key) => String(data.get(key) || "").trim();
  return {
    name: text("name"),
    email: text("email"),
    company_website: text("company_website"),
    use_case: text("use_case"),
    consent: data.get("consent") === "on",
    source: (location.search || document.referrer || "").slice(0, 300) || null,
  };
}

// Returns [field id, what to do] for the first problem, or null.
function problem(lead) {
  if (!lead.name) return ["name", "Type your name."];
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email)) return ["email", "Type your email, like you@company.com."];
  if (!/^\S+\.\S{2,}$/.test(lead.company_website)) return ["website", "Type your company website, like yourcompany.com."];
  if (!lead.use_case) return ["use", "Tell me what you use Claude for."];
  return null;
}

async function save(lead) {
  const response = await fetch(`${supabaseUrl}/rest/v1/buzzback_leads`, {
    method: "POST",
    headers: { apikey: supabaseKey, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(lead),
  });
  if (!response.ok) throw new Error(`Save failed: ${response.status}`);
}

function showDownload() {
  form.hidden = true;
  download.hidden = false;
  const skill = new URL("/claudepager/downloads/buzzback-skill.zip", location.origin).href;
  document.getElementById("prompt").textContent =
    `Download ${skill}, unzip it into my .claude\\skills folder, then use the setup-buzzback skill to set up Buzzback. Ask my permission before every step.`;
  download.focus();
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
  } catch (error) {
    console.warn(error);
    message.textContent = "That didn't send. Check your internet and press the button again.";
  } finally {
    button.disabled = false;
  }
});

document.getElementById("copy-prompt").addEventListener("click", async (event) => {
  const prompt = document.getElementById("prompt");
  try {
    await navigator.clipboard.writeText(prompt.textContent);
    event.target.textContent = "Copied";
  } catch (error) {
    getSelection().selectAllChildren(prompt);
    event.target.textContent = "Press Ctrl+C to copy";
  }
});
