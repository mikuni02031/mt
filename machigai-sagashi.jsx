import { useState, useMemo, useEffect, useRef } from "react";

// ================= seeded RNG =================
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function starPath(r1, r2, n = 5) {
  let p = "";
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1;
    const a = (Math.PI * i) / n - Math.PI / 2;
    p += (i ? "L" : "M") + (Math.cos(a) * r).toFixed(1) + " " + (Math.sin(a) * r).toFixed(1);
  }
  return p + "Z";
}

const TXT_FONT = "'Zen Maru Gothic','Hiragino Maru Gothic ProN',sans-serif";

function shadeColor(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  const r = ch((n >> 16) & 255), g = ch((n >> 8) & 255), b = ch(n & 255);
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// ================= palettes =================
const PAL = {
  balloon: ["#E63946", "#F4A261", "#2A9D8F", "#9B5DE5", "#00B4D8"],
  foliage: ["#4C9A2A", "#2E7D32", "#7CB342", "#388E3C"],
  flower: ["#E63946", "#F72585", "#FF9F1C", "#9B5DE5", "#00B4D8"],
  door: ["#B5651D", "#C1121F", "#1D6FB8", "#5A7302"],
  glass: ["#BEE3F8", "#FFE066"],
  butterfly: ["#F72585", "#FF9F1C", "#9B5DE5", "#00B4D8"],
  planet: ["#E76F51", "#9B5DE5", "#2A9D8F", "#F4A261", "#5BC0EB"],
  star: ["#FFD23F", "#FF9F1C", "#F72585", "#00B4D8"],
  sail: ["#E63946", "#FFD23F", "#00B4D8", "#F72585"],
  cat: ["#5C5C66", "#E8985E", "#FAF3E3", "#8B5A2B"],
  scarf: ["#E63946", "#1D6FB8", "#FF9F1C", "#9B5DE5"],
  car: ["#E63946", "#FFD23F", "#00B4D8", "#5A7302", "#9B5DE5"],
  traffic: ["#E63946", "#4C9A2A"],
  shell: ["#F4A261", "#F72585", "#FFD23F", "#E8985E"],
};
const palFor = (obj) => PAL[obj.pal] || PAL.flower;
function pickOther(rng, list, current) {
  const opts = list.filter((c) => c !== current);
  return opts[Math.floor(rng() * opts.length)];
}

// ================= scene definitions =================
// muts: color / size / move / remove / flip / text / detail
const SCENES = {
  park: {
    name: "こうえん", emoji: "🌳",
    build: (rng, pick) => [
      { id: "sun", type: "sun", x: 48, y: 46, muts: ["size", "detail"] },
      { id: "c1", type: "cloud", x: 140, y: 42, muts: ["size", "remove", "move"] },
      { id: "c2", type: "cloud", x: 245, y: 32, muts: ["size", "remove", "move"] },
      { id: "c3", type: "cloud", x: 350, y: 62, muts: ["size", "remove", "move"] },
      { id: "b1", type: "bird", x: 180, y: 70, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "b2", type: "bird", x: 213, y: 92, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "kite", type: "kite", x: 300, y: 72, pal: "balloon", color: pick(PAL.balloon), muts: ["color", "remove", "move", "detail"] },
      { id: "bal", type: "balloon", x: 355, y: 118, pal: "balloon", color: pick(PAL.balloon), muts: ["color", "remove", "size", "detail"] },
      { id: "bf", type: "butterfly", x: 112, y: 122, pal: "butterfly", color: pick(PAL.butterfly), muts: ["color", "remove", "flip", "detail"] },
      { id: "plane", type: "plane", x: 70, y: 92, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "bf2", type: "butterfly", x: 345, y: 178, pal: "butterfly", color: pick(PAL.butterfly), muts: ["color", "remove", "flip", "detail"] },
      { id: "mush", type: "mushroom", x: 118, y: 254, pal: "flower", color: pick(PAL.flower), tiny: true, oy: -6, hr: 20, muts: ["color", "remove", "size"] },
      { id: "bee", type: "bee", x: 155, y: 108, flip: rng() < 0.5, muts: ["flip", "remove", "move", "detail"] },
      { id: "t1", type: "tree", x: 55, y: 205, pal: "foliage", color: pick(PAL.foliage), s: 1, oy: -42, hr: 30, muts: ["color", "size", "detail"] },
      { id: "t2", type: "tree", x: 148, y: 205, pal: "foliage", color: pick(PAL.foliage), s: 0.8, oy: -34, hr: 27, muts: ["color", "size", "detail"] },
      { id: "bush", type: "bush", x: 200, y: 214, pal: "foliage", color: pick(PAL.foliage), oy: -9, muts: ["color", "size", "remove", "detail"] },
      { id: "ch", type: "chimney", x: 296, y: 112, oy: 12, muts: ["remove"] },
      { id: "win", type: "window", x: 252, y: 168, pal: "glass", color: PAL.glass[0], muts: ["color", "detail"] },
      { id: "door", type: "door", x: 284, y: 168, pal: "door", color: pick(PAL.door), oy: 14, muts: ["color", "detail"] },
      { id: "sign", type: "sign", x: 250, y: 252, text: "こうえん", alts: ["ごうえん", "こうえろ", "こうねん"], oy: -15, hr: 27, muts: ["text", "remove"] },
      { id: "rock", type: "rock", x: 302, y: 247, color: "#A8ADB4", tiny: true, oy: -4, hr: 20, muts: ["remove", "size"] },
      { id: "f1", type: "flower", x: 28, y: 232, pal: "flower", color: pick(PAL.flower), oy: -14, muts: ["color", "remove", "size", "detail"] },
      { id: "f2", type: "flower", x: 92, y: 240, pal: "flower", color: pick(PAL.flower), oy: -14, muts: ["color", "remove", "size", "detail"] },
      { id: "f3", type: "flower", x: 155, y: 244, pal: "flower", color: pick(PAL.flower), oy: -14, muts: ["color", "remove", "size", "detail"] },
      { id: "f4", type: "flower", x: 330, y: 238, pal: "flower", color: pick(PAL.flower), oy: -14, muts: ["color", "remove", "size", "detail"] },
      { id: "f5", type: "flower", x: 375, y: 228, pal: "flower", color: pick(PAL.flower), oy: -14, muts: ["color", "remove", "size", "detail"] },
    ],
    bg: (
      <>
        <rect width="400" height="280" fill="#AEE3F5" />
        <rect y="200" width="400" height="80" fill="#8CCB5E" />
        <path d="M 0 200 Q 100 190 200 200 T 400 200 L 400 210 L 0 210 Z" fill="#79B94F" />
        <rect x="232" y="145" width="84" height="55" fill="#F5E6C8" stroke="#C9A66B" strokeWidth="2" />
        <polygon points="222,145 326,145 274,102" fill="#D1495B" stroke="#A43A48" strokeWidth="2" />
      </>
    ),
  },

  beach: {
    name: "うみ", emoji: "🏖️",
    build: (rng, pick) => [
      { id: "sun", type: "sun", x: 48, y: 44, muts: ["size", "detail"] },
      { id: "c1", type: "cloud", x: 150, y: 40, muts: ["size", "remove", "move"] },
      { id: "c2", type: "cloud", x: 280, y: 30, muts: ["size", "remove", "move"] },
      { id: "c3", type: "cloud", x: 362, y: 82, muts: ["size", "remove", "move"] },
      { id: "gull", type: "bird", x: 215, y: 72, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "gull2", type: "bird", x: 165, y: 95, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "buoy", type: "buoy", x: 372, y: 132, hr: 22, muts: ["remove", "size", "move"] },
      { id: "jelly", type: "jelly", x: 302, y: 207, pal: "butterfly", color: pick(PAL.butterfly), muts: ["color", "remove", "move", "size"] },
      { id: "fs4", type: "fish", x: 55, y: 198, pal: "butterfly", color: pick(PAL.butterfly), flip: rng() < 0.5, muts: ["color", "flip", "remove", "detail"] },
      { id: "boat", type: "sailboat", x: 95, y: 158, pal: "sail", color: pick(PAL.sail), flip: rng() < 0.5, oy: -10, hr: 28, muts: ["color", "flip", "size", "detail"] },
      { id: "fs1", type: "fish", x: 250, y: 190, pal: "butterfly", color: pick(PAL.butterfly), flip: rng() < 0.5, muts: ["color", "flip", "remove", "detail"] },
      { id: "fs2", type: "fish", x: 325, y: 162, pal: "butterfly", color: pick(PAL.butterfly), flip: rng() < 0.5, muts: ["color", "flip", "remove", "detail"] },
      { id: "fs3", type: "fish", x: 185, y: 210, pal: "butterfly", color: pick(PAL.butterfly), flip: rng() < 0.5, muts: ["color", "flip", "remove", "detail"] },
      { id: "bsign", type: "sign", x: 28, y: 258, text: "うみ", alts: ["うし", "つみ", "うみ!"], oy: -15, hr: 26, muts: ["text", "remove"] },
      { id: "foam", type: "foam", x: 150, y: 148, tiny: true, hr: 20, muts: ["remove", "move"] },
      { id: "crab", type: "crab", x: 76, y: 252, pal: "flower", color: "#E63946", muts: ["color", "remove", "size", "detail"] },
      { id: "shell", type: "shell", x: 134, y: 260, pal: "shell", color: pick(PAL.shell), muts: ["color", "remove", "size", "detail"] },
      { id: "star", type: "starfish", x: 195, y: 258, pal: "star", color: pick(PAL.star), muts: ["color", "remove", "size", "detail"] },
      { id: "umb", type: "umbrella", x: 258, y: 242, pal: "sail", color: pick(PAL.sail), oy: -8, hr: 26, muts: ["color", "size", "detail"] },
      { id: "ball", type: "beachball", x: 322, y: 254, pal: "balloon", color: pick(PAL.balloon), muts: ["color", "size", "remove"] },
      { id: "palm", type: "palm", x: 375, y: 236, s: 1, oy: -30, hr: 30, muts: ["size"] },
    ],
    bg: (
      <>
        <rect width="400" height="280" fill="#BDE8F7" />
        <rect y="130" width="400" height="102" fill="#2AA6C9" />
        <path d="M0 130 Q 30 124 60 130 T 120 130 T 180 130 T 240 130 T 300 130 T 360 130 T 420 130 L 400 140 L 0 140 Z" fill="#5BC0DE" />
        <rect y="232" width="400" height="48" fill="#F2D89B" />
        <path d="M0 232 Q 60 226 130 232 T 280 232 T 400 230 L 400 240 L 0 240 Z" fill="#FBEBC8" />
      </>
    ),
  },

  space: {
    name: "うちゅう", emoji: "🚀",
    build: (rng, pick) => [
      { id: "rp", type: "ringplanet", x: 80, y: 75, pal: "planet", color: pick(PAL.planet), hr: 30, muts: ["color", "size", "detail"] },
      { id: "p1", type: "planet", x: 300, y: 55, r: 14, pal: "planet", color: pick(PAL.planet), muts: ["color", "size", "detail"] },
      { id: "p2", type: "planet", x: 150, y: 235, r: 11, pal: "planet", color: pick(PAL.planet), muts: ["color", "size", "remove", "detail"] },
      { id: "rk", type: "rocket", x: 205, y: 148, hr: 28, text: "S5", alts: ["S6", "Z5", "5S"], muts: ["size", "move", "text", "detail"] },
      { id: "sat", type: "satellite", x: 148, y: 95, hr: 26, muts: ["remove", "move", "size", "detail"] },
      { id: "ufo", type: "ufo", x: 90, y: 195, pal: "planet", color: pick(PAL.planet), muts: ["color", "remove", "move", "detail"] },
      { id: "moon", type: "moon", x: 335, y: 212, muts: ["size", "detail"] },
      { id: "s1", type: "bigstar", x: 50, y: 148, pal: "star", color: pick(PAL.star), muts: ["color", "remove", "size", "detail"] },
      { id: "s2", type: "bigstar", x: 258, y: 232, pal: "star", color: pick(PAL.star), muts: ["color", "remove", "size", "detail"] },
      { id: "s3", type: "bigstar", x: 160, y: 40, pal: "star", color: pick(PAL.star), muts: ["color", "remove", "size", "detail"] },
      { id: "s4", type: "bigstar", x: 358, y: 132, pal: "star", color: pick(PAL.star), muts: ["color", "remove", "size", "detail"] },
      { id: "s5", type: "bigstar", x: 32, y: 240, pal: "star", color: pick(PAL.star), muts: ["color", "remove", "size", "detail"] },
      { id: "cm", type: "comet", x: 318, y: 30, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "astro", type: "astro", x: 258, y: 172, hr: 26, muts: ["remove", "move", "size"] },
      { id: "p3", type: "planet", x: 368, y: 58, r: 9, pal: "planet", color: pick(PAL.planet), muts: ["color", "size", "remove", "detail"] },
      { id: "s6", type: "bigstar", x: 105, y: 258, pal: "star", color: pick(PAL.star), muts: ["color", "remove", "size", "detail"] },
      { id: "ast", type: "rock", x: 232, y: 58, color: "#8D99A6", oy: -4, hr: 20, muts: ["remove", "size", "move"] },
      { id: "dot", type: "dot", x: 268, y: 122, tiny: true, hr: 18, muts: ["remove", "move"] },
    ],
    bg: (
      <>
        <rect width="400" height="280" fill="#0B1D3A" />
        {[[20, 30], [64, 212], [110, 130], [125, 172], [190, 255], [232, 92], [252, 28], [292, 162], [312, 255], [345, 75], [378, 182], [388, 30], [28, 108], [372, 258], [205, 205], [95, 35]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 1.2 : 1.8} fill="#FFFFFF" opacity="0.8" />
        ))}
      </>
    ),
  },

  room: {
    name: "おへや", emoji: "🛋️",
    build: (rng, pick) => [
      { id: "rw", type: "roomwindow", x: 80, y: 82, pal: "glass", color: PAL.glass[0], hr: 30, muts: ["color", "detail"] },
      { id: "pic2", type: "picture", x: 152, y: 76, pal: "door", color: pick(PAL.door), muts: ["color", "remove", "detail"] },
      { id: "clk", type: "clock", x: 212, y: 52, pal: "door", color: pick(PAL.door), muts: ["color", "size", "detail"] },
      { id: "pic", type: "picture", x: 292, y: 88, pal: "door", color: pick(PAL.door), muts: ["color", "remove", "detail"] },
      { id: "ibal", type: "balloon", x: 368, y: 118, pal: "balloon", color: pick(PAL.balloon), muts: ["color", "remove", "size", "detail"] },
      { id: "pl", type: "plant", x: 46, y: 246, pal: "foliage", color: pick(PAL.foliage), oy: -12, hr: 26, muts: ["color", "size"] },
      { id: "toy", type: "balltoy", x: 98, y: 253, pal: "balloon", color: pick(PAL.balloon), muts: ["color", "size", "remove", "detail"] },
      { id: "blk", type: "block", x: 140, y: 250, pal: "balloon", color: pick(PAL.balloon), text: "あ", alts: ["お", "め"], muts: ["text", "color", "remove"] },
      { id: "out", type: "outlet", x: 128, y: 199, tiny: true, hr: 20, muts: ["remove"] },
      { id: "shelf", type: "shelf", x: 240, y: 160, pal: "balloon", color: pick(PAL.balloon), hr: 24, muts: ["color", "remove", "detail"] },
      { id: "pic3", type: "picture", x: 352, y: 58, pal: "door", color: pick(PAL.door), muts: ["color", "remove", "detail"] },
      { id: "cat", type: "cat", x: 172, y: 230, pal: "cat", color: pick(PAL.cat), flip: rng() < 0.5, hr: 27, muts: ["color", "flip", "remove", "detail"] },
      { id: "yarn", type: "yarn", x: 205, y: 231, pal: "butterfly", color: pick(PAL.butterfly), hr: 20, muts: ["color", "remove", "size"] },
      { id: "cus", type: "cushion", x: 238, y: 213, pal: "butterfly", color: pick(PAL.butterfly), muts: ["color", "remove", "detail"] },
      { id: "rug", type: "rug", x: 212, y: 265, pal: "butterfly", color: pick(PAL.butterfly), hr: 30, muts: ["color", "size", "detail"] },
      { id: "bk", type: "books", x: 272, y: 246, pal: "door", color: pick(PAL.door), oy: -9, muts: ["color", "remove", "detail"] },
      { id: "tc", type: "car", x: 314, y: 262, s: 0.55, pal: "car", color: pick(PAL.car), flip: rng() < 0.5, hr: 20, muts: ["color", "flip", "remove", "detail"] },
      { id: "lmp", type: "lamp", x: 350, y: 240, pal: "sail", color: pick(PAL.sail), oy: -22, hr: 27, muts: ["color", "size"] },
    ],
    bg: (
      <>
        <rect width="400" height="280" fill="#F6E7CF" />
        <rect y="208" width="400" height="72" fill="#C89F76" />
        <line x1="0" y1="208" x2="400" y2="208" stroke="#A87F5C" strokeWidth="3" />
        {[80, 180, 280, 360].map((x) => (
          <line key={x} x1={x} y1="214" x2={x - 12} y2="280" stroke="#B58F68" strokeWidth="2" opacity="0.6" />
        ))}
      </>
    ),
  },

  snow: {
    name: "ゆきのひ", emoji: "⛄",
    build: (rng, pick) => [
      { id: "sm", type: "snowman", x: 100, y: 248, pal: "scarf", color: pick(PAL.scarf), oy: -20, hr: 30, muts: ["color", "size", "detail"] },
      { id: "sm2", type: "snowman", x: 332, y: 254, s: 0.65, pal: "scarf", color: pick(PAL.scarf), oy: -13, hr: 23, muts: ["color", "size", "detail", "remove"] },
      { id: "b3", type: "bird", x: 55, y: 45, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "fire", type: "fire", x: 262, y: 260, oy: -7, hr: 21, muts: ["remove", "size"] },
      { id: "sb", type: "snowball", x: 52, y: 262, oy: -6, muts: ["size", "remove"] },
      { id: "st1", type: "snowtree", x: 38, y: 205, s: 1, oy: -22, hr: 28, muts: ["size"] },
      { id: "st2", type: "snowtree", x: 180, y: 200, s: 0.85, oy: -19, hr: 25, muts: ["size", "remove"] },
      { id: "st3", type: "snowtree", x: 368, y: 208, s: 0.75, oy: -17, hr: 23, muts: ["size", "remove"] },
      { id: "fl1", type: "snowflake", x: 145, y: 58, muts: ["remove", "move", "size"] },
      { id: "fl2", type: "snowflake", x: 215, y: 105, muts: ["remove", "move", "size"] },
      { id: "fl3", type: "snowflake", x: 60, y: 95, muts: ["remove", "move", "size"] },
      { id: "fl4", type: "snowflake", x: 352, y: 62, muts: ["remove", "move", "size"] },
      { id: "b1", type: "bird", x: 328, y: 92, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "b2", type: "bird", x: 255, y: 48, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "sled", type: "sled", x: 158, y: 258, pal: "car", color: pick(PAL.car), muts: ["color", "remove"] },
      { id: "ssign", type: "sign", x: 222, y: 256, text: "ゆき", alts: ["ゆま", "わき", "ゆぎ"], oy: -15, hr: 26, muts: ["text", "remove"] },
      { id: "ch", type: "chimney", x: 296, y: 112, oy: 12, muts: ["remove"] },
      { id: "win", type: "window", x: 252, y: 168, pal: "glass", color: PAL.glass[1], muts: ["color", "detail"] },
      { id: "door", type: "door", x: 284, y: 168, pal: "door", color: pick(PAL.door), oy: 14, muts: ["color", "detail"] },
      { id: "dot", type: "dot", x: 300, y: 30, tiny: true, hr: 18, muts: ["remove", "move"] },
    ],
    bg: (
      <>
        <rect width="400" height="280" fill="#C9DEEF" />
        <rect y="195" width="400" height="85" fill="#FFFFFF" />
        <path d="M0 195 Q 100 188 200 195 T 400 195 L 400 205 L 0 205 Z" fill="#EDF4FA" />
        <rect x="232" y="145" width="84" height="55" fill="#EAD9C0" stroke="#C4A882" strokeWidth="2" />
        <polygon points="222,145 326,145 274,102" fill="#5C7A99" stroke="#46617D" strokeWidth="2" />
        <polygon points="228,142 320,142 274,105" fill="#FFFFFF" opacity="0.9" />
        {[[30, 40], [90, 150], [250, 60], [380, 120], [130, 130], [370, 175]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2" fill="#FFFFFF" opacity="0.9" />
        ))}
      </>
    ),
  },

  town: {
    name: "まち", emoji: "🏙️",
    build: (rng, pick) => [
      { id: "sun", type: "sun", x: 358, y: 40, muts: ["size", "detail"] },
      { id: "c1", type: "cloud", x: 160, y: 38, muts: ["size", "remove", "move"] },
      { id: "c2", type: "cloud", x: 60, y: 48, muts: ["size", "remove", "move"] },
      { id: "b1", type: "bird", x: 200, y: 62, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "b2", type: "bird", x: 255, y: 42, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "ibal", type: "balloon", x: 315, y: 112, pal: "balloon", color: pick(PAL.balloon), muts: ["color", "remove", "size", "detail"] },
      { id: "w1", type: "window", x: 62, y: 128, pal: "glass", color: pick(PAL.glass), muts: ["color", "detail"] },
      { id: "w2", type: "window", x: 62, y: 172, pal: "glass", color: pick(PAL.glass), muts: ["color", "detail"] },
      { id: "w3", type: "window", x: 157, y: 145, pal: "glass", color: pick(PAL.glass), muts: ["color", "detail"] },
      { id: "w4", type: "window", x: 252, y: 105, pal: "glass", color: pick(PAL.glass), muts: ["color", "detail"] },
      { id: "w5", type: "window", x: 252, y: 145, pal: "glass", color: pick(PAL.glass), muts: ["color", "detail"] },
      { id: "shop", type: "shopsign", x: 252, y: 196, pal: "door", color: pick(PAL.door), text: "パン", alts: ["バン", "パソ", "ペン"], muts: ["text", "color"] },
      { id: "door", type: "door", x: 157, y: 178, pal: "door", color: pick(PAL.door), oy: 14, muts: ["color", "detail"] },
      { id: "stree", type: "tree", x: 203, y: 226, pal: "foliage", color: pick(PAL.foliage), s: 0.55, oy: -23, hr: 23, muts: ["color", "size", "detail"] },
      { id: "dog", type: "dog", x: 120, y: 220, pal: "cat", color: pick(PAL.cat), flip: rng() < 0.5, hr: 24, muts: ["color", "flip", "remove", "detail"] },
      { id: "hyd", type: "hydrant", x: 40, y: 220, pal: "car", color: "#E63946", hr: 21, muts: ["color", "remove", "size"] },
      { id: "ant", type: "antenna", x: 288, y: 60, tiny: true, hr: 20, muts: ["remove", "size"] },
      { id: "car1", type: "car", x: 88, y: 250, pal: "car", color: pick(PAL.car), flip: rng() < 0.5, hr: 27, muts: ["color", "flip", "move", "detail"] },
      { id: "car2", type: "car", x: 272, y: 250, pal: "car", color: pick(PAL.car), flip: rng() < 0.5, hr: 27, muts: ["color", "flip", "move", "detail"] },
      { id: "tr", type: "traffic", x: 348, y: 226, pal: "traffic", color: pick(PAL.traffic), oy: -50, hr: 26, muts: ["color"] },
      { id: "dash", type: "dash", x: 195, y: 253, tiny: true, hr: 22, muts: ["remove"] },
    ],
    bg: (
      <>
        <rect width="400" height="280" fill="#AEE3F5" />
        <rect x="22" y="95" width="82" height="130" fill="#F5D0C5" stroke="#D9A79A" strokeWidth="2" />
        <rect x="16" y="88" width="94" height="10" fill="#C98878" />
        <rect x="120" y="115" width="74" height="110" fill="#CDE7D8" stroke="#A5C9B5" strokeWidth="2" />
        <rect x="114" y="108" width="86" height="10" fill="#8FB8A0" />
        <rect x="212" y="75" width="80" height="150" fill="#D6DDF0" stroke="#AFBBDD" strokeWidth="2" />
        <rect x="206" y="68" width="92" height="10" fill="#96A3CC" />
        <rect y="225" width="400" height="55" fill="#5F6672" />
        {[20, 100, 260, 340].map((x) => (
          <rect key={x} x={x} y="251" width="30" height="4" rx="2" fill="#E8E8E8" />
        ))}
        <rect y="218" width="400" height="9" fill="#9CA3AF" />
      </>
    ),
  },

  tennis: {
    name: "テニス", emoji: "🎾",
    build: (rng, pick) => [
      { id: "sun", type: "sun", x: 48, y: 40, muts: ["size", "detail"] },
      { id: "c1", type: "cloud", x: 150, y: 38, muts: ["size", "remove", "move"] },
      { id: "c2", type: "cloud", x: 320, y: 45, muts: ["size", "remove", "move"] },
      { id: "b1", type: "bird", x: 255, y: 50, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "b2", type: "bird", x: 95, y: 62, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "sb", type: "scoreboard", x: 200, y: 68, text: "2-1", alts: ["2-4", "5-1", "2-7"], hr: 26, muts: ["text"] },
      { id: "pl1", type: "player", x: 105, y: 226, item: "racket", pal: "sail", color: pick(PAL.sail), flip: false, oy: -8, hr: 27, muts: ["color", "flip", "move"] },
      { id: "pl2", type: "player", x: 300, y: 224, item: "racket", pal: "sail", color: pick(PAL.sail), flip: true, oy: -8, hr: 27, muts: ["color", "flip", "move"] },
      { id: "tb", type: "tball", x: 165, y: 170, tiny: true, hr: 18, muts: ["remove", "move", "size"] },
      { id: "rk", type: "racket", x: 52, y: 262, hr: 22, muts: ["remove", "size", "move"] },
      { id: "bench", type: "bench", x: 350, y: 266, pal: "door", color: "#C97B4A", oy: -4, hr: 22, muts: ["color", "remove", "size"] },
      { id: "flag", type: "flag", x: 372, y: 98, pal: "balloon", color: pick(PAL.balloon), flip: rng() < 0.5, muts: ["color", "flip", "remove"] },
    ],
    bg: (
      <>
        <rect width="400" height="280" fill="#AEE3F5" />
        <rect y="88" width="400" height="192" fill="#4C9A2A" />
        <rect x="30" y="108" width="340" height="144" fill="#2A6F97" />
        <rect x="30" y="108" width="340" height="144" fill="none" stroke="#FFFFFF" strokeWidth="3" />
        <line x1="115" y1="108" x2="115" y2="252" stroke="#FFFFFF" strokeWidth="2" />
        <line x1="285" y1="108" x2="285" y2="252" stroke="#FFFFFF" strokeWidth="2" />
        <line x1="30" y1="180" x2="370" y2="180" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />
        <rect x="197" y="104" width="6" height="150" fill="#E8ECEF" />
        <rect x="194" y="102" width="12" height="5" rx="2" fill="#FFFFFF" />
      </>
    ),
  },

  baseball: {
    name: "やきゅう", emoji: "⚾",
    build: (rng, pick) => [
      { id: "sun", type: "sun", x: 355, y: 38, muts: ["size", "detail"] },
      { id: "c1", type: "cloud", x: 90, y: 40, muts: ["size", "remove", "move"] },
      { id: "c2", type: "cloud", x: 230, y: 32, muts: ["size", "remove", "move"] },
      { id: "b1", type: "bird", x: 150, y: 65, flip: rng() < 0.5, muts: ["flip", "remove", "move"] },
      { id: "sb", type: "scoreboard", x: 62, y: 85, text: "3-2", alts: ["3-5", "8-2", "2-3"], hr: 26, muts: ["text"] },
      { id: "flagL", type: "flag", x: 28, y: 112, pal: "balloon", color: pick(PAL.balloon), flip: rng() < 0.5, muts: ["color", "flip", "remove"] },
      { id: "flagR", type: "flag", x: 375, y: 112, pal: "balloon", color: pick(PAL.balloon), flip: rng() < 0.5, muts: ["color", "flip", "remove"] },
      { id: "fsign", type: "shopsign", x: 298, y: 124, pal: "door", color: pick(PAL.door), text: "がんばれ", alts: ["かんばれ", "がんぱれ"], hr: 26, muts: ["text", "color"] },
      { id: "batter", type: "player", x: 160, y: 246, item: "bat", pal: "sail", color: pick(PAL.sail), flip: false, oy: -8, hr: 27, muts: ["color", "flip", "move"] },
      { id: "pitcher", type: "player", x: 200, y: 178, item: "glove", pal: "sail", color: pick(PAL.sail), flip: rng() < 0.5, oy: -8, hr: 27, muts: ["color", "flip", "move"] },
      { id: "fielder", type: "player", x: 322, y: 204, item: "glove", pal: "sail", color: pick(PAL.sail), flip: true, oy: -8, hr: 27, muts: ["color", "flip", "move"] },
      { id: "bb", type: "bball", x: 235, y: 208, tiny: true, hr: 18, muts: ["remove", "move", "size"] },
      { id: "glv", type: "glove", x: 70, y: 250, pal: "door", color: "#B5651D", hr: 22, muts: ["color", "remove", "size"] },
    ],
    bg: (
      <>
        <rect width="400" height="280" fill="#AEE3F5" />
        <rect y="118" width="400" height="162" fill="#6BA368" />
        <rect y="112" width="400" height="12" fill="#2E6B4F" />
        <polygon points="200,272 318,212 200,150 82,212" fill="#D9955F" />
        <ellipse cx="200" cy="182" rx="16" ry="7" fill="#C9854F" />
        <rect x="313" y="207" width="9" height="9" fill="#FFFFFF" transform="rotate(45 317.5 211.5)" />
        <rect x="195" y="146" width="9" height="9" fill="#FFFFFF" transform="rotate(45 199.5 150.5)" />
        <rect x="78" y="207" width="9" height="9" fill="#FFFFFF" transform="rotate(45 82.5 211.5)" />
        <polygon points="195,263 205,263 205,268 200,272 195,268" fill="#FFFFFF" />
      </>
    ),
  },

  classroom: {
    name: "きょうしつ", emoji: "🏫",
    build: (rng, pick) => [
      { id: "clk", type: "clock", x: 200, y: 25, pal: "door", color: pick(PAL.door), muts: ["color", "size", "detail"] },
      { id: "btxt", type: "boardtext", x: 200, y: 92, text: "こくご", alts: ["こくこ", "ごくご"], hr: 32, muts: ["text"] },
      { id: "chalk", type: "chalk", x: 135, y: 136, tiny: true, hr: 18, muts: ["remove", "move"] },
      { id: "rw", type: "roomwindow", x: 45, y: 85, pal: "glass", color: PAL.glass[0], hr: 30, muts: ["color", "detail"] },
      { id: "pic", type: "picture", x: 340, y: 62, pal: "door", color: pick(PAL.door), muts: ["color", "remove", "detail"] },
      { id: "globe", type: "globe", x: 340, y: 176, oy: -5, hr: 22, muts: ["size", "remove", "detail"] },
      { id: "pl", type: "plant", x: 38, y: 248, pal: "foliage", color: pick(PAL.foliage), oy: -12, hr: 26, muts: ["color", "size"] },
      { id: "desk1", type: "desk", x: 105, y: 245, pal: "balloon", color: pick(PAL.balloon), flip: false, oy: -12, hr: 28, muts: ["color", "flip"] },
      { id: "desk2", type: "desk", x: 205, y: 248, pal: "balloon", color: pick(PAL.balloon), flip: rng() < 0.5, oy: -12, hr: 28, muts: ["color", "flip"] },
      { id: "bag", type: "bag", x: 272, y: 252, pal: "balloon", color: pick(PAL.balloon), oy: -8, hr: 22, muts: ["color", "remove", "size"] },
      { id: "bk", type: "books", x: 325, y: 256, pal: "door", color: pick(PAL.door), oy: -9, muts: ["color", "remove", "detail"] },
      { id: "pen", type: "pencil", x: 155, y: 263, tiny: true, hr: 18, muts: ["remove", "move"] },
    ],
    bg: (
      <>
        <rect width="400" height="280" fill="#F9F3E3" />
        <rect y="215" width="400" height="65" fill="#D9B98C" />
        <line x1="0" y1="215" x2="400" y2="215" stroke="#BE9B6E" strokeWidth="3" />
        <rect x="105" y="50" width="190" height="82" rx="4" fill="#2E6B4F" stroke="#8B5A2B" strokeWidth="6" />
        <rect x="112" y="134" width="176" height="6" rx="2" fill="#8B5A2B" />
        <rect x="308" y="186" width="66" height="29" fill="#C9A66B" stroke="#A8824B" strokeWidth="2" />
        <line x1="341" y1="186" x2="341" y2="215" stroke="#A8824B" strokeWidth="2" />
      </>
    ),
  },
};

