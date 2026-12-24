/* Draws the hotel. Nothing here needs editing. */
const ROOMS = {            // window centre and size, in drawing units
  album:     { x: 72,  y: 406, w: 38, h: 56 },
  breakfast: { x: 328, y: 406, w: 38, h: 56 },
  lamps:     { x: 72,  y: 504, w: 38, h: 56 },
  study:     { x: 328, y: 504, w: 38, h: 56 },
  suite:     { x: 200, y: 326, w: 52, h: 76 }
};
// A pointed Indo-Saracenic arch
function arch(x, y, w, h) {
  const l = x - w / 2, r = x + w / 2, t = y - h / 2, b = y + h / 2, s = t + w * .55;
  return `M${l} ${b}V${s}C${l} ${t + w * .2} ${x - w * .12} ${t + w * .13} ${x} ${t}C${x + w * .12} ${t + w * .13} ${r} ${t + w * .2} ${r} ${s}V${b}Z`;
}
function dome(x, base, w, h) {   // tall ribbed dome, after the one on Mumbai's harbour front
  const a = w / 2;
  return `M${x - a} ${base}C${x - a * 1.02} ${base - h * .5} ${x - a * .6} ${base - h * .86} ${x} ${base - h}C${x + a * .6} ${base - h * .86} ${x + a * 1.02} ${base - h * .5} ${x + a} ${base}Z`;
}
function finial(x, y, s) {
  return `<g fill="#e2c07a"><rect x="${x - .6 * s}" y="${y - 15 * s}" width="${1.2 * s}" height="${16 * s}"/><circle cx="${x}" cy="${y - 3 * s}" r="${2.2 * s}"/><circle cx="${x}" cy="${y - 8 * s}" r="${1.4 * s}"/></g>`;
}
function ribs(x, base, w, h, sw) {
  const one = k => { const a = w / 2 * k; return `<path d="M${x + a} ${base}C${x + a * 1.02} ${base - h * .5} ${x + a * .6} ${base - h * .86} ${x} ${base - h}"/>`; };
  return `<g fill="none" stroke="#f3dccb" stroke-width="${sw}" stroke-opacity=".85">${[-.94, -.6, -.2, .2, .6, .94].map(one).join('')}</g>`;
}
function turret(x, top, w) {      // round corner tower with its own small dome
  const l = x - w / 2, bands = [];
  for (let y = top + 14; y < 560; y += 49) bands.push(`<rect x="${l - 1.5}" y="${y}" width="${w + 3}" height="2.6" fill="#efe0cf"/><path d="${arch(x, y + 25, 8, 24)}" fill="#efe0cf"/><path d="${arch(x, y + 25.5, 5.4, 20)}" fill="#3a4750"/>`);
  return `<rect x="${l}" y="${top}" width="${w}" height="${602 - top}" fill="url(#round)"/>${bands.join('')}
    <rect x="${l - 3}" y="${top - 3}" width="${w + 6}" height="5" fill="#efe0cf"/>
    ${[-.34, 0, .34].map(d => `<path d="${arch(x + d * w, top - 9, w * .24, 12)}" fill="#f7c981"/>`).join('')}
    ${[-.5, -.17, .17, .5].map(d => `<rect x="${x + d * w - .9}" y="${top - 16}" width="1.8" height="14" fill="#efe0cf"/>`).join('')}
    <rect x="${l - 3}" y="${top - 19}" width="${w + 6}" height="4" fill="#efe0cf"/>
    <path d="${dome(x, top - 19, w + 1, w * 1.05)}" fill="url(#domeg)"/>${ribs(x, top - 19, w + 1, w * 1.05, .7)}${finial(x, top - 18 - w * 1.05, .7)}`;
}
function gable(x, y, w, h) {
  return `<path d="M${x - w / 2} ${y}L${x} ${y - h}L${x + w / 2} ${y}Z" fill="#cdbdb0" stroke="#efe0cf" stroke-width="2.4" stroke-linejoin="round"/><path d="${arch(x, y - h * .3, h * .34, h * .46)}" fill="#f7c981"/>${finial(x, y - h, .5)}`;
}
function drawHotel() {
  const wins = [];
  let small = '';
  const add = (x, y, w, h) => {
    const i = wins.length; wins.push({ x, y, w, h });
    small += `<g class="win" data-i="${i}"><path d="${arch(x, y, w + 5, h + 5)}" fill="#efe0cf"/>
      <path d="${arch(x, y, w, h)}" fill="#2b4149"/><path class="lit" d="${arch(x, y, w, h)}" fill="url(#warm)"/>
      <path d="M${x} ${y - h * .4}V${y + h / 2}M${x - w / 2} ${y}h${w}" stroke="#7b5a50" stroke-width=".8"/></g>`;
  };
  // wings: a small window each side of the big ones, and a row at the foot
  for (const cx of [72, 328]) for (const y of [408, 506]) for (const d of [-36, 36]) add(cx + d, y, 12, 32);
  for (const cx of [72, 328]) for (const d of [-36, 0, 36]) add(cx + d, 574, 14, 26);
  // centre
  for (const y of [412, 470]) for (const d of [-39, -13, 13, 39]) add(200 + d, y, 13, 32);
  for (const d of [-44, 44]) add(200 + d, 332, 11, 34);

  const big = Object.entries(ROOMS).map(([id, r]) => {
    const bal = r.y + r.h / 2;
    return `<g class="bigwin" id="w-${id}" data-room="${id}">
      <ellipse class="halo" cx="${r.x}" cy="${r.y}" rx="${r.w * 1.35}" ry="${r.h * 1.05}" fill="url(#glow)"/>
      <path d="${arch(r.x, r.y - 1, r.w + 11, r.h + 13)}" fill="#efe0cf"/><path d="${arch(r.x, r.y, r.w + 5, r.h + 5)}" fill="#8d7c7c"/>
      <path d="${arch(r.x, r.y, r.w, r.h)}" fill="#2b4149"/>
      <path class="lit" d="${arch(r.x, r.y, r.w, r.h)}" fill="url(#warm)"/>
      <clipPath id="c-${id}"><path d="${arch(r.x, r.y, r.w, r.h)}"/></clipPath>
      <g class="pic" clip-path="url(#c-${id})"></g>
      <path class="bars" d="M${r.x} ${r.y - r.h / 2}V${bal}M${r.x - r.w / 2} ${r.y - 4}h${r.w}" stroke="#7b5a50" stroke-width="1.1"/>
      <rect x="${r.x - r.w / 2 - 8}" y="${bal - 9}" width="${r.w + 16}" height="2.4" fill="#efe0cf"/>
      ${Array.from({ length: 11 }, (_, k) => `<rect x="${r.x - r.w / 2 - 7 + k * (r.w + 12.6) / 10}" y="${bal - 8}" width="1.5" height="10" fill="#e3d0be"/>`).join('')}
      <path d="M${r.x - r.w / 2 - 10} ${bal + 2}h${r.w + 20}l-7 7h-${r.w + 6}z" fill="#cdbbae"/>
      <rect class="hit" x="${r.x - 34}" y="${r.y - 46}" width="68" height="92" fill="transparent"/></g>`;
  }).join('');

  const palm = (x, y, s, f) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})" stroke="#1f5247" fill="none" stroke-linecap="round">
    <path d="M0 0C3-30 2-60 9-92" stroke-width="4"/>
    ${[[-34, 6], [-38, -12], [-24, -28], [2, -34], [28, -26], [38, -8], [32, 10]].map(([a, b]) => `<path d="M9-92q${a * .5} ${b - 14} ${a} ${b}" stroke-width="3.4"/><path d="M9-92q${a * .55} ${b - 8} ${a * .92} ${b + 6}" stroke-width="2"/>`).join('')}</g>`;

  const trim = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="3" fill="#efe0cf"/><rect x="${x}" y="${y + 3}" width="${w}" height="1.8" fill="#5e5560" opacity=".6"/>`;
  const tiles = (x, w) => `<path d="M${x} 352L${x + 12} 328H${x + w - 12}L${x + w} 352Z" fill="url(#tile)"/>${[334, 340, 346].map(y => `<path d="M${x + 4} ${y}H${x + w - 4}" stroke="#6d2f33" stroke-opacity=".45" stroke-width="1"/>`).join('')}`;
  const building = `
    ${tiles(22, 106)}${tiles(272, 106)}
    <rect x="24" y="352" width="104" height="250" fill="url(#stone)"/><rect x="272" y="352" width="104" height="250" fill="url(#stone)"/>
    ${gable(72, 353, 50, 34)}${gable(328, 353, 50, 34)}
    <rect x="126" y="286" width="148" height="316" fill="url(#stone2)"/>
    ${Array.from({ length: 12 }, (_, k) => `<path d="M126 ${296 + k * 26}h148M${k % 2 ? 24 : 272} ${364 + k * 20}h104M${k % 2 ? 272 : 24} ${364 + k * 20}h104" stroke="#5e5560" stroke-opacity=".13" stroke-width="1"/>`).join('')}
    ${turret(136, 282, 19)}${turret(264, 282, 19)}
    ${trim(24, 352, 104)}${trim(272, 352, 104)}${trim(146, 282, 108)}
    ${trim(24, 455, 104)}${trim(272, 455, 104)}${trim(146, 382, 108)}${trim(24, 548, 104)}${trim(272, 548, 104)}${trim(146, 440, 108)}${trim(146, 497, 108)}
    ${turret(17, 346, 21)}${turret(383, 346, 21)}
    <rect x="156" y="252" width="88" height="30" fill="#b7a59c"/>${Array.from({ length: 7 }, (_, k) => `<path d="${arch(163 + k * 12.3, 268, 8.4, 22)}" fill="#efe0cf"/><path d="${arch(163 + k * 12.3, 269, 5.6, 18)}" fill="#f7c981"/>`).join('')}
    <rect x="151" y="247" width="98" height="6" fill="#efe0cf"/>
    <path d="${dome(200, 247, 90, 76)}" fill="url(#domeg)"/>${ribs(200, 247, 90, 76, 1.5)}
    <rect x="193" y="160" width="14" height="13" fill="#efe0cf"/>${[196.5, 203.5].map(x => `<path d="${arch(x, 167, 4, 9)}" fill="#f7c981"/>`).join('')}<path d="${dome(200, 161, 17, 13)}" fill="url(#domeg)"/>${finial(200, 149, 1)}
    ${small}
    <path d="${arch(200, 552, 62, 102)}" fill="#efe0cf"/><path d="${arch(200, 555, 50, 94)}" fill="#75646a"/><path d="${arch(200, 558, 40, 88)}" fill="url(#warm)"/>
    <path d="M200 516v86M187 530v72M213 530v72" stroke="#7b5a50" stroke-width="1"/>`;

  const bush = x => `<g fill="#2c6650">${[[-30, 11], [-17, 16], [-3, 12], [10, 18], [24, 13]].map(([d, r]) => `<ellipse cx="${x + d}" cy="${603 - r * .35}" rx="${r}" ry="${r * .72}"/>`).join('')}</g><g stroke="#67a77d" stroke-width="1.6" stroke-linecap="round" fill="none">${[-26, -14, -2, 9, 20].map((d, i) => `<path d="M${x + d} 601q${i % 2 ? 4 : -4}-8 ${i % 2 ? 9 : -9}-12M${x + d} 601q0-9 ${i % 2 ? -2 : 2}-15"/>`).join('')}</g>`;
  const lights = Array.from({ length: 9 }, (_, k) => { const x = 40 + k * 40; return `<circle cx="${x}" cy="603" r="7" fill="url(#glow)"/><circle cx="${x}" cy="603" r="1.4" fill="#fff0c4"/>`; }).join('');

  document.getElementById('camera').innerHTML = `<svg id="facade" viewBox="0 -36 400 736" preserveAspectRatio="xMidYMax meet" role="img" aria-label="A palace hotel in the morning">
  <defs>
    <linearGradient id="stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d3c2b2"/><stop offset="1" stop-color="#a8978f"/></linearGradient>
    <linearGradient id="stone2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0d0be"/><stop offset="1" stop-color="#b5a298"/></linearGradient>
    <linearGradient id="domeg" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="#8e3b3b"/><stop offset=".38" stop-color="#d9745a"/><stop offset="1" stop-color="#6a2b38"/></linearGradient><linearGradient id="tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c25f4c"/><stop offset="1" stop-color="#8e3b3b"/></linearGradient><linearGradient id="round"><stop offset="0" stop-color="#a8979a"/><stop offset=".4" stop-color="#eadccb"/><stop offset="1" stop-color="#94838a"/></linearGradient>
    <linearGradient id="warm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b0"/><stop offset="1" stop-color="#f3a95a"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#ffdf9a" stop-opacity=".85"/><stop offset=".5" stop-color="#ffc877" stop-opacity=".28"/><stop offset="1" stop-color="#ffc877" stop-opacity="0"/></radialGradient>
    <linearGradient id="pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58a0a0" stop-opacity=".45"/><stop offset="1" stop-color="#1d5661"/></linearGradient>
    <radialGradient id="sunglow"><stop offset="0" stop-color="#fff4cc"/><stop offset=".45" stop-color="#ffe3a0" stop-opacity=".6"/><stop offset="1" stop-color="#ffe3a0" stop-opacity="0"/></radialGradient>
  </defs>
  <circle cx="200" cy="196" r="150" fill="url(#sunglow)"><animate attributeName="r" from="110" to="175" dur="5s" fill="freeze"/></circle>
  <circle cx="200" cy="214" r="62" fill="#fff3cf"/>
  <rect x="-1600" y="602" width="3600" height="900" fill="#3f8a92"/>
  <g transform="translate(0 1206) scale(1 -1)" opacity=".5">${building.replace(/ data-i="\d+"/g, '')}</g>
  <rect x="-1600" y="602" width="3600" height="900" fill="url(#pool)"/>
  <g stroke="#ffd9a0" stroke-opacity=".28" stroke-width="1" stroke-linecap="round">${Array.from({ length: 16 }, (_, k) => `<path d="M${150 + (k * 37) % 90 - (k % 3) * 30} ${612 + k * 6}h${18 + (k * 13) % 34}"/>`).join('')}</g>
  <path d="M-1600 602V572Q-900 548-420 574T20 580V602zM380 602V580Q640 556 1000 572T2000 566V602z" fill="#5d8f86"/>
  ${building}${big}
  <rect x="-1600" y="600" width="3600" height="4" fill="#e3d0be"/>
  ${bush(64)}${bush(336)}${bush(-30)}${bush(430)}
  ${palm(2, 602, 1.15, 1)}${palm(398, 602, 1.2, -1)}${palm(-46, 602, 1.5, 1)}${palm(450, 602, 1.45, -1)}
  ${lights}</svg>`;
}
