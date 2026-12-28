// Список роликов: [файл, название, строка над ним]
const FILMS = [
  ["every-time", "Every Time", "He lets him go"],
  ["shaggy-vs-death", "Shaggy vs Death", "Nobody touches the dog"],
  ["piglet-matrix", "The Piglet Matrix", "There is no honey"],
  ["pooh-wick", "Pooh Wick", "They took his friend"],
  ["nine-lives", "Nine Lives", "Death came for a cat"],
  ["piglet-speaks", "Piglet Speaks", "He finally talks"],
  ["young-santa", "Young Santa", "Before the North Pole"],
  ["santa-busted", "Santa Busted", "License and registration"],
  ["black-ledger", "The Black Ledger", "Anime pilot scene"],
  ["sir-reginald", "Sir Reginald", "Trash-can royalty"],
  ["heroes-x-disciples", "Heroes x Disciples", "Death doesn't count turns"],
];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hover = matchMedia("(hover: hover)").matches;
const $ = (id) => document.getElementById(id);

function card([file, title, hook]) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "card";
  b.innerHTML = `<img src="media/${file}.webp" alt="" loading="lazy"><span class="txt"><span class="title">${title}</span><span class="hook">${hook}</span></span>`;
  b.setAttribute("aria-label", `Play ${title}`);
  b.addEventListener("click", () => play(file, title));
  if (hover && !calm) {
    let v;
    b.addEventListener("pointerenter", () => {
      if (!v) {
        v = Object.assign(document.createElement("video"), { src: `media/${file}-loop.mp4`, muted: true, loop: true, playsInline: true });
        v.addEventListener("playing", () => b.classList.add("on"));
        b.querySelector("img").after(v);
      }
      v.play().catch(() => {});
    });
    b.addEventListener("pointerleave", () => { b.classList.remove("on"); v && v.pause(); });
  }
  return b;
}
$("wall").append(...FILMS.map(card));

// плеер
const dlg = $("player"), film = dlg.querySelector("video");
function play(file, title) {
  film.src = `media/${file}.mp4`;
  film.setAttribute("aria-label", title);
  dlg.showModal();
  film.play().catch(() => {});
}
$("close").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener("close", () => { film.pause(); film.removeAttribute("src"); film.load(); });

// сравнение: в одном видео слева 3D, справа готовый кадр, поэтому они всегда совпадают
const stage = $("stage"), vid = $("stage-video"), cv = $("stage-canvas"), cx = cv.getContext("2d"), range = $("split"), handle = $("handle"), poster = $("stage-poster");
let split = 50, shown = false;
function draw() {
  const src = vid.readyState >= 2 ? vid : poster; // пока видео грузится, ползунок работает на картинке
  const w = (src.videoWidth || src.naturalWidth) / 2, h = src.videoHeight || src.naturalHeight;
  if (!w) return;
  const x = (cv.width * split) / 100, sx = (w * split) / 100;
  cx.drawImage(src, w, 0, w, h, 0, 0, cv.width, cv.height);
  if (x > 0) cx.drawImage(src, 0, 0, sx, h, 0, 0, x, cv.height);
}
function set(v) { split = Math.min(100, Math.max(0, v)); range.value = split; handle.style.left = split + "%"; draw(); }
(function loop() { if (shown && !vid.paused) draw(); requestAnimationFrame(loop); })();
range.addEventListener("input", () => set(+range.value));
const at = (e) => { const r = stage.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
let drag = false;
stage.addEventListener("pointerdown", (e) => { drag = true; stage.setPointerCapture(e.pointerId); at(e); });
stage.addEventListener("pointermove", (e) => { if (drag) at(e); });
for (const n of ["pointerup", "pointercancel"]) stage.addEventListener(n, () => { drag = false; });
vid.addEventListener("loadeddata", draw);
poster.addEventListener("load", draw);
draw();
vid.addEventListener("seeked", draw);

// видео играет только когда его видно
const seen = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => {
  const v = target === stage ? vid : target;
  if (target === stage) shown = isIntersecting;
  if (isIntersecting && !calm && !v.dataset.held) v.play().catch(() => {}); else v.pause();
}), { threshold: 0.2 });
seen.observe(stage);
document.querySelectorAll("video[data-auto]").forEach((v) => seen.observe(v));

// пауза для видео, которые крутятся сами
document.querySelectorAll("button[data-pause]").forEach((b) => {
  const v = $(b.dataset.pause);
  const label = () => b.classList.toggle("paused", v.paused);
  b.addEventListener("pointerdown", (e) => e.stopPropagation());
  b.addEventListener("click", () => {
    if (v.paused) { delete v.dataset.held; v.play().catch(() => {}); } else { v.dataset.held = "1"; v.pause(); }
  });
  v.addEventListener("play", label);
  v.addEventListener("pause", label);
  label();
});
if (calm) {
  const still = () => { vid.currentTime = 9; };
  vid.readyState >= 1 ? still() : vid.addEventListener("loadedmetadata", still, { once: true });
}

// шапка темнеет, когда ушли с первого экрана
const bar = $("bar");
new IntersectionObserver(([e]) => bar.classList.toggle("solid", !e.isIntersecting), { rootMargin: "-90px 0px 0px" }).observe($("top"));

// почта: на телефоне открывается почтовое приложение, на компьютере сразу новое письмо в Gmail
const mail = $("mail"), ADDRESS = "sergiuskuzmin@gmail.com";
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  mail.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${ADDRESS}&su=${encodeURIComponent("Project for FableGum")}`;
  mail.target = "_blank";
  mail.rel = "noopener";
}
// адрес заодно копируется: пригодится тем, у кого почта не в Gmail
mail.addEventListener("click", () => {
  navigator.clipboard?.writeText(ADDRESS).then(() => {
    $("copied").textContent = `${ADDRESS} copied`;
    setTimeout(() => { $("copied").textContent = ""; }, 6000);
  }).catch(() => {});
});
