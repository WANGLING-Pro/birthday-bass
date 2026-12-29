// Screen flow:  Blossom -> Flower garden -> HEY!! -> (YES) main website
//                                                 -> (NO)  HOW DARE YOU -> Go back -> HEY!!

import config from "./config/config.js";
import { $, floaters, confetti } from "./components/dom.js";
import { catSVG } from "./components/cats.js";
import { startFlowerGarden } from "./components/flowerGarden.js";
import { Music, bindPlayer } from "./components/music.js";
import { buildExperience } from "./components/experience.js";

const screens = {
  blossom: $("#screen-blossom"),
  flowers: $("#screen-flowers"),
  hey: $("#screen-hey"),
  no: $("#screen-no"),
};
const show = (name) => Object.entries(screens).forEach(([k, el]) => el.classList.toggle("active", k === name));

// ---------- text from config ----------
const h = config.hey;
$("#touch-text").textContent = config.blossomText;
$("#hey-heading").textContent = h.heading;
$("#hey-sub").textContent = h.sub;
$("#hey-question").textContent = h.question;
$("#btn-yes").textContent = h.yes;
$("#btn-no").textContent = h.no;
$("#no-heading").textContent = h.rejectHeading;
$("#btn-back").textContent = h.back;
document.title = `Happy Birthday ${config.name} 💖`;

// ---------- art & ambience ----------
$("#cat-happy").innerHTML = catSVG("happy");
$("#cat-angry").innerHTML = catSVG("angry");
floaters($("#blossom-floaters"), { kind: "petal", count: 14, size: [9, 18] });
floaters($("#blossom-floaters"), { kind: "dot", dir: "rise", count: 22, size: [3, 8], palette: ["#ffffff", "#ffd1e0", "#fff3c9"] });
floaters($("#flower-floaters"), { kind: "petal", count: 16, size: [10, 20], palette: ["#ffffff", "#f9c5d4", "#ffe28a", "#e3b5ff"] });

// ---------- music ----------
const music = new Music(config.musicUrl, config.musicTitle);
bindPlayer(music, $("#music"));
music.retryOnNextTap($("#music")); // only acts after YES, if the browser blocked playback

// ---------- 1. blossom ----------
let busy = false;
const blossom = $("#blossom-btn");
let garden = null;
blossom.addEventListener("click", () => {
  if (busy) return;
  busy = true;
  blossom.classList.add("bloom");
  screens.blossom.classList.add("flash");
  const r = blossom.getBoundingClientRect();
  confetti(r.left + r.width / 2, r.top + r.height / 2, { count: 34, shape: "petal", colors: ["#f9c5d4", "#ff8fb3", "#ffffff", "#f4a3bd"] });
  setTimeout(() => {
    show("flowers");
    garden = garden || startFlowerGarden($("#flower-canvas"), { duration: 6500, onDone: () => show("hey") });
    garden.start();
  }, 1300);
});

// ---------- 3. HEY!! ----------
$("#btn-no").addEventListener("click", () => show("no"));
$("#btn-back").addEventListener("click", () => show("hey"));

let entered = false;
$("#btn-yes").addEventListener("click", (e) => {
  if (entered) return;
  entered = true;
  music.play(); // started from a tap, so mobile browsers allow it

  const rect = e.currentTarget.getBoundingClientRect();
  const x = e.clientX || rect.left + rect.width / 2;
  const y = e.clientY || rect.top + rect.height / 2;
  const gift = $("#gift-transition");
  gift.style.setProperty("--x", x + "px");
  gift.style.setProperty("--y", y + "px");
  gift.classList.add("go");

  const experienceRoot = $("#experience");
  const exp = buildExperience(experienceRoot, config);

  setTimeout(() => {
    gift.classList.add("dark");
    $("#app").hidden = true;
    experienceRoot.hidden = false;
    $("#music").hidden = false;
    document.body.classList.remove("locked");
    window.scrollTo(0, 0);
    exp.enter();
    setTimeout(() => gift.classList.add("out"), 350);
  }, 900);
});