// ================= scene generation =================
function subtleOptions(obj) {
  const o = [];
  if (obj.muts.includes("detail")) o.push("detail");
  if (obj.muts.includes("text")) o.push("text");
  if (obj.color && obj.type !== "traffic") o.push("shade");
  if (obj.muts.includes("size")) o.push("sizeS");
  if (obj.muts.includes("move")) o.push("moveS");
  if (obj.tiny && obj.muts.includes("remove")) o.push("remove");
  return o;
}

function makeScene(seed, sceneKey, diffCount, subtleCount = 0) {
  const rng = mulberry32(seed);
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const objects = SCENES[sceneKey].build(rng, pick);

  const candidates = [...objects];
  const diffs = {};
  const n = Math.min(diffCount, candidates.length);
  for (let i = 0; i < n; i++) {
    const wantSubtle = i >= n - subtleCount;
    let pool = candidates;
    if (wantSubtle) {
      const sp = candidates.filter((c) => subtleOptions(c).length);
      if (sp.length) pool = sp;
    }
    const obj = pool[Math.floor(rng() * pool.length)];
    candidates.splice(candidates.indexOf(obj), 1);

    let mut;
    let payload = {};
    const subs = subtleOptions(obj);
    if (wantSubtle && subs.length) {
      const m = subs[Math.floor(rng() * subs.length)];
      if (m === "shade") {
        mut = "shade";
        payload.color = shadeColor(obj.color, rng() < 0.5 ? 0.78 : 1.25);
      } else if (m === "sizeS") {
        mut = "size";
        payload.scale = rng() < 0.5 ? 0.84 : 1.18;
      } else if (m === "moveS") {
        mut = "move";
        payload.dx = (rng() < 0.5 ? -1 : 1) * (8 + rng() * 4);
        payload.dy = (rng() < 0.5 ? -1 : 1) * (3 + rng() * 3);
      } else {
        mut = m;
        if (m === "text") payload.text = obj.alts[Math.floor(rng() * obj.alts.length)];
      }
    } else {
      mut = obj.muts[Math.floor(rng() * obj.muts.length)];
      if (mut === "color") payload.color = pickOther(rng, palFor(obj), obj.color);
      else if (mut === "size") payload.scale = rng() < 0.5 ? 0.7 : 1.34;
      else if (mut === "move") {
        payload.dx = (rng() < 0.5 ? -1 : 1) * (15 + rng() * 8);
        payload.dy = (rng() < 0.5 ? -1 : 1) * (4 + rng() * 6);
      } else if (mut === "text") {
        payload.text = obj.alts[Math.floor(rng() * obj.alts.length)];
      }
    }
    diffs[obj.id] = { type: mut, ...payload };
  }
  return { objects, diffs };
}

