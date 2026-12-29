const icons = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/>',
  learn:'<rect x="3.5" y="6" width="14" height="15" rx="2.5" transform="rotate(-10 10.5 13.5)"/><path d="m9 3 10.5.7c1.6.1 2.4 1 2.3 2.5L20.9 17"/>',
  chart:'<path d="M4.5 20v-6.5M12 20V4m7.5 16V9.5" stroke-width="2.4"/>',
  gear:'<path d="m9.7 3 .5-1h3.6l.5 1 .6 1.7 1.6.9 1.8-.4 1.1.1 1.9 3.3-.6 1-1.2 1.4v2l1.2 1.4.6 1-1.9 3.3-1.1.1-1.8-.4-1.6.9-.6 1.7-.5 1h-3.6l-.5-1-.6-1.7-1.6-.9-1.8.4-1.1-.1-1.9-3.3.6-1L4.5 13v-2L3.3 9.6l-.6-1 1.9-3.3 1.1-.1 1.8.4 1.6-.9Z"/><circle cx="12" cy="12" r="3.35"/>',
  moon:'<path d="M20.9 13A9 9 0 0 1 11 3.1a9.1 9.1 0 1 0 9.9 9.9Z"/>',
  sun:'<circle cx="12" cy="12" r="4.4"/><path d="M12 1.7v2.1m0 16.4v2.1M1.7 12h2.1m16.4 0h2.1M4.7 4.7l1.6 1.6m11.4 11.4 1.6 1.6m0-14.6-1.6 1.6M6.3 17.7l-1.6 1.6"/>',
  down:'<path d="m5.5 9 6.5 6.4L18.5 9" stroke-width="2.2"/>',
  cap:'<path d="M1.5 9 12 4l10.5 5L12 14zM5.2 11v6Q12 21 18.8 17v-6M22 9v6"/>',
  stack:'<rect x="2.5" y="7" width="19" height="14.5" rx="2.6"/><path d="M5 4h14M8 1.2h8"/>',
  clock:'<circle cx="12" cy="12" r="9.2"/><path d="M12 6.4V12l3.9 2.2"/>',
  repeat:'<path d="M20.7 9a9.1 9.1 0 0 0-15-3.8L3.1 8m0 0V3m0 5h5m-5 7a9.1 9.1 0 0 0 15 3.8l2.8-2.8m0 0v5m0-5H16"/>',
  play:'<path fill="currentColor" stroke-width="1.4" d="M5.2 4.2c0-1.6 1.2-2.3 2.6-1.5l12.1 7.8c1.3.8 1.3 2.2 0 3L7.8 21.3c-1.4.8-2.6.1-2.6-1.5Z"/>',
  book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  list:'<path d="M8.5 5.5h12M8.5 12h12M8.5 18.5h12M3 5.5h.4M3 12h.4M3 18.5h.4" stroke-width="2.3"/>',
  plus:'<path d="M12 5v14M5 12h14" stroke-width="2.1"/>',
  close:'<path d="m5.5 5.5 13 13m0-13-13 13" stroke-width="2.1"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="2.3"/>',
  unsure:'<path d="M5 12h14" stroke-width="2.3"/>',
  edit:'<path d="m14.5 5.5 4 4M4 20l4.5-.9L21 6.6a1.9 1.9 0 0 0 0-2.5L19.9 3a1.9 1.9 0 0 0-2.5 0L4.9 15.5 4 20Z"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14M10 10v7m4-7v7"/>',
  eye:'<path d="M1.6 12Q12-3.5 22.4 12 12 27.5 1.6 12Z"/><circle cx="12" cy="12" r="3.2"/>',
  database:'<ellipse cx="12" cy="5.5" rx="8" ry="3.3"/><path d="M4 5.5v13c0 4.4 16 4.4 16 0v-13M4 12c0 4.4 16 4.4 16 0"/>',
  phone:'<rect x="5.5" y="1.8" width="13" height="20.4" rx="2.6"/><path d="M11 18.5h2"/>',
  info:'<circle cx="12" cy="12" r="9.2"/><path d="M12 11v5m0-8.5v.1" stroke-width="2.3"/>',
  mechanik:'<path d="M8.5 3h7M12 3v17m0-17 6.3 11.2M4 16a12.6 12.6 0 0 0 15.7-.2" stroke-dasharray="0"/><circle cx="18.7" cy="15.2" r="2.9" fill="currentColor" stroke="none"/><path d="M9 5 3.6 14" stroke-dasharray="1.5 3.5"/>',
  funktion:'<text x="1" y="17" stroke="none" fill="currentColor" font-family="Georgia,serif" font-size="17" letter-spacing="-.7" font-weight="bold" font-style="italic">ƒ</text><text x="8" y="16" stroke="none" fill="currentColor" font-family="Georgia,serif" font-size="13.5" font-weight="bold" font-style="italic">(x)</text>',
  physik:'<g stroke-width="1.45"><ellipse cx="12" cy="12" rx="10.5" ry="4.25" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="10.5" ry="4.25" transform="rotate(90 12 12)"/><ellipse cx="12" cy="12" rx="10.5" ry="4.25" transform="rotate(150 12 12)"/></g><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  mikro:'<path d="M3 3v17a1 1 0 0 0 1 1h17M6.8 14.1l4.1-4.3 3.2 2.4L21 5.5m-5.1 0H21v5" stroke-width="1.9"/>',
  bookmark:'<path d="m5 21 7-5 7 5V5q0-2-2-2H7Q5 3 5 5Z"/>'
};
export const artStyles = {mechanik:'Pendel', funktion:'Komplexe Ebene', physik:'Welle', mikro:'Diagramm', book:'Buch'};
export function icon(name, size=20) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]||icons.book}</svg>`;
}
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
export const opt = (key, text, selected) => `<option value="${esc(key)}" ${key===selected?'selected':''}>${esc(text)}</option>`;
export const count = (n, singular='Karte', plural='Karten') => `${n} ${n===1?singular:plural}`;
export function tool(action, name, label, attrs='') {
  return `<button type="button" class="tool" data-action="${action}" title="${esc(label)}" aria-label="${esc(label)}" ${attrs}>${icon(name,21)}</button>`;
}
export function btn(action, label, glyph='', style='primary', extra='') {
  return `<button type="button" class="btn ${style}" data-action="${action}" ${extra}>${glyph?icon(glyph,glyph==='play'?17:19):''}${label}</button>`;
}
export function art(name) {
  return name==='book' ? `<div class="book-art">${icon('book',100)}</div>` :
    `<img class="illustration" draggable="false" src="assets/${name}.svg" alt="">`;
}
export const badge = name => `<span class="badge ${name}">${icon(name==='mechanik'?'gear':name,name==='funktion'?29:25)}</span>`;
