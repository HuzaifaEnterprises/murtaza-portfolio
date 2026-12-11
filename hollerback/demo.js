// Plays the story: ask Claude, it works, you watch YouTube, Hollerback calls you.
// Everything on screen is worked out from (scene, time), so jumping and pausing
// are easy.
(() => {
  const stage = document.getElementById("stage");
  const find = (selector) => stage.querySelector(selector);
  const typed = find(".c-typed");
  const items = [...stage.querySelectorAll(".c-working li")];
  const caption = document.getElementById("caption");
  const stepButtons = [...document.querySelectorAll("[data-step]")];
  const pauseButton = document.getElementById("pause");
  const takeMe = document.getElementById("take-me");
  const prompt = find(".c-user").textContent;

  const SCENES = [
    { name: "ask", length: 4800, caption: "YOU ASK CLAUDE" },
    { name: "work", length: 4600, caption: "CLAUDE GETS BUSY..." },
    { name: "video", length: 7000, caption: "YOU GO WATCH YOUTUBE" },
    { name: "buzz", length: 5200, caption: "HEY! CLAUDE IS DONE" },
    { name: "done", length: 6000, caption: "ONE CLICK, YOU'RE BACK" },
  ];

  let scene = 0;
  let time = 0;
  let last = null;
  let paused = false;
  let visible = false;

  const clamp = (value) => Math.max(0, Math.min(1, value));

  function render() {
    const { name } = SCENES[scene];
    stage.dataset.scene = name;

    // typing, then send
    const sent = name !== "ask" || time > 3700;
    stage.classList.toggle("sent", sent);
    typed.textContent = sent ? "" : prompt.slice(0, Math.floor(clamp(time / 3200) * prompt.length));

    for (const item of items) {
      item.classList.toggle("on", scene > 1 || (name === "work" && time >= Number(item.dataset.at)));
    }

    // 30 minutes pass while the video plays
    const passed = scene < 2 ? 0 : scene > 2 ? 1 : clamp(time / 6600);
    const minutes = Math.round(passed * 30);
    find(".minutes").textContent = minutes;
    find(".clock").textContent = minutes === 30 ? "2:30 PM" : `2:${String(minutes).padStart(2, "0")} PM`;
    find(".progress").style.transform = `scaleX(${0.05 + passed * 0.4})`;
    const seconds = Math.round(passed * 1800);
    find(".time").textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

    takeMe.classList.toggle("pressed", name === "buzz" && time > 4600);
  }

  function setScene(next) {
    scene = next;
    time = 0;
    caption.textContent = SCENES[scene].caption;
    stepButtons.forEach((button, i) => {
      if (i === scene) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    render();
  }

  function setPaused(value) {
    paused = value;
    pauseButton.textContent = paused ? "Play" : "Pause";
  }

  function tick(now) {
    // A tab in the background gives a big jump, so cap each step.
    const delta = last === null ? 0 : Math.min(now - last, 100);
    last = now;
    if (!paused && visible) {
      time += delta;
      if (time >= SCENES[scene].length) setScene((scene + 1) % SCENES.length);
      else render();
    }
    requestAnimationFrame(tick);
  }

  // Show a step as it looks when finished (used when paused).
  function showFinished(index) {
    setScene(index);
    time = SCENES[index].length - 700;
    render();
  }

  stepButtons.forEach((button) =>
    button.addEventListener("click", () => {
      const index = Number(button.dataset.step);
      if (paused) showFinished(index);
      else setScene(index);
    })
  );
  pauseButton.addEventListener("click", () => setPaused(!paused));
  takeMe.addEventListener("click", () => {
    setPaused(false);
    setScene(4);
  });

  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { threshold: 0.25 })
    .observe(stage);

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    setPaused(true);
    showFinished(3);
  } else {
    setScene(0);
  }
  requestAnimationFrame(tick);
})();
