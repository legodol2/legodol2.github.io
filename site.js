const intro = document.querySelector(".intro");
const stage = intro.querySelector(".stage");
const actor = intro.querySelector(".actor");
const canvas = actor.querySelector("canvas");
const context = canvas.getContext("2d", {willReadFrequently:true});
const street = intro.querySelector(".street");
const identity = intro.querySelector(".identity");
const finder = intro.querySelector(".finder");
const guide = intro.querySelector(".guide");
const angle = document.querySelector("#angle");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const sheet = new Image();
const frames = [];
const clamp = n => Math.min(1, Math.max(0, n));
function smooth(n) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}

// Key the green backdrop once. Each angle keeps the same ground line.
function prepareFrames() {
  const size = sheet.naturalWidth / 3;
  for (let i = 0; i < 6; i++) {
    context.drawImage(sheet, (i % 3) * size, Math.floor(i / 3) * size,
      size, size, 0, 0, 512, 512);
    const pixels = context.getImageData(0, 0, 512, 512);
    const rgba = pixels.data;
    for (let j = 0; j < rgba.length; j += 4) {
      const edge = Math.max(rgba[j], rgba[j + 2]);
      const spill = rgba[j + 1] - edge;
      if (spill > 12) {
        rgba[j + 3] = 255 * clamp(1 - (spill - 12) / 95);
        rgba[j + 1] = edge;
      }
    }
    frames.push(pixels);
  }
}

let lastFrame = -1;
let pending = false;
function render() {
  pending = false;
  const distance = intro.offsetHeight - stage.offsetHeight;
  const progress = distance ? clamp(-intro.getBoundingClientRect().top / distance) : 0;
  const turn = smooth(progress / .59);
  const frame = Math.round(turn * 5);
  if (frames.length && frame !== lastFrame) {
    context.putImageData(frames[frame], 0, 0);
    lastFrame = frame;
  }
  if (reduced.matches) return;

  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const size = actor.offsetWidth;
  const push = smooth((progress - .55) / .39);
  const track = smooth(progress / .52);
  const scale = (1 + .32 * turn) * Math.pow(1 + 23 * Math.max(width,height) / size, push);
  // Rear eyecup center measured in the final 250-unit sprite cell.
  const lensX = 136 / 250;
  const lensY = 35 / 250;
  const centerX = actor.offsetLeft + (width / 2 - actor.offsetLeft) * track;
  const centerY = actor.offsetTop + (height / 2 - actor.offsetTop) * track;
  const aim = 1 - (1 - push) / scale * (1 + .32 * turn);
  const x = centerX - actor.offsetLeft - (lensX - .5) * size * scale * aim;
  const y = centerY - actor.offsetTop - (lensY - .5) * size * scale * aim;
  actor.style.transform = 'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
  street.style.backgroundPositionX = (8 + turn * 88) + '%';
  street.style.transform = 'scale(' + (1.16 + turn * .17) + ') translateX(' + (6 - turn * 12) + '%)';
  identity.style.opacity = 1 - smooth(progress / .16);
  identity.style.transform = 'translateX(' + (-turn * 60) + '%)';
  angle.textContent = String(Math.round(turn * 180)).padStart(3, '0') + '° / 180°';
  guide.style.opacity = 1 - smooth((progress - .54) / .1);
  guide.inert = progress > .65;

  // Lock the finder to the actual camcorder until its bezel fills the screen.
  const screenX = centerX + (lensX - .5) * size * scale * (1 - aim);
  const screenY = centerY + (lensY - .5) * size * scale * (1 - aim);
  const reveal = smooth((progress - .72) / .22);
  const halfWidth = .016 * size * scale + reveal * width * .23;
  const halfHeight = .019 * size * scale + reveal * height * .23;
  const bounds = [screenY - halfHeight, width - screenX - halfWidth,
    height - screenY - halfHeight, screenX - halfWidth];
  finder.style.clipPath = 'inset(' + bounds.map(n => Math.max(0,n) + 'px').join(' ') + ')';
  finder.style.opacity = smooth((progress - .59) / .08);
  finder.inert = progress < .85;
  finder.querySelector(".brackets").style.opacity = smooth((progress - .79) / .14);
  actor.style.visibility = progress >= .94 ? "hidden" : "visible";
}

function schedule() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(render);
  }
}

function enterWork(behavior) {
  const top = scrollY + intro.getBoundingClientRect().bottom - stage.offsetHeight;
  window.scrollTo({top,behavior});
}

function configure() {
  intro.classList.toggle("orbiting", !reduced.matches);
  if (reduced.matches) {
    for (const element of [actor, street, identity, guide, finder, finder.querySelector(".brackets")]) {
      element.removeAttribute("style");
      element.inert = false;
    }
    angle.hidden = true;
  } else {
    angle.hidden = false;
    if (location.hash === "#work") enterWork("instant");
  }
  render();
}

document.querySelectorAll('a[href="#work"]').forEach(link => {
  link.addEventListener("click", event => {
    if (reduced.matches || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (location.hash !== "#work") history.pushState(null,"","#work");
    enterWork("smooth");
  });
});
window.addEventListener("hashchange", () => {
  if (!reduced.matches && location.hash === "#work") enterWork("instant");
});
window.addEventListener("scroll", schedule, {passive:true});
window.addEventListener("resize", schedule);
reduced.addEventListener("change", configure);
sheet.onload = () => {
  prepareFrames();
  schedule();
};
sheet.src = frameSource;
configure();
