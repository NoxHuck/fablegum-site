// Список фильмов и карточки лежат в index.html, их пишет _build/pages.py
const V = "?v=4"; // поднять, когда меняются постеры или превью, иначе браузер покажет старые
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hover = matchMedia("(hover: hover)").matches;
const $ = (id) => document.getElementById(id);

const CARDS = [...document.querySelectorAll(".card")];
const TITLE = Object.fromEntries(CARDS.map((b) => [b.dataset.film, b.dataset.title]));
for (const b of CARDS) {
  const file = b.dataset.film;
  b.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; // в новой вкладке открывается страница фильма
    e.preventDefault();
    play(file);
  });
  let v;
  b.preview = (on) => {
    if (!on) { b.classList.remove("on"); v && v.pause(); return; }
    if (!v) {
      v = Object.assign(document.createElement("video"), { src: `/media/${file}-loop.mp4${V}`, muted: true, loop: true, playsInline: true });
      v.addEventListener("playing", () => { if (!v.paused) b.classList.add("on"); });
      b.querySelector("img").after(v);
    }
    v.play().catch(() => {});
  };
  if (hover && !calm) {
    b.addEventListener("pointerenter", () => b.preview(true));
    b.addEventListener("pointerleave", () => b.preview(false));
    b.addEventListener("focus", () => b.matches(":focus-visible") && b.preview(true));
    b.addEventListener("blur", () => b.preview(false));
  }
}

// другие миры открывают тот же плеер
document.querySelectorAll("a[data-open]").forEach((a) => a.addEventListener("click", (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  play(a.dataset.open);
}));

// на телефоне наведения нет: превью играет, когда карточка в середине экрана
if (!hover && !calm && !navigator.connection?.saveData) {
  const mid = new IntersectionObserver((list) => list.forEach((e) => e.target.preview(e.isIntersecting)), { rootMargin: "-42% 0px -42% 0px" });
  CARDS.forEach((b) => mid.observe(b));
}

// первый экран: какой фильм идёт в каждой из трёх полос и до какой секунды (порядок задан в _build/hero.py)
const HERO = [
  [[2.6, "every-time"], [5.2, "pooh-wick"], [7.8, "black-ledger"], [99, "santa-busted"]],
  [[1.7, "piglet-matrix"], [4.3, "nine-lives"], [6.3, "piglet-speaks"], [99, "piglet-matrix"]],
  [[3.4, "shaggy-vs-death"], [5.8, "sir-reginald"], [8.2, "piglet-matrix"], [99, "young-santa"]],
];
const hv = $("hero-video");
const picks = HERO.map((line) => {
  const b = document.createElement("button");
  b.type = "button";
  b.innerHTML = "<span></span>";
  b.addEventListener("click", () => play(b.dataset.file));
  $("picks").append(b);
  return [b, line];
});
function names() {
  for (const [b, line] of picks) {
    const file = line.find(([end]) => hv.currentTime < end)[1];
    if (b.dataset.file === file) continue;
    const title = TITLE[file];
    b.dataset.file = file;
    b.firstChild.textContent = title;
    b.setAttribute("aria-label", `Play ${title}`);
  }
}
names();
hv.addEventListener("seeked", names);
(function tick() { if (!hv.paused) names(); requestAnimationFrame(tick); })();

