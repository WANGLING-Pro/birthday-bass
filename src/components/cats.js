// Cute cat illustrations drawn as inline SVG (no image files needed).

let uid = 0;

export function catSVG(mood = "happy") {
  const angry = mood === "angry";
  const id = `fur${uid++}`;
  const eyes = angry
    ? `
      <g class="eyes">
        <ellipse cx="70" cy="106" rx="13" ry="12" fill="#f4c542"/>
        <ellipse cx="130" cy="106" rx="13" ry="12" fill="#f4c542"/>
        <ellipse cx="70" cy="107" rx="3.5" ry="9" fill="#1d120b"/>
        <ellipse cx="130" cy="107" rx="3.5" ry="9" fill="#1d120b"/>
        <path d="M48 93 L94 112 L94 76 L48 76Z" fill="#c98a4b"/>
        <path d="M152 93 L106 112 L106 76 L152 76Z" fill="#c98a4b"/>
        <path d="M49 92 L93 110" stroke="#5a3216" stroke-width="6" stroke-linecap="round"/>
        <path d="M151 92 L107 110" stroke="#5a3216" stroke-width="6" stroke-linecap="round"/>
      </g>`
    : `
      <g class="eyes">
        <ellipse cx="70" cy="106" rx="11" ry="13" fill="#24160f"/>
        <ellipse cx="130" cy="106" rx="11" ry="13" fill="#24160f"/>
        <circle cx="74" cy="101" r="4.2" fill="#fff"/>
        <circle cx="134" cy="101" r="4.2" fill="#fff"/>
        <circle cx="66" cy="111" r="2" fill="#fff" opacity=".8"/>
        <circle cx="126" cy="111" r="2" fill="#fff" opacity=".8"/>
      </g>`;
  const mouth = angry
    ? `<path d="M84 152 Q100 139 116 152" fill="none" stroke="#5a3216" stroke-width="3.5" stroke-linecap="round"/>`
    : `<path d="M86 142 Q93 153 100 144 Q107 153 114 142" fill="none" stroke="#7a4a28" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const cheeks = angry ? "" : `<ellipse cx="52" cy="130" rx="11" ry="7" fill="#ff9db5" opacity=".55"/><ellipse cx="148" cy="130" rx="11" ry="7" fill="#ff9db5" opacity=".55"/>`;
  return `
  <svg class="cat-svg ${mood}" viewBox="0 0 200 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${angry ? "An angry cat" : "A cute cat"}">
    <defs>
      <radialGradient id="${id}" cx="50%" cy="38%" r="68%">
        <stop offset="0" stop-color="#e3a86b"/><stop offset="1" stop-color="#b9763a"/>
      </radialGradient>
    </defs>
    <g class="cat-head">
      <path d="M30 84 L38 14 L92 54 Z" fill="#c98a4b"/>
      <path d="M170 84 L162 14 L108 54 Z" fill="#c98a4b"/>
      <path d="M44 66 L47 34 L74 54 Z" fill="#f2a9b5"/>
      <path d="M156 66 L153 34 L126 54 Z" fill="#f2a9b5"/>
      <ellipse cx="100" cy="108" rx="80" ry="68" fill="url(#${id})"/>
      <path d="M100 44 L100 66 M82 48 L86 66 M118 48 L114 66" stroke="#8a5224" stroke-width="5" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="100" cy="134" rx="35" ry="25" fill="#f8e6cf"/>
      ${cheeks}
      ${eyes}
      <path d="M92 124 L108 124 L100 134 Z" fill="#f08aa0" stroke="#d96a85" stroke-width="1.5" stroke-linejoin="round"/>
      ${mouth}
      <g stroke="#fff6ea" stroke-width="2" stroke-linecap="round" opacity=".9">
        <path d="M64 134 L24 126"/><path d="M64 142 L24 146"/>
        <path d="M136 134 L176 126"/><path d="M136 142 L176 146"/>
      </g>
      <g class="ear-flower" transform="translate(58 40)">
        ${[0, 72, 144, 216, 288]
          .map((a) => `<ellipse cx="0" cy="-11" rx="8" ry="11" fill="#f6a3c1" stroke="#e0709a" stroke-width="1" transform="rotate(${a})"/>`)
          .join("")}
        <circle r="6" fill="#ffd86b"/>
      </g>
    </g>
  </svg>`;
}
