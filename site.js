const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
const button = document.querySelector("#motion");
const timecode = document.querySelector("#timecode");
const recordLabel = document.querySelector("#record-label");
let elapsed = 0;
let startedAt = null;
let timer = null;
let userPaused = false;

function renderTimecode() {
  const milliseconds = elapsed + (startedAt === null ? 0 : performance.now() - startedAt);
  const frames = Math.floor(milliseconds * 24 / 1000);
  timecode.textContent = [
    Math.floor(frames / 86400) % 100,
    Math.floor(frames / 1440) % 60,
    Math.floor(frames / 24) % 60,
    frames % 24,
  ].map(value => String(value).padStart(2, "0")).join(":");
}

function updateMotion() {
  const paused = preference.matches || userPaused;
  document.body.classList.toggle("paused", paused);
  button.hidden = preference.matches;
  button.setAttribute("aria-pressed", String(paused));
  button.textContent = paused ? "▶ Resume motion" : "Ⅱ Pause motion";
  recordLabel.textContent = paused ? "STBY" : "REC";

  if (paused || document.hidden) {
    if (startedAt !== null) elapsed += performance.now() - startedAt;
    startedAt = null;
    window.clearInterval(timer);
    timer = null;
  } else if (timer === null) {
    startedAt = performance.now();
    timer = window.setInterval(renderTimecode, 1000 / 24);
  }
  renderTimecode();
}

document.body.classList.add("motion-ready");
button.addEventListener("click", () => {
  userPaused = !userPaused;
  updateMotion();
});
preference.addEventListener("change", updateMotion);
document.addEventListener("visibilitychange", updateMotion);
updateMotion();

if ("IntersectionObserver" in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("entered");
      reveal.unobserve(entry.target);
    }
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach(section => reveal.observe(section));
}
