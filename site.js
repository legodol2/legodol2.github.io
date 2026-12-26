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
  updateSequence(paused);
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

const hero = document.querySelector(".hero");
const monitor = hero.querySelector(".monitor");
const shot = hero.querySelector(".shot");
const image = shot.querySelector(".shot-image");
const title = shot.querySelector(".title");
const work = document.querySelector("#work");
const camera = shot.querySelector(".shot-top > span:last-child");
const scenes = [...document.querySelectorAll(".reveal, .contact")];
const canvas = document.createElement("canvas");
canvas.className = "iris";
canvas.setAttribute("aria-hidden", "true");
shot.append(canvas);
const lens = canvas.getContext("2d");
const clamp = value => Math.max(0, Math.min(1, value));
function ease(value) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

// The inner edges meet at an octagon. Extending each edge to the
// outside of the frame keeps the blades interlocked as the lens opens.
function drawIris(open) {
  const width = canvas.width;
  const height = canvas.height;
  lens.clearRect(0, 0, width, height);
  if (open >= 1) return;
  const radius = Math.hypot(width, height) * .55;
  const aperture = radius * open;
  const step = Math.PI / 4;
  const outer = radius * 2;
  const offset = Math.acos(aperture * Math.cos(step / 2) / outer) - step / 2;
  lens.save();
  lens.translate(width / 2, height / 2);
  lens.rotate(open * .8);
  for (let i = 0; i < 8; i++) {
    lens.rotate(step);
    const shade = lens.createLinearGradient(0, 0, 0, -radius);
    shade.addColorStop(0, "#121411");
    shade.addColorStop(.55, "#30322f");
    shade.addColorStop(1, "#171916");
    lens.fillStyle = shade;
    lens.beginPath();
    lens.moveTo(aperture, 0);
    lens.lineTo(aperture * Math.cos(step), aperture * Math.sin(step));
    lens.lineTo(outer * Math.cos(step - offset), outer * Math.sin(step - offset));
    lens.lineTo(outer * Math.cos(offset), -outer * Math.sin(offset));
    lens.closePath();
    lens.fill();
    lens.strokeStyle = "#080907";
    lens.lineWidth = 2;
    lens.stroke();
  }
  lens.restore();
}

let active = false;
let frame = 0;
let boot = !location.hash && scrollY < 2;
let bootStart;
let previousOpening;
let showingWork;
function paint(now) {
  frame = 0;
  if (!active) return;
  const travel = hero.offsetHeight - monitor.offsetHeight;
  const progress = clamp(-hero.getBoundingClientRect().top / Math.max(1, travel));
  if (scrollY > 10) boot = false;
  bootStart ??= now;
  const power = boot ? ease((now - bootStart - 180) / 1100) : 1;
  if (power === 1) boot = false;
  const opening = power * ease((Math.abs(progress - .5) - .015) / .36);
  if (opening !== previousOpening) {
    drawIris(opening);
    previousOpening = opening;
  }
  const next = progress >= .5;
  if (next !== showingWork) {
    showingWork = next;
    work.inert = !next;
    title.inert = next;
    camera.textContent = next ? "CAM 02 / 24 FPS" : "CAM 01 / 24 FPS";
    shot.classList.toggle("second", next);
  }
  image.style.transform = "scale(" + (1 + progress * .45) + ")";
  shot.style.setProperty("--focus", power);
  const height = window.innerHeight;
  for (const scene of scenes) {
    const top = scene.getBoundingClientRect().top;
    const reveal = ease((height - top) / Math.min(340, height * .43));
    scene.style.setProperty("--reveal", reveal);
  }
  if (boot) schedule();
}

function schedule() {
  if (active && !frame) frame = requestAnimationFrame(paint);
}

function resizeLens() {
  if (!active) return;
  const density = Math.min(devicePixelRatio, 1.5);
  canvas.width = Math.round(shot.clientWidth * density);
  canvas.height = Math.round(shot.clientHeight * density);
  previousOpening = undefined;
  schedule();
}

function updateSequence(paused) {
  paused ||= window.innerHeight < 470;
  if (active === !paused) return;
  active = !paused;
  if (!active) {
    boot = false;
    const keepWork = showingWork && hero.getBoundingClientRect().bottom > 0;
    hero.after(work);
    hero.classList.remove("sequence");
    title.inert = work.inert = false;
    shot.classList.remove("second");
    camera.textContent = "CAM 01 / 24 FPS";
    image.style.transform = "";
    if (keepWork) work.scrollIntoView({behavior:"instant"});
    return;
  }
  showingWork = undefined;
  hero.classList.add("sequence");
  shot.append(work);
  resizeLens();
  if (location.hash === "#work") goToWork("instant");
}

function goToWork(behavior) {
  const end = scrollY + hero.getBoundingClientRect().bottom - monitor.offsetHeight;
  window.scrollTo({top: end, behavior});
}

document.querySelectorAll('a[href="#work"]').forEach(link => {
  link.addEventListener("click", event => {
    if (!active || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (location.hash !== "#work") history.pushState(null, "", "#work");
    goToWork("smooth");
  });
});
window.addEventListener("hashchange", () => {
  if (active && location.hash === "#work") goToWork("instant");
});
window.addEventListener("scroll", schedule, {passive:true});
window.addEventListener("resize", () => {
  updateSequence(preference.matches || userPaused);
  resizeLens();
});
updateMotion();
