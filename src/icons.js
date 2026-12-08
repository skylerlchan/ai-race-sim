// Every icon in the game, drawn by hand as 24 by 24 line art.
const P = {
  compute: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  cap: '<rect x="7" y="7" width="10" height="10" rx="2"/><circle cx="12" cy="12" r="1.8"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  safety: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  accident: '<path d="M12 3L2 20h20z"/><path d="M12 10v5M12 17.4v.4"/>',
  happy: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.5 2.2 2 3.5 2s2.5-.5 3.5-2M9 9.5v.6M15 9.5v.6"/>',
  rival: '<path d="M5 21V4M5 4h12l-2.5 4L17 12H5"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
  learn: '<path d="M3 20h18M4 16l5-5 4 3 7-8M16 6h4v4"/>',
  server: '<rect x="4" y="3" width="16" height="6" rx="1.5"/><rect x="4" y="10.5" width="16" height="6" rx="1.5"/><path d="M7 6h.01M7 13.5h.01M8 20.5h8M12 16.5v4"/>',
  wave: '<path d="M2 10c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/><path d="M2 17c2-4 4-4 6 0s4 4 6 0 4-4 6 0" opacity=".55"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V4.5M9 13v1.5M15 13v1.5M2.5 12.5v3M21.5 12.5v3"/><circle cx="12" cy="3.5" r="1"/>',
  loop: '<path d="M7.5 8.5c-5 0-5 7 0 7 3.5 0 5.5-7 9-7 5 0 5 7 0 7-3.5 0-5.5-7-9-7z"/>',
  star: '<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M7.5 15h9"/>',
  eye: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21M8 10.5h5M10.5 8v5"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 018 0V11"/>',
  watch: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  heart: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  glass: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  book: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h6M9 16h6"/>',
  horn: '<path d="M3 10v4h3l8 5V5L6 10z"/><path d="M17.5 9a4 4 0 010 6M20 6.5a8 8 0 010 11"/>',
  case: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c2 2.5 10 2.5 12 0v-4.5M22 9v6"/>',
  pillars: '<path d="M3 9l9-6 9 6z"/><path d="M5.5 9v9M10 9v9M14 9v9M18.5 9v9M3 21h18M4 18h16"/>',
  coins: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  hands: '<circle cx="8.5" cy="12" r="5"/><circle cx="15.5" cy="12" r="5"/>',
  spy: '<circle cx="7" cy="14" r="4"/><circle cx="17" cy="14" r="4"/><path d="M11 14h2M5 10l2-5h2M19 10l-2-5h-2"/>',
  leaf: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15"/><path d="M5 19c3-5 6-8 11-10"/>',
  drop: '<path d="M12 3c4 5 6.5 8 6.5 11.5a6.5 6.5 0 01-13 0C5.5 11 8 8 12 3z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 9a4 4 0 010 6"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9.5l4 5M21 9.5l-4 5"/>',
};
P.money = '<path d="M12 2.5v19M16.5 7.5c-1-1.6-2.5-2.2-4.5-2.2-2.6 0-4.6 1.2-4.6 3.2 0 4.7 9.6 2.1 9.6 6.8 0 2-2 3.3-5 3.3-2.3 0-4.1-.8-5.1-2.3"/>';
P.peer = '<path d="M5 21V4M5 4h11l-2.5 4 2.5 4H5"/>'; P.compute = P.money; P.env = P.leaf;
P.pen = '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>';
P.arrow = '<path d="M12 3v15M5 12l7 7 7-7"/>';
P.link = '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>';
P.share = '<path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/>';
P.restart = '<path d="M4 12a8 8 0 108-8 8.5 8.5 0 00-6 2.5L4 8.5"/><path d="M4 3.5v5h5"/>';
P.download = '<path d="M12 3v12M7.5 10.5L12 15l4.5-4.5"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"/>';
P.image = '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M21 16l-5.5-5.5L5 20"/>';
P.close = '<path d="M6 6l12 12M18 6L6 18"/>';
P.netx = '<path d="M4 4l16 16M20 4L4 20"/>';
P.netfb = '<path d="M14.5 21v-8h3l.5-3.5h-3.5V7.5c0-1 .4-1.8 1.9-1.8H18V2.6c-.4 0-1.6-.2-2.9-.2-2.9 0-4.6 1.7-4.6 4.8v2.3H7.5V13h3v8"/>';
P.netig = '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>';
P.netli = '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M8 10.5V16.5M8 7.5v.01M11.5 16.5v-6M11.5 13c0-1.6 1-2.6 2.4-2.6s2.1 1 2.1 2.6v3.5"/>';
P.risk = P.accident;
P.unrest = '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="8.5" r="2.6"/><path d="M2.5 20c0-4 2.5-6 5.5-6s5.5 2 5.5 6M14.5 14.4c.6-.2 1.3-.4 2-.4 2.8 0 5 1.9 5 5.5"/>';
P.tension = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.5 3 3.5 15 0 18M12 3c-3.5 3-3.5 15 0 18"/>';
P.radar = '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12l6.3-6.3"/>';
P.wall = '<rect x="3" y="6" width="18" height="12"/><path d="M3 12h18M9 6v6M15 6v6M6 12v6M12 12v6M18 12v6"/>';
P.scan = '<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M7 12h10"/>';
P.bolt = '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>';
P.switch = '<path d="M12 3v9M6.5 6.5a8 8 0 1011 0"/>';
P.acc = P.accident; P.income = P.compute; P.growth = P.cap; P.rivalStep = P.rival; P.theftProof = P.lock;

const WRAP = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';

// A standalone icon for HTML.
export const icon = (name, size = 18) => `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" ${WRAP}>${P[name] ?? ''}</svg>`;
// The same drawing as a group, centered on 0,0, for use inside a larger SVG.
export const iconG = (name, scale = 1) => `<g class="ic" transform="scale(${scale}) translate(-12 -12)" ${WRAP}>${P[name] ?? ''}</g>`;