// ================= shape renderer =================
function Shape({ obj, mut }) {
  const color = mut?.type === "color" || mut?.type === "shade" ? mut.color : obj.color;
  const flip = mut?.type === "flip" ? !obj.flip : obj.flip;
  const det = mut?.type === "detail";
  const txt = mut?.type === "text" ? mut.text : obj.text;
  const F = flip ? "scale(-1,1)" : undefined;

  switch (obj.type) {
    case "sun": {
      const rays = det ? 6 : 8;
      return (
        <g>
          {[...Array(rays)].map((_, i) => {
            const a = (i * 2 * Math.PI) / rays;
            return <line key={i} x1={Math.cos(a) * 22} y1={Math.sin(a) * 22} x2={Math.cos(a) * 30} y2={Math.sin(a) * 30} stroke="#FFB703" strokeWidth="4" strokeLinecap="round" />;
          })}
          <circle r="17" fill="#FFD23F" stroke="#FFB703" strokeWidth="2" />
        </g>
      );
    }
    case "cloud":
      return (
        <g fill="#FFFFFF" opacity="0.95">
          <ellipse rx="22" ry="12" /><ellipse cx="-15" cy="4" rx="13" ry="9" /><ellipse cx="15" cy="4" rx="14" ry="9" />
        </g>
      );
    case "bird":
      return (
        <g transform={F}>
          <path d="M -12 4 Q -6 -6 0 0 Q 5 -10 11 -5" fill="none" stroke="#2B2D42" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case "balloon":
      return (
        <g>
          <path d="M 0 16 Q 4 30 -3 44" fill="none" stroke="#555" strokeWidth="1.5" />
          <ellipse rx="13" ry="16" fill={color} />
          {!det && <ellipse cx="-4" cy="-5" rx="4" ry="6" fill="#FFFFFF" opacity="0.35" />}
          <path d="M -4 15 L 4 15 L 0 21 Z" fill={color} />
        </g>
      );
    case "butterfly":
      return (
        <g transform={F}>
          <ellipse cx="-8" cy="-4" rx="9.5" ry="7" fill={color} transform="rotate(-20 -8 -4)" />
          <ellipse cx="7" cy="-2" rx="6" ry="4.5" fill={color} transform="rotate(20 7 -2)" opacity="0.85" />
          {det && <><circle cx="-8" cy="-4" r="2" fill="#FFFFFF" /><circle cx="8" cy="-4" r="2" fill="#FFFFFF" /></>}
          <rect x="-1.5" y="-7" width="3" height="14" rx="1.5" fill="#2B2D42" />
        </g>
      );
    case "bee":
      return (
        <g transform={F}>
          <ellipse cx="-3" cy="-7" rx="5" ry="3.5" fill="#FFFFFF" opacity="0.85" />
          <ellipse cx="3" cy="-7" rx="5" ry="3.5" fill="#FFFFFF" opacity="0.85" />
          <ellipse rx="8" ry="5.5" fill="#FFD23F" />
          <rect x="-2" y="-5.5" width="3.2" height="11" rx="1.5" fill="#222" />
          <rect x="3.5" y="-4.5" width="2.8" height="9" rx="1.4" fill="#222" />
          {det && <rect x="-6.5" y="-4.5" width="2.6" height="9" rx="1.3" fill="#222" />}
          <circle cx="-9" cy="0" r="3.2" fill="#222" />
        </g>
      );
    case "kite":
      return (
        <g transform={F}>
          <path d="M0 14 Q7 24 0 32 Q-7 40 3 48" fill="none" stroke="#555" strokeWidth="1.5" />
          <polygon points="0,-15 11,0 0,15 -11,0" fill={color} stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" />
          <line x1="0" y1="-15" x2="0" y2="15" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" />
          <line x1="-11" y1="0" x2="11" y2="0" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" />
          {!det && <path d={starPath(3.5, 1.5)} fill="#FFD23F" transform="translate(0,30)" />}
        </g>
      );
    case "tree":
      return (
        <g transform={`scale(${obj.s || 1})`}>
          <rect x="-6" y="-42" width="12" height="42" rx="3" fill="#8B5A2B" />
          <circle cy="-56" r="26" fill={color} />
          <circle cx="-18" cy="-44" r="16" fill={color} />
          <circle cx="18" cy="-44" r="16" fill={color} />
          {det && <><circle cx="-10" cy="-54" r="3.5" fill="#E63946" /><circle cx="13" cy="-46" r="3.5" fill="#E63946" /></>}
        </g>
      );
    case "bush":
      return (
        <g>
          <circle cx="-11" cy="-7" r="10" fill={color} />
          <circle cx="11" cy="-7" r="10" fill={color} />
          <circle cy="-13" r="11" fill={color} />
          {!det && <><circle cx="-4" cy="-14" r="2" fill="#E63946" /><circle cx="7" cy="-8" r="2" fill="#E63946" /></>}
        </g>
      );
    case "chimney":
      return (
        <g>
          <rect x="-7" y="0" width="14" height="26" fill="#A44A3F" />
          <rect x="-9" y="-4" width="18" height="6" rx="2" fill="#7A2E28" />
        </g>
      );
    case "window":
      return (
        <g>
          <rect x="-10" y="-10" width="20" height="20" rx="2" fill={color} stroke="#5C4033" strokeWidth="2.5" />
          <line x1="0" y1="-10" x2="0" y2="10" stroke="#5C4033" strokeWidth="1.5" />
          {!det && <line x1="-10" y1="0" x2="10" y2="0" stroke="#5C4033" strokeWidth="1.5" />}
        </g>
      );
    case "door":
      return (
        <g>
          <rect x="-9" y="-4" width="18" height="36" rx="4" fill={color} stroke="#5C4033" strokeWidth="1.5" />
          <circle cx={det ? -5 : 5} cy="15" r="1.8" fill="#FFD23F" />
        </g>
      );
    case "flower": {
      const petals = det ? 6 : 5;
      return (
        <g>
          <line x1="0" y1="0" x2="0" y2="-16" stroke="#4C9A2A" strokeWidth="2.5" />
          {[...Array(petals)].map((_, i) => {
            const a = (i * 2 * Math.PI) / petals - Math.PI / 2;
            return <circle key={i} cx={Math.cos(a) * 6} cy={-16 + Math.sin(a) * 6} r="4.5" fill={color} />;
          })}
          <circle cy="-16" r="3.5" fill="#FFD23F" />
        </g>
      );
    }
    case "sign":
      return (
        <g>
          <line x1="0" y1="10" x2="0" y2="-6" stroke="#8B5A2B" strokeWidth="3.5" />
          <rect x="-28" y="-28" width="56" height="23" rx="4" fill="#C97B4A" stroke="#8B5A2B" strokeWidth="2" />
          <text y="-11" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FFF7EC" fontFamily={TXT_FONT}>{txt}</text>
        </g>
      );
    // ---- beach ----
    case "sailboat":
      return (
        <g transform={F}>
          <line x1="0" y1="2" x2="0" y2="-30" stroke="#5C4033" strokeWidth="2" />
          <polygon points="2,-30 2,-4 20,-7" fill={color} />
          {det && <circle cx="8" cy="-13" r="3" fill="#FFFFFF" />}
          <polygon points="-2,-28 -2,-6 -14,-8" fill="#FFFFFF" stroke="#D9D9D9" />
          <path d="M-20 2 L20 2 L13 12 L-13 12 Z" fill="#8B5A2B" />
        </g>
      );
    case "fish":
      return (
        <g transform={F}>
          <polygon points="8,0 18,-7 18,7" fill={color} />
          <ellipse rx="11" ry="6.5" fill={color} />
          <circle cx="-5" cy="-1.5" r={det ? 3 : 1.7} fill="#fff" /><circle cx="-5" cy="-1.5" r={det ? 1.5 : 0.8} fill="#222" />
        </g>
      );
    case "crab":
      return (
        <g>
          <line x1="-9" y1="2" x2="-15" y2="7" stroke={color} strokeWidth="2.5" /><line x1="9" y1="2" x2="15" y2="7" stroke={color} strokeWidth="2.5" />
          <line x1="-10" y1="-2" x2="-16" y2="0" stroke={color} strokeWidth="2.5" /><line x1="10" y1="-2" x2="16" y2="0" stroke={color} strokeWidth="2.5" />
          <circle cx="-11" cy="-9" r="4.5" fill={color} /><circle cx="11" cy="-9" r="4.5" fill={color} />
          <ellipse rx="11" ry="8" fill={color} />
          <circle cx="-4" cy="-3" r={det ? 2.7 : 1.6} fill="#fff" /><circle cx="4" cy="-3" r={det ? 2.7 : 1.6} fill="#fff" />
          <circle cx="-4" cy="-3" r={det ? 1.4 : 0.8} fill="#222" /><circle cx="4" cy="-3" r={det ? 1.4 : 0.8} fill="#222" />
        </g>
      );
    case "starfish":
      return <path d={starPath(12, 5, det ? 6 : 5)} fill={color} stroke="rgba(0,0,0,0.15)" strokeWidth="1.5" />;
    case "shell":
      return (
        <g>
          <path d="M-10 4 A10 10 0 0 1 10 4 Z" fill={color} />
          <line x1="0" y1="4" x2="0" y2="-6" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" />
          <line x1="0" y1="4" x2="-6" y2="-4" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" />
          <line x1="0" y1="4" x2="6" y2="-4" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" />
          {det && <><line x1="0" y1="4" x2="-9" y2="1" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" /><line x1="0" y1="4" x2="9" y2="1" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" /></>}
        </g>
      );
    case "beachball":
      return (
        <g>
          <circle r="11" fill="#FFFFFF" stroke="#DDD" />
          <path d="M0 -11 A11 11 0 0 1 0 11 A17 17 0 0 0 0 -11" fill={color} />
          <path d="M0 -11 A11 11 0 0 0 0 11 A17 17 0 0 1 0 -11" fill={color} opacity="0.55" />
        </g>
      );
    case "umbrella":
      return (
        <g>
          <line x1="0" y1="16" x2="0" y2="-14" stroke="#5C4033" strokeWidth="2.5" />
          <path d="M-20 -8 A20 20 0 0 1 20 -8 Z" fill={color} />
          {det && <line x1="0" y1="-27" x2="0" y2="-8" stroke="#FFFFFF" strokeWidth="4" opacity="0.75" />}
          <path d="M-20 -8 Q -10 -13 0 -8 Q 10 -13 20 -8" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="2" />
        </g>
      );
    case "palm":
      return (
        <g transform={`scale(${obj.s || 1})`}>
          <path d="M0 0 Q5 -20 0 -40" stroke="#8B5A2B" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M0 -40 Q-16 -50 -28 -40 Q-14 -42 0 -36 Z" fill="#4C9A2A" />
          <path d="M0 -40 Q16 -50 28 -40 Q14 -42 0 -36 Z" fill="#4C9A2A" />
          <path d="M0 -40 Q-10 -56 -22 -54 Q-8 -48 0 -38 Z" fill="#7CB342" />
          <path d="M0 -40 Q10 -56 22 -54 Q8 -48 0 -38 Z" fill="#7CB342" />
          <circle cx="-4" cy="-36" r="3" fill="#8B5A2B" /><circle cx="4" cy="-36" r="3" fill="#8B5A2B" />
        </g>
      );
    // ---- space ----
    case "ringplanet":
      return (
        <g>
          <circle r="17" fill={color} />
          <circle cx="-5" cy="-4" r="4" fill="rgba(0,0,0,0.15)" /><circle cx="6" cy="5" r="3" fill="rgba(0,0,0,0.15)" />
          <ellipse rx="27" ry="7" fill="none" stroke="#F4E1B9" strokeWidth="3.5" transform={`rotate(${det ? 18 : -18})`} />
        </g>
      );
    case "planet": {
      const r = obj.r || 12;
      return (
        <g>
          <circle r={r} fill={color} />
          <circle cx={-r * 0.3} cy={-r * 0.3} r={r * 0.28} fill="rgba(0,0,0,0.18)" />
          <circle cx={r * 0.35} cy={r * 0.3} r={r * 0.2} fill="rgba(0,0,0,0.18)" />
          {det && <circle cx={r * 0.15} cy={-r * 0.6} r={r * 0.16} fill="rgba(0,0,0,0.18)" />}
        </g>
      );
    }
    case "rocket":
      return (
        <g>
          <polygon points="-8,10 -15,21 -8,17" fill="#E63946" />
          <polygon points="8,10 15,21 8,17" fill="#E63946" />
          <path d="M0 -24 Q11 -8 8 13 L-8 13 Q-11 -8 0 -24" fill="#E8ECEF" stroke="#B0B7BD" strokeWidth="1.5" />
          <circle cy="-6" r="4.5" fill="#5BC0EB" stroke="#2B6E8F" strokeWidth="1.5" />
          {det && <circle cy="3" r="2.4" fill="#5BC0EB" stroke="#2B6E8F" strokeWidth="1.2" />}
          <text y="10.5" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#2B6E8F" fontFamily={TXT_FONT}>{txt}</text>
          <path d="M-4 13 Q0 24 4 13 Z" fill="#FF9F1C" />
        </g>
      );
    case "satellite":
      return (
        <g>
          <rect x="-19" y="-4" width="12" height="9" rx="1" fill="#2A6F97" stroke="#1B4965" />
          <rect x="7" y="-4" width="12" height="9" rx="1" fill="#2A6F97" stroke="#1B4965" />
          <rect x="-5" y="-7" width="10" height="14" rx="2" fill="#C0C7CE" stroke="#8D99A6" />
          <line x1="0" y1="-7" x2="0" y2="-13" stroke="#C0C7CE" strokeWidth="2" />
          <circle cy="-14" r="2.2" fill={det ? "#4C9A2A" : "#E63946"} />
        </g>
      );
    case "ufo":
      return (
        <g>
          <path d="M -9 -5 A 9 8 0 0 1 9 -5 Z" fill="#9AD1D4" opacity="0.9" />
          <ellipse rx="18" ry="7" fill={color} />
          <circle cx="-9" cy="1" r="1.9" fill="#FFD23F" />
          {!det && <circle cx="0" cy="2.5" r="1.9" fill="#FFD23F" />}
          <circle cx="9" cy="1" r="1.9" fill="#FFD23F" />
        </g>
      );
    case "moon":
      return (
        <g>
          <circle r="15" fill="#EDE6D6" />
          <circle cx="-4" cy="-4" r="3.5" fill="#D6CDB8" /><circle cx="6" cy="4" r="2.5" fill="#D6CDB8" /><circle cx="2" cy="-8" r="1.8" fill="#D6CDB8" />
          {det && <circle cx="-7" cy="6" r="2.2" fill="#D6CDB8" />}
        </g>
      );
    case "bigstar":
      return <path d={starPath(10, 4.2, det ? 6 : 5)} fill={color} />;
    case "comet":
      return (
        <g transform={F}>
          <polygon points="2,0 30,-10 26,3" fill="#FFD23F" opacity="0.45" />
          <circle r="6.5" fill="#FFD23F" />
        </g>
      );
    // ---- room ----
    case "roomwindow":
      return (
        <g>
          <rect x="-19" y="-23" width="38" height="46" rx="3" fill={color} stroke="#8B5A2B" strokeWidth="4" />
          <line x1="0" y1="-23" x2="0" y2="23" stroke="#8B5A2B" strokeWidth="2.5" />
          {!det && <line x1="-19" y1="0" x2="19" y2="0" stroke="#8B5A2B" strokeWidth="2.5" />}
        </g>
      );
    case "clock":
      return (
        <g>
          <circle r="13" fill="#FFFFFF" stroke={color} strokeWidth="4" />
          <line x1="0" y1="0" x2="0" y2="-7" stroke="#333" strokeWidth="2" strokeLinecap="round" />
          <line x1="0" y1="0" x2={det ? -5 : 5} y2="2" stroke="#333" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "picture":
      return (
        <g>
          <rect x="-15" y="-12" width="30" height="24" rx="2" fill={color} />
          <rect x="-11" y="-8" width="22" height="16" fill="#FDF6EC" />
          <polygon points="-8,6 -2,-3 4,6" fill="#7CB342" />
          {!det && <circle cx="6" cy="-3" r="2.2" fill="#FFD23F" />}
        </g>
      );
    case "block":
      return (
        <g>
          <rect x="-11" y="-11" width="22" height="22" rx="3" fill={color} stroke="rgba(0,0,0,0.2)" strokeWidth="2" />
          <text y="4.5" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF" fontFamily={TXT_FONT}>{txt}</text>
        </g>
      );
    case "plant":
      return (
        <g>
          <ellipse cx="0" cy="-20" rx="6" ry="13" fill={color} />
          <ellipse cx="-8" cy="-15" rx="5" ry="11" fill={color} transform="rotate(-28 -8 -15)" />
          <ellipse cx="8" cy="-15" rx="5" ry="11" fill={color} transform="rotate(28 8 -15)" />
          <path d="M-9 -3 L9 -3 L6 10 L-6 10 Z" fill="#C97B4A" />
        </g>
      );
    case "cat":
      return (
        <g transform={F}>
          <path d="M14 3 Q25 1 23 -9" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="4" cy="4" rx="13" ry="9" fill={color} />
          <circle cx="-9" cy="-6" r="8.5" fill={color} />
          <polygon points="-15,-11 -14,-20 -9,-13" fill={color} />
          <polygon points="-3,-11 -4,-20 -9,-13" fill={color} />
          <circle cx="-12" cy="-7" r={det ? 2.3 : 1.2} fill="#222" /><circle cx="-6" cy="-7" r={det ? 2.3 : 1.2} fill="#222" />
        </g>
      );
    case "cushion":
      return (
        <g>
          <rect x="-14" y="-9" width="28" height="18" rx="8" fill={color} />
          {!det && <circle r="2.4" fill="rgba(0,0,0,0.25)" />}
        </g>
      );
    case "lamp":
      return (
        <g>
          <path d="M-13 -28 L13 -28 L8 -46 L-8 -46 Z" fill={color} />
          <line x1="0" y1="-28" x2="0" y2="0" stroke="#6B4F3A" strokeWidth="3" />
          <ellipse cy="1" rx="9" ry="3" fill="#6B4F3A" />
        </g>
      );
    case "books":
      return (
        <g>
          <rect x="-14" y="-4" width="28" height="7" rx="2" fill={det ? "#5A7302" : "#1D6FB8"} />
          <rect x="-12" y="-11" width="24" height="7" rx="2" fill={det ? "#1D6FB8" : "#5A7302"} />
          <rect x="-13" y="-18" width="26" height="7" rx="2" fill={color} />
        </g>
      );
    case "balltoy":
      return (
        <g>
          <circle r="10" fill={color} />
          <path d="M-10 0 Q0 -6 10 0 Q0 6 -10 0" fill="#FFFFFF" opacity="0.75" />
          {det ? <path d={starPath(4, 1.8)} fill="#FFD23F" /> : <circle r="3" fill="#FFD23F" />}
        </g>
      );
    case "rug":
      return (
        <g>
          <ellipse rx="34" ry="11" fill={color} opacity="0.9" />
          {!det && <ellipse rx="23" ry="7" fill="none" stroke="#FFFFFF" strokeWidth="2" opacity="0.7" />}
        </g>
      );
    // ---- snow ----
    case "snowman":
      return (
        <g transform={`scale(${obj.s || 1})`}>
          <circle cy="-11" r="13" fill="#FFFFFF" stroke="#D7E3EA" strokeWidth="1.5" />
          <circle cy="-32" r="9.5" fill="#FFFFFF" stroke="#D7E3EA" strokeWidth="1.5" />
          <rect x="-9" y="-25" width="18" height="5" rx="2.5" fill={color} />
          <circle cx="-3" cy="-34" r={det ? 2.1 : 1.2} fill="#222" /><circle cx="3" cy="-34" r={det ? 2.1 : 1.2} fill="#222" />
          <polygon points="0,-31 9,-29.5 0,-28.5" fill="#FF9F1C" />
          <line x1="-12" y1="-16" x2="-24" y2="-24" stroke="#8B5A2B" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="12" y1="-16" x2="24" y2="-24" stroke="#8B5A2B" strokeWidth="2.5" strokeLinecap="round" />
          <circle cy="-14" r="1.4" fill="#555" /><circle cy="-8" r="1.4" fill="#555" />
        </g>
      );
    case "snowball":
      return (
        <g>
          <ellipse cy="2" rx="12" ry="3.5" fill="rgba(70,97,125,0.12)" />
          <circle cy="-6" r="9" fill="#FFFFFF" stroke="#C6D8E6" strokeWidth="1.8" />
        </g>
      );
    case "snowtree":
      return (
        <g transform={`scale(${obj.s || 1})`}>
          <rect x="-4" y="-8" width="8" height="10" fill="#8B5A2B" />
          <polygon points="-19,-6 19,-6 0,-34" fill="#2E6B4F" />
          <polygon points="-14,-24 14,-24 0,-48" fill="#2E6B4F" />
          <polygon points="-9,-36 9,-36 0,-48" fill="#FFFFFF" opacity="0.9" />
        </g>
      );
    case "snowflake":
      return (
        <g stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round">
          <line x1="-9" y1="0" x2="9" y2="0" />
          <line x1="-9" y1="0" x2="9" y2="0" transform="rotate(60)" />
          <line x1="-9" y1="0" x2="9" y2="0" transform="rotate(120)" />
        </g>
      );
    case "sled":
      return (
        <g>
          <rect x="-16" y="-9" width="32" height="7" rx="3" fill={color} />
          <path d="M-18 2 L14 2 Q21 2 21 -5" fill="none" stroke="#8B5A2B" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    // ---- town ----
    case "shopsign":
      return (
        <g>
          <rect x="-26" y="-11" width="52" height="22" rx="4" fill="#FFF6DE" stroke={color} strokeWidth="3" />
          <text y="4.5" textAnchor="middle" fontSize="12" fontWeight="900" fill={color} fontFamily={TXT_FONT}>{txt}</text>
        </g>
      );
    case "car":
      return (
        <g transform={`${F || ""} scale(${obj.s || 1})`.trim() || undefined}>
          <path d="M-22 2 L-22 -6 Q-22 -10 -16 -10 L-11 -10 L-4 -18 L10 -18 L16 -10 L18 -10 Q22 -10 22 -6 L22 2 Z" fill={color} />
          <polygon points="-3,-16 9,-16 13,-10 -3,-10" fill="#BEE3F8" />
          {det && <rect x="18" y="-8" width="4" height="4" rx="1.5" fill="#FFE066" />}
          <circle cx="-13" cy="3" r="5" fill="#333" /><circle cx="13" cy="3" r="5" fill="#333" />
          <circle cx="-13" cy="3" r="2" fill="#999" /><circle cx="13" cy="3" r="2" fill="#999" />
        </g>
      );
    case "traffic":
      return (
        <g>
          <line x1="0" y1="0" x2="0" y2="-40" stroke="#555" strokeWidth="4" />
          <rect x="-8" y="-68" width="16" height="30" rx="4" fill="#333" />
          <circle cy="-60" r="4.5" fill={color === "#E63946" ? "#E63946" : "#5b5b5b"} />
          <circle cy="-46" r="4.5" fill={color === "#4C9A2A" ? "#4C9A2A" : "#5b5b5b"} />
        </g>
      );
    // ---- new objects ----
    case "plane":
      return (
        <g transform={F}>
          <polygon points="-14,-1 -20,-9 -15,-9 -10,-2" fill="#E63946" />
          <ellipse rx="14" ry="4.5" fill="#E8ECEF" stroke="#B0B7BD" strokeWidth="1.2" />
          <polygon points="-2,0 -9,8 -13,7 -5,0" fill="#E63946" />
          <circle cx="6" cy="-1.5" r="1.6" fill="#5BC0EB" /><circle cx="10" cy="-1.5" r="1.6" fill="#5BC0EB" />
        </g>
      );
    case "mushroom":
      return (
        <g>
          <rect x="-3" y="-8" width="6" height="9" rx="2" fill="#F5EBDD" />
          <path d="M-9 -7 A9 7 0 0 1 9 -7 Z" fill={color} />
          <circle cx="-3" cy="-10" r="1.7" fill="#FFFFFF" /><circle cx="3.5" cy="-9" r="1.4" fill="#FFFFFF" />
        </g>
      );
    case "buoy":
      return (
        <g>
          <circle r="9" fill="#E63946" />
          <rect x="-9" y="-2.5" width="18" height="5" fill="#FFFFFF" />
          <circle r="9" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="1.5" />
          <circle r="3.5" fill="#2AA6C9" />
        </g>
      );
    case "jelly":
      return (
        <g>
          <path d="M-9 0 A9 9 0 0 1 9 0 Z" fill={color} opacity="0.85" />
          <path d="M-7 1 Q-8 7 -6 11" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M-2 1 Q-3 8 -1 12" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M3 1 Q2 8 4 12" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M7 1 Q8 7 6 10" stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx="-3" cy="-3" r="1.2" fill="#FFFFFF" /><circle cx="3" cy="-3" r="1.2" fill="#FFFFFF" />
        </g>
      );
    case "astro":
      return (
        <g>
          <rect x="-9" y="-2" width="3.5" height="9" rx="1.7" fill="#E8ECEF" stroke="#B0B7BD" strokeWidth="1" />
          <rect x="5.5" y="-2" width="3.5" height="9" rx="1.7" fill="#E8ECEF" stroke="#B0B7BD" strokeWidth="1" />
          <rect x="-6" y="-4" width="12" height="14" rx="5" fill="#E8ECEF" stroke="#B0B7BD" strokeWidth="1.2" />
          <rect x="-5" y="9" width="4" height="6" rx="2" fill="#E8ECEF" stroke="#B0B7BD" strokeWidth="1" />
          <rect x="1" y="9" width="4" height="6" rx="2" fill="#E8ECEF" stroke="#B0B7BD" strokeWidth="1" />
          <circle cy="-10" r="7" fill="#E8ECEF" stroke="#B0B7BD" strokeWidth="1.2" />
          <circle cy="-10" r="4.2" fill="#1D3557" />
        </g>
      );
    case "shelf":
      return (
        <g>
          <rect x="-18" y="4" width="36" height="4" rx="2" fill="#8B5A2B" />
          <rect x="-6" y="-6" width="11" height="10" rx="2" fill={color} />
          <path d={det ? "M-6 -4 Q-11 -1 -6 2" : "M5 -4 Q10 -1 5 2"} fill="none" stroke={color} strokeWidth="2" />
        </g>
      );
    case "yarn":
      return (
        <g>
          <circle r="8" fill={color} />
          <path d="M-7 -3 Q0 -6 7 -2" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" fill="none" />
          <path d="M-7 2 Q0 -1 7 3" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" fill="none" />
          <path d="M6 5 Q14 8 18 6" stroke={color} strokeWidth="2" fill="none" />
        </g>
      );
    case "fire":
      return (
        <g>
          <rect x="-9" y="-3" width="18" height="4" rx="2" fill="#8B5A2B" transform="rotate(15)" />
          <rect x="-9" y="-3" width="18" height="4" rx="2" fill="#6B4226" transform="rotate(-15)" />
          <path d="M0 -18 Q6 -10 4 -4 Q2 -1 0 -1 Q-2 -1 -4 -4 Q-6 -10 0 -18" fill="#FF9F1C" />
          <path d="M0 -12 Q3 -8 2 -4 Q0 -2 -2 -4 Q-3 -8 0 -12" fill="#FFD23F" />
        </g>
      );
    case "dog":
      return (
        <g transform={F}>
          <path d="M12 -3 Q17 -7 16 -12" stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" />
          <rect x="-10" y="-6" width="20" height="10" rx="5" fill={color} />
          <rect x="-8" y="3" width="3.2" height="6" rx="1.6" fill={color} />
          <rect x="5" y="3" width="3.2" height="6" rx="1.6" fill={color} />
          <circle cx="-11" cy="-9" r="5.5" fill={color} />
          <ellipse cx="-14" cy="-14" rx="2" ry="3.5" fill={color} transform="rotate(-20 -14 -14)" />
          <circle cx="-13" cy="-10" r={det ? 1.9 : 1} fill="#222" />
          <circle cx="-16.5" cy="-7" r="1.5" fill="#222" />
        </g>
      );
    case "hydrant":
      return (
        <g>
          <circle cy="-14" r="2.2" fill={color} />
          <path d="M-5 -10 A5 5 0 0 1 5 -10 Z" fill={color} />
          <rect x="-5" y="-10" width="10" height="14" rx="2" fill={color} />
          <rect x="-8" y="-6" width="3" height="4.5" rx="1.5" fill={color} />
          <rect x="5" y="-6" width="3" height="4.5" rx="1.5" fill={color} />
          <rect x="-7" y="4" width="14" height="3" rx="1.5" fill="rgba(0,0,0,0.25)" />
        </g>
      );
    case "antenna":
      return (
        <g>
          <line x1="0" y1="8" x2="0" y2="-10" stroke="#555" strokeWidth="2.5" />
          <line x1="-8" y1="-4" x2="8" y2="-4" stroke="#555" strokeWidth="2" />
          <line x1="-6" y1="-10" x2="6" y2="-10" stroke="#555" strokeWidth="2" />
          <circle cy="-13" r="1.8" fill="#E63946" />
        </g>
      );
    // ---- sports & classroom ----
    case "player":
      return (
        <g transform={F}>
          {obj.item === "racket" && (
            <g transform="translate(13,-16) rotate(35)">
              <ellipse cy="-7" rx="4.5" ry="6.5" fill="none" stroke="#8B5A2B" strokeWidth="2.2" />
              <line x1="0" y1="-1" x2="0" y2="7" stroke="#8B5A2B" strokeWidth="2.5" />
            </g>
          )}
          {obj.item === "bat" && <line x1="10" y1="-12" x2="21" y2="-28" stroke="#C97B4A" strokeWidth="4.5" strokeLinecap="round" />}
          {obj.item === "glove" && <circle cx="13" cy="-13" r="4.2" fill="#B5651D" />}
          <rect x="-7" y="-16" width="14" height="17" rx="5" fill={color} />
          <rect x="-6" y="1" width="5" height="9" rx="2" fill="#3A4A5A" />
          <rect x="1" y="1" width="5" height="9" rx="2" fill="#3A4A5A" />
          <rect x="-11" y="-14" width="4" height="10" rx="2" fill={color} />
          <rect x="7" y="-15" width="4" height="10" rx="2" fill={color} />
          <circle cy="-23" r="6.5" fill="#F5C99B" />
          <path d="M-6.5 -24 A6.5 6.5 0 0 1 6.5 -24 Z" fill="#2B2D42" />
          <path d="M5 -26 L12 -25 L11 -22.5 L5 -23.5 Z" fill="#2B2D42" />
          <circle cx="2.5" cy="-22" r="0.9" fill="#222" />
        </g>
      );
    case "scoreboard":
      return (
        <g>
          <rect x="-24" y="-12" width="48" height="24" rx="4" fill="#2B2D42" stroke="#15172A" strokeWidth="2" />
          <text y="5.5" textAnchor="middle" fontSize="14" fontWeight="900" fill="#FFD23F" fontFamily={TXT_FONT}>{txt}</text>
        </g>
      );
    case "flag":
      return (
        <g transform={F}>
          <line x1="0" y1="14" x2="0" y2="-16" stroke="#8B5A2B" strokeWidth="2.5" />
          <polygon points="0,-16 22,-11 0,-5" fill={color} />
        </g>
      );
    case "glove":
      return (
        <g>
          <circle cx="-4" cy="-5" r="3" fill={color} /><circle cx="0" cy="-7" r="3" fill={color} /><circle cx="4" cy="-5" r="3" fill={color} />
          <ellipse rx="8" ry="6" fill={color} />
          <circle cx="2" cy="1" r="3.5" fill="rgba(0,0,0,0.2)" />
        </g>
      );
    case "tball":
      return (
        <g>
          <circle r="5" fill="#D7E94F" />
          <path d="M-4 -3 Q0 0 -4 3" stroke="#FFFFFF" strokeWidth="1.2" fill="none" />
          <path d="M4 -3 Q0 0 4 3" stroke="#FFFFFF" strokeWidth="1.2" fill="none" />
        </g>
      );
    case "bball":
      return (
        <g>
          <circle r="5.5" fill="#FFFFFF" stroke="#CCC" strokeWidth="0.8" />
          <path d="M-3 -4 Q-1 0 -3 4" stroke="#E63946" strokeWidth="1.2" fill="none" />
          <path d="M3 -4 Q1 0 3 4" stroke="#E63946" strokeWidth="1.2" fill="none" />
        </g>
      );
    case "racket":
      return (
        <g transform="rotate(-35)">
          <ellipse cy="-8" rx="6" ry="8.5" fill="none" stroke="#8B5A2B" strokeWidth="2.5" />
          <line x1="-4" y1="-12" x2="4" y2="-4" stroke="rgba(139,90,43,0.4)" strokeWidth="1" />
          <line x1="4" y1="-12" x2="-4" y2="-4" stroke="rgba(139,90,43,0.4)" strokeWidth="1" />
          <line x1="0" y1="0" x2="0" y2="10" stroke="#8B5A2B" strokeWidth="3" />
        </g>
      );
    case "bench":
      return (
        <g>
          <rect x="-16" y="-8" width="32" height="5" rx="2" fill={color} />
          <rect x="-13" y="-3" width="3" height="9" fill="#6B4226" />
          <rect x="10" y="-3" width="3" height="9" fill="#6B4226" />
        </g>
      );
    case "boardtext":
      return <text y="8" textAnchor="middle" fontSize="22" fontWeight="900" fill="#FDFDF5" opacity="0.95" fontFamily={TXT_FONT}>{txt}</text>;
    case "chalk":
      return (
        <g>
          <rect x="-8" y="-2" width="9" height="3.5" rx="1.5" fill="#FFFFFF" />
          <rect x="3" y="-2" width="7" height="3.5" rx="1.5" fill="#F7C5CC" />
        </g>
      );
    case "globe":
      return (
        <g>
          <path d="M-7 10 L7 10 L4 5 L-4 5 Z" fill="#8B5A2B" />
          <circle cy="-6" r="12" fill="#5BC0EB" />
          <path d="M-8 -10 Q-3 -13 1 -9 Q-2 -5 -8 -7 Z" fill="#7CB342" />
          <path d="M3 -2 Q8 -4 9 0 Q5 3 2 1 Z" fill="#7CB342" />
          {det && <ellipse cx="6" cy="-12" rx="2.6" ry="1.7" fill="#7CB342" />}
        </g>
      );
    case "desk":
      return (
        <g transform={F}>
          <rect x="-34" y="-28" width="3" height="16" fill="#8B5A2B" />
          <rect x="-36" y="-14" width="13" height="4" rx="2" fill="#C97B4A" />
          <rect x="-34" y="-10" width="3" height="10" fill="#8B5A2B" />
          <rect x="-26" y="-10" width="3" height="10" fill="#8B5A2B" />
          <rect x="-10" y="-22" width="14" height="4" rx="1" fill={color} />
          <rect x="-20" y="-18" width="40" height="5" rx="2" fill="#C97B4A" />
          <rect x="-18" y="-13" width="4" height="13" fill="#8B5A2B" />
          <rect x="14" y="-13" width="4" height="13" fill="#8B5A2B" />
        </g>
      );
    case "bag":
      return (
        <g>
          <path d="M-8 -16 Q0 -23 8 -16" stroke={color} strokeWidth="2.5" fill="none" />
          <rect x="-11" y="-16" width="22" height="20" rx="5" fill={color} />
          <path d="M-11 -7 L11 -7" stroke="rgba(0,0,0,0.2)" strokeWidth="1.5" />
          <rect x="-2" y="-7" width="4" height="5" rx="1" fill="#FFD23F" />
        </g>
      );
    case "pencil":
      return (
        <g transform="rotate(-20)">
          <rect x="-9" y="-2" width="15" height="4" rx="1" fill="#FFD23F" />
          <polygon points="6,-2 11,0 6,2" fill="#F5EBDD" />
          <polygon points="9.2,-0.9 11,0 9.2,0.9" fill="#333" />
          <rect x="-9" y="-2" width="3" height="4" fill="#F72585" />
        </g>
      );
    // ---- devious tiny objects ----
    case "rock":
      return (
        <g>
          <ellipse cy="-4" rx="11" ry="7" fill={color} />
          <ellipse cx="-3" cy="-6" rx="4" ry="2.5" fill="rgba(255,255,255,0.35)" />
        </g>
      );
    case "foam":
      return (
        <g fill="#FFFFFF" opacity="0.85">
          <circle cx="-8" cy="0" r="3.5" /><circle cx="0" cy="-2" r="4.5" /><circle cx="8" cy="1" r="3" />
        </g>
      );
    case "dot":
      return <circle r="2.2" fill="#FFFFFF" opacity="0.85" />;
    case "dash":
      return <rect x="-15" y="-2" width="30" height="4" rx="2" fill="#E8E8E8" />;
    case "outlet":
      return (
        <g>
          <rect x="-5" y="-7" width="10" height="14" rx="2" fill="#FDF8F0" stroke="#B9A98F" strokeWidth="1.5" />
          <rect x="-2.8" y="-4" width="1.8" height="4.5" fill="#6B5E4A" />
          <rect x="1" y="-4" width="1.8" height="4.5" fill="#6B5E4A" />
        </g>
      );
    default:
      return null;
  }
}

// ================= one panel =================
function Panel({ label, sceneKey, scene, mutated, found, onHit, onMiss }) {
  const { objects, diffs } = scene;
  return (
    <div style={{ background: "#FFFFFF", borderRadius: 14, padding: "8px 8px 6px", boxShadow: "0 4px 0 rgba(0,0,0,0.25)" }}>
      <svg viewBox="0 0 400 280" style={{ width: "100%", display: "block", borderRadius: 8, touchAction: "manipulation" }} onClick={onMiss}>
        {SCENES[sceneKey].bg}
        {objects.map((obj) => {
          const mut = mutated ? diffs[obj.id] : null;
          const removed = mut?.type === "remove";
          const dx = mut?.type === "move" ? mut.dx : 0;
          const dy = mut?.type === "move" ? mut.dy : 0;
          const scale = mut?.type === "size" ? mut.scale : 1;
          const cx = obj.x + dx;
          const cy = obj.y + dy + (obj.oy || 0);
          const hr = obj.hr || 24;
          return (
            <g key={obj.id}>
              {!removed && (
                <g transform={`translate(${obj.x + dx},${obj.y + dy}) scale(${scale})`}>
                  <Shape obj={obj} mut={mut} />
                </g>
              )}
              <circle cx={cx} cy={cy} r={hr} fill="transparent" style={{ cursor: "pointer" }}
                onClick={(e) => { e.stopPropagation(); onHit(obj.id); }} />
              {found.includes(obj.id) && (
                <g pointerEvents="none">
                  <circle cx={cx} cy={cy} r={hr + 3} fill="none" stroke="#E63946" strokeWidth="4" />
                  <circle cx={cx} cy={cy} r={hr + 8} fill="none" stroke="#E63946" strokeWidth="1.5" opacity="0.6" />
                </g>
              )}
            </g>
          );
        })}
      </svg>
      <div style={{ textAlign: "center", fontWeight: 900, fontSize: 13, letterSpacing: "0.2em", color: "#4A3F35", paddingTop: 4 }}>
        {label}
      </div>
    </div>
  );
}

// ================= constants =================
const DIFFS = [
  { key: "easy", name: "かんたん", n: 3 },
  { key: "normal", name: "ふつう", n: 5 },
  { key: "hard", name: "むずかしい", n: 7 },
  { key: "oni", name: "おに", n: 9 },
];
const PLAYER_COLORS = ["#FFD23F", "#00B4D8", "#F72585", "#7CB342"];
const FONT = "'Zen Maru Gothic','Hiragino Maru Gothic ProN','M PLUS Rounded 1c',sans-serif";

// ================= main =================
export default function MachigaiSagashi() {
  const [screen, setScreen] = useState("home");
  const [sceneKey, setSceneKey] = useState("park");
  const [diffKey, setDiffKey] = useState("normal");
  const [mode, setMode] = useState("solo");
  const [players, setPlayers] = useState(2);
  const [seed, setSeed] = useState(0);
  const [found, setFound] = useState([]);
  const [misses, setMisses] = useState(0);
  const [flash, setFlash] = useState(null);
  const [secs, setSecs] = useState(0);
  const [turnIdx, setTurnIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [turnEnd, setTurnEnd] = useState(null); // null | 'time' | 'otetsuki'
  const [scores, setScores] = useState([]);
  const [turnKey, setTurnKey] = useState(0);
  const flashRef = useRef(null);

  const diffCount = DIFFS.find((d) => d.key === diffKey).n;
  const subtleCount = diffKey === "hard" ? 2 : diffKey === "oni" ? 3 : 0;
  const scene = useMemo(() => (seed ? makeScene(seed, sceneKey, diffCount, subtleCount) : null), [seed, sceneKey, diffCount, subtleCount]);
  const total = scene ? Object.keys(scene.diffs).length : 0;
  const won = scene && found.length === total;

  useEffect(() => {
    if (screen !== "game" || mode !== "solo" || won) return;
    const id = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [screen, mode, won, seed]);

  useEffect(() => {
    if (screen !== "game" || mode !== "turn" || won || turnEnd) return;
    const id = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [screen, mode, won, turnEnd, turnKey]);

  useEffect(() => {
    if (mode === "turn" && screen === "game" && timeLeft === 0 && !won && !turnEnd) setTurnEnd("time");
  }, [timeLeft, mode, screen, won, turnEnd]);

  const showFlash = (kind) => {
    clearTimeout(flashRef.current);
    setFlash(kind);
    flashRef.current = setTimeout(() => setFlash(null), 700);
  };

  const startGame = () => {
    setSeed(Math.floor(Math.random() * 1e9) + 1);
    setFound([]); setMisses(0); setSecs(0); setFlash(null);
    setTurnIdx(0); setTimeLeft(10); setTurnEnd(null);
    setScores(Array(players).fill(0));
    setTurnKey((k) => k + 1);
    setScreen("game");
  };

  const nextPlayer = () => {
    setTurnIdx((i) => (i + 1) % players);
    setTimeLeft(10);
    setTurnEnd(null);
    setTurnKey((k) => k + 1);
  };

  const handleHit = (id) => {
    if (won || turnEnd) return;
    if (scene.diffs[id] && !found.includes(id)) {
      const willWin = found.length + 1 === total;
      setFound((f) => [...f, id]);
      showFlash("hit");
      if (mode === "turn") {
        setScores((s) => s.map((v, i) => (i === turnIdx ? v + 1 : v)));
        if (!willWin) setTurnEnd("found");
      }
    } else {
      setMisses((m) => m + 1);
      if (mode === "turn") setTurnEnd("otetsuki");
      else showFlash("miss");
    }
  };
  const handleMiss = () => {
    if (won || turnEnd) return;
    setMisses((m) => m + 1);
    if (mode === "turn") setTurnEnd("otetsuki");
    else showFlash("miss");
  };

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const maxScore = scores.length ? Math.max(...scores) : 0;
  const nextIdx = (turnIdx + 1) % players;

  // ---------- HOME ----------
  if (screen === "home") {
    return (
      <div style={{ minHeight: "100vh", background: "#1D4E6B", fontFamily: FONT, padding: "calc(24px + env(safe-area-inset-top)) 16px calc(40px + env(safe-area-inset-bottom))" }}>
        <style>{`@import url('https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@700;900&display=swap');`}</style>
        <div style={{ maxWidth: 480, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 22 }}>
            <div style={{ color: "#FFD23F", fontWeight: 900, fontSize: 34, lineHeight: 1.1, textShadow: "0 3px 0 rgba(0,0,0,0.3)" }}>まちがいさがし</div>
            <div style={{ color: "#A9CCE0", fontSize: 13, fontWeight: 700, marginTop: 6 }}>色・かたち・文字・こまかいところ…ちがいをさがそう</div>
          </div>

          <div style={{ color: "#DCEBF4", fontWeight: 900, fontSize: 14, marginBottom: 8 }}>🎨 シーンをえらぶ</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8, marginBottom: 20 }}>
            {Object.entries(SCENES).map(([key, s]) => {
              const sel = key === sceneKey;
              return (
                <button key={key} onClick={() => setSceneKey(key)} style={{
                  padding: "12px 4px 10px", borderRadius: 14, fontFamily: "inherit", cursor: "pointer",
                  border: sel ? "3px solid #FFD23F" : "3px solid transparent",
                  background: sel ? "#FFFFFF" : "rgba(255,255,255,0.12)",
                  color: sel ? "#1D4E6B" : "#DCEBF4", fontWeight: 900,
                  boxShadow: sel ? "0 4px 0 rgba(0,0,0,0.25)" : "none",
                  transform: sel ? "translateY(-2px)" : "none", transition: "all 0.15s",
                }}>
                  <div style={{ fontSize: 28 }}>{s.emoji}</div>
                  <div style={{ fontSize: 12, marginTop: 2 }}>{s.name}</div>
                </button>
              );
            })}
          </div>

          <div style={{ color: "#DCEBF4", fontWeight: 900, fontSize: 14, marginBottom: 8 }}>⭐ むずかしさ</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 20 }}>
            {DIFFS.map((d) => {
              const sel = d.key === diffKey;
              return (
                <button key={d.key} onClick={() => setDiffKey(d.key)} style={{
                  flex: 1, padding: "10px 0", borderRadius: 999, fontFamily: "inherit", fontWeight: 900, fontSize: 12, cursor: "pointer",
                  border: sel ? "3px solid #FFD23F" : "3px solid transparent",
                  background: sel ? "#FFFFFF" : "rgba(255,255,255,0.12)",
                  color: sel ? "#1D4E6B" : "#DCEBF4",
                }}>
                  {d.name}<br /><span style={{ fontSize: 10, opacity: 0.7 }}>{d.n}こ</span>
                </button>
              );
            })}
          </div>

          <div style={{ color: "#DCEBF4", fontWeight: 900, fontSize: 14, marginBottom: 8 }}>🎮 あそびかた</div>
          <div style={{ display: "flex", gap: 8, marginBottom: mode === "turn" ? 14 : 24 }}>
            {[
              { key: "solo", label: "ひとりで", sub: "タイムアタック" },
              { key: "turn", label: "こうたい", sub: "10カウント" },
            ].map((m) => {
              const sel = m.key === mode;
              return (
                <button key={m.key} onClick={() => setMode(m.key)} style={{
                  flex: 1, padding: "12px 0", borderRadius: 14, fontFamily: "inherit", cursor: "pointer",
                  border: sel ? "3px solid #FFD23F" : "3px solid transparent",
                  background: sel ? "#FFFFFF" : "rgba(255,255,255,0.12)",
                  color: sel ? "#1D4E6B" : "#DCEBF4", fontWeight: 900,
                }}>
                  <div style={{ fontSize: 15 }}>{m.label}</div>
                  <div style={{ fontSize: 10, opacity: 0.7 }}>{m.sub}</div>
                </button>
              );
            })}
          </div>

          {mode === "turn" && (
            <>
              <div style={{ color: "#DCEBF4", fontWeight: 900, fontSize: 14, marginBottom: 8 }}>👥 にんずう</div>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                {[2, 3, 4].map((n) => {
                  const sel = n === players;
                  return (
                    <button key={n} onClick={() => setPlayers(n)} style={{
                      flex: 1, padding: "10px 0", borderRadius: 999, fontFamily: "inherit", fontWeight: 900, fontSize: 14, cursor: "pointer",
                      border: sel ? "3px solid #FFD23F" : "3px solid transparent",
                      background: sel ? "#FFFFFF" : "rgba(255,255,255,0.12)",
                      color: sel ? "#1D4E6B" : "#DCEBF4",
                    }}>
                      {n}にん
                    </button>
                  );
                })}
              </div>
              <div style={{ color: "#A9CCE0", fontSize: 11, fontWeight: 700, marginBottom: 20, lineHeight: 1.6 }}>
                じゅんばんに10びょういないに1つみつけよう。みつけたら+1ポイントでこうたい。じかんぎれ、まちがったばしょをタップ（お手つき）は ✖️ でこうたい！
              </div>
            </>
          )}

          <button onClick={startGame} style={{
            width: "100%", padding: "16px 0", borderRadius: 16, border: "none",
            background: "#E63946", color: "#fff", fontWeight: 900, fontSize: 18,
            fontFamily: "inherit", cursor: "pointer", boxShadow: "0 5px 0 #A62633",
          }}>
            ▶︎ スタート！
          </button>
        </div>
      </div>
    );
  }

  // ---------- GAME ----------
  return (
    <div style={{ minHeight: "100vh", background: "#1D4E6B", fontFamily: FONT, padding: "calc(14px + env(safe-area-inset-top)) 12px calc(32px + env(safe-area-inset-bottom))", position: "relative" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@700;900&display=swap');
        @keyframes pop { 0%{transform:scale(0.6);opacity:0} 60%{transform:scale(1.1)} 100%{transform:scale(1);opacity:1} }
        @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.12)} }
      `}</style>

      <div style={{ maxWidth: 480, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <button onClick={() => setScreen("home")} style={{
            border: "none", background: "rgba(255,255,255,0.15)", color: "#DCEBF4",
            fontFamily: "inherit", fontWeight: 900, fontSize: 12, padding: "8px 12px",
            borderRadius: 999, cursor: "pointer",
          }}>
            ◀︎ ホーム
          </button>
          <div style={{ color: "#FFD23F", fontWeight: 900, fontSize: 17, lineHeight: 1 }}>
            {SCENES[sceneKey].emoji} {SCENES[sceneKey].name}
          </div>
          <div style={{
            marginLeft: "auto", width: 54, height: 54, borderRadius: "50%", border: "3px solid #E63946",
            color: "#E63946", background: "#FFF7F0", display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", transform: "rotate(-8deg)", fontWeight: 900,
          }}>
            <div style={{ fontSize: 17, lineHeight: 1 }}>{found.length}<span style={{ fontSize: 11 }}>/{total}</span></div>
            <div style={{ fontSize: 8, letterSpacing: "0.1em" }}>はっけん</div>
          </div>
        </div>

        {mode === "solo" ? (
          <div style={{ display: "flex", gap: 10, marginBottom: 10, color: "#DCEBF4", fontSize: 12, fontWeight: 700, alignItems: "center" }}>
            <span>⏱ {fmt(secs)}</span>
            <span>❌ ミス {misses}</span>
            <span style={{ marginLeft: "auto", minHeight: 18 }}>
              {flash === "hit" && <span style={{ color: "#FFD23F", display: "inline-block", animation: "pop 0.3s" }}>みつけた！</span>}
              {flash === "miss" && <span style={{ color: "#FF8FA3" }}>そこじゃないみたい…</span>}
            </span>
          </div>
        ) : (
          <div style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 6 }}>
              {scores.map((sc, i) => {
                const active = i === turnIdx && !won;
                return (
                  <div key={i} style={{
                    flex: 1, textAlign: "center", padding: "6px 0", borderRadius: 10, fontWeight: 900, fontSize: 12,
                    background: active ? PLAYER_COLORS[i] : "rgba(255,255,255,0.12)",
                    color: active ? "#1D3557" : "#DCEBF4",
                    border: active ? "2px solid #fff" : "2px solid transparent",
                  }}>
                    P{i + 1}：{sc}
                  </div>
                );
              })}
              <div style={{
                width: 48, height: 48, borderRadius: "50%", flexShrink: 0,
                background: timeLeft <= 3 ? "#E63946" : "#FFFFFF",
                color: timeLeft <= 3 ? "#FFFFFF" : "#1D3557",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontWeight: 900, fontSize: 22,
                animation: timeLeft <= 3 && !won && !turnEnd ? "pulse 0.6s infinite" : "none",
                boxShadow: "0 3px 0 rgba(0,0,0,0.25)",
              }}>
                {timeLeft}
              </div>
            </div>
            <div style={{ color: "#DCEBF4", fontSize: 12, fontWeight: 700, minHeight: 18 }}>
              {!won && <>🫵 <span style={{ color: PLAYER_COLORS[turnIdx] }}>プレイヤー{turnIdx + 1}</span> のばん！お手つきちゅうい！</>}
              {flash === "hit" && <span style={{ color: "#FFD23F", marginLeft: 8, display: "inline-block", animation: "pop 0.3s" }}>みつけた！+1</span>}
            </div>
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Panel label="A" sceneKey={sceneKey} scene={scene} mutated={false} found={found} onHit={handleHit} onMiss={handleMiss} />
          <Panel label="B" sceneKey={sceneKey} scene={scene} mutated={true} found={found} onHit={handleHit} onMiss={handleMiss} />
        </div>

        {won && (
          <div style={{
            marginTop: 16, background: "#FFD23F", borderRadius: 14, padding: "16px",
            textAlign: "center", fontWeight: 900, color: "#4A3F35", animation: "pop 0.4s",
            boxShadow: "0 4px 0 rgba(0,0,0,0.25)",
          }}>
            <div style={{ fontSize: 18 }}>🎉 ぜんぶみつけた！</div>
            {mode === "solo" ? (
              <div style={{ fontSize: 13, marginTop: 4 }}>タイム {fmt(secs)}・ミス {misses}回</div>
            ) : (
              <div style={{ marginTop: 8, display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
                {scores.map((sc, i) => (
                  <div key={i} style={{
                    padding: "6px 12px", borderRadius: 10, fontSize: 13,
                    background: sc === maxScore ? "#1D3557" : "rgba(0,0,0,0.1)",
                    color: sc === maxScore ? "#FFD23F" : "#4A3F35",
                  }}>
                    {sc === maxScore && "👑 "}P{i + 1}：{sc}こ
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button onClick={startGame} style={{
                flex: 1, padding: "10px 0", borderRadius: 12, border: "none", cursor: "pointer",
                background: "#E63946", color: "#fff", fontWeight: 900, fontSize: 14, fontFamily: "inherit",
                boxShadow: "0 3px 0 #A62633",
              }}>
                🔀 もういちど
              </button>
              <button onClick={() => setScreen("home")} style={{
                flex: 1, padding: "10px 0", borderRadius: 12, border: "none", cursor: "pointer",
                background: "#1D3557", color: "#fff", fontWeight: 900, fontSize: 14, fontFamily: "inherit",
                boxShadow: "0 3px 0 #10203A",
              }}>
                🏠 ホームへ
              </button>
            </div>
          </div>
        )}
      </div>

      {turnEnd && !won && (
        <div onClick={nextPlayer} style={{
          position: "fixed", inset: 0, background: "rgba(13,30,48,0.85)", zIndex: 50,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          cursor: "pointer", animation: "pop 0.25s",
        }}>
          <div style={{ fontSize: 90, lineHeight: 1 }}>{turnEnd === "found" ? "⭕" : "❌"}</div>
          <div style={{ color: turnEnd === "found" ? "#FFD23F" : "#FFFFFF", fontWeight: 900, fontSize: 26, marginTop: 12, fontFamily: FONT }}>
            {turnEnd === "found" ? "みつけた！" : turnEnd === "otetsuki" ? "お手つき！" : "じかんぎれ！"}
          </div>
          {turnEnd === "found" && (
            <div style={{ color: "#A9CCE0", fontWeight: 700, fontSize: 13, marginTop: 4, fontFamily: FONT }}>
              プレイヤー{turnIdx + 1} に +1ポイント🎉
            </div>
          )}
          {turnEnd === "otetsuki" && (
            <div style={{ color: "#A9CCE0", fontWeight: 700, fontSize: 13, marginTop: 4, fontFamily: FONT }}>
              そこは ちがいじゃなかった…
            </div>
          )}
          <div style={{
            marginTop: 20, background: PLAYER_COLORS[nextIdx], color: "#1D3557",
            fontWeight: 900, fontSize: 16, padding: "12px 24px", borderRadius: 999, fontFamily: FONT,
            boxShadow: "0 4px 0 rgba(0,0,0,0.3)",
          }}>
            タップして プレイヤー{nextIdx + 1} のばんへ ▶︎
          </div>
        </div>
      )}
    </div>
  );
}