// плеер
const dlg = $("player"), film = dlg.querySelector("video");
const resume = [], ORDER = ["every-time", "shaggy-vs-death", "nine-lives", "ashen-throne", "black-ledger", "heroes-x-disciples", "piglet-matrix", "pooh-wick", "piglet-speaks", "sir-reginald", "santa-busted", "young-santa"], next = $("next"), PAGE = document.title;
let now;
// у каждого фильма свой адрес /имя/: в плеере он встаёт в адресную строку, «назад» закрывает плеер
function play(file, remember = true) {
  if (remember) history[history.state?.film ? "replaceState" : "pushState"]({ film: file }, "", `/${file}/`);
  now = file;
  document.title = `${TITLE[file]} | FableGum`;
  film.src = `/media/${file}.mp4`;
  film.style.setProperty("--ar", file === "ashen-throne" ? 16 / 9 : 9 / 16);
  film.setAttribute("aria-label", TITLE[file]);
  $("now").textContent = TITLE[file];
  $("share").textContent = !hover && navigator.share ? "Share" : "Copy link";
  const nf = ORDER[(ORDER.indexOf(file) + 1) % ORDER.length];
  next.onclick = () => { play(nf); film.focus(); };
  next.querySelector("img").src = CARDS.find((b) => b.dataset.film === nf).querySelector("img").src;
  next.querySelector("b").textContent = TITLE[nf];
  dlg.classList.remove("ended");
  if (!dlg.open) dlg.showModal();
  hv.pause(); // под плеером ничего не крутится
  CARDS.filter((b) => b.classList.contains("on")).forEach((b) => { b.preview(false); resume.push(b); });
  film.play().catch(() => {});
}
addEventListener("popstate", (e) => {
  if (e.state?.film) play(e.state.film, false); else if (dlg.open) dlg.close();
});
$("share").addEventListener("click", async () => {
  const url = `${location.origin}/${now}/`;
  if (!hover && navigator.share) { navigator.share({ title: TITLE[now], url }).catch(() => {}); return; }
  try { await navigator.clipboard.writeText(url); $("share").textContent = "Copied"; } catch { prompt("Link", url); }
});
film.addEventListener("ended", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  dlg.classList.add("ended");
  next.focus({ preventScroll: true });
});
$("close").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener("close", () => {
  document.title = PAGE;
  if (history.state?.film) history.back();
  film.pause(); film.removeAttribute("src"); film.load();
  if (!calm && !hv.dataset.held && hv.getBoundingClientRect().bottom > 0) hv.play().catch(() => {});
  for (const b of resume.splice(0)) if (!hover || b.matches(":hover")) b.preview(true);
});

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
// сравнение начинает грузиться чуть раньше, чем до него долистают
new IntersectionObserver(([e], me) => { if (e.isIntersecting) { vid.preload = "auto"; me.disconnect(); } }, { rootMargin: "600px 0px" }).observe(stage);
seen.observe(stage);
document.querySelectorAll("video[data-auto]").forEach((v) => seen.observe(v));

// 3D и готовый кадр в этапах идут вместе
const sA = $("step-staging"), sB = $("step-shot");
sB.addEventListener("timeupdate", () => { if (!sA.paused && !sB.paused && Math.abs(sA.currentTime - sB.currentTime) > 0.12) sA.currentTime = sB.currentTime; });

// пауза для видео, которые крутятся сами
document.querySelectorAll("button[data-pause]").forEach((b) => {
  const all = b.dataset.pause.split(" ").map($), v = all[0]; // одна кнопка может держать несколько видео
  const label = () => b.classList.toggle("paused", v.paused);
  b.addEventListener("pointerdown", (e) => e.stopPropagation());
  b.addEventListener("click", () => {
    const go = v.paused;
    for (const x of all) {
      if (go) { delete x.dataset.held; x.play().catch(() => {}); } else { x.dataset.held = "1"; x.pause(); }
    }
  });
  v.addEventListener("play", label);
  v.addEventListener("pause", label);
  label();
});
if (calm) {
  const still = () => { vid.currentTime = 9; };
  vid.readyState >= 1 ? still() : vid.addEventListener("loadedmetadata", still, { once: true });
}

const bar = $("bar");
// шапка темнеет чуть раньше, чем под неё заходит огромное название: белое не ложится на белое
const giant = document.querySelector(".giant"), shadeBar = () => bar.classList.toggle("solid", giant.getBoundingClientRect().top < 170);
addEventListener("scroll", shadeBar, { passive: true }); addEventListener("resize", shadeBar); shadeBar();

// меню на телефоне
const menu = $("menu");
const fold = (open) => { document.documentElement.style.overflow = open ? "hidden" : ""; bar.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); menu.textContent = open ? "Close" : "Menu"; };
menu.addEventListener("click", () => fold(!bar.classList.contains("open")));
$("nav").addEventListener("click", () => fold(false));
matchMedia("(min-width: 561px)").addEventListener("change", () => fold(false)); // телефон повернули: меню не нужно
addEventListener("keydown", (e) => { if (e.key === "Escape" && bar.classList.contains("open")) { fold(false); menu.focus(); } });

// почта: на телефоне открывается почтовое приложение, на компьютере сразу новое письмо в Gmail
const mail = $("mail"), ADDRESS = "sergiuskuzmin@gmail.com";
if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
  mail.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${ADDRESS}&su=${encodeURIComponent("Project for FableGum")}&body=${mail.href.split("&body=")[1]}`;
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
