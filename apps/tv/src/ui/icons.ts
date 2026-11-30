/** Ícones de linha (constantes do código — únicos conteúdos inseridos via innerHTML). */
const A = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">';
const Z = '</svg>';

export const ICONS = {
  wifi:
    A +
    '<path d="M2.5 9a14 14 0 0 1 19 0"/><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1.2" fill="currentColor" stroke="none"/>' +
    Z,
  wifiOff:
    A +
    '<path d="M2.5 9a14 14 0 0 1 6-3.3" opacity=".5"/><path d="M14.5 5.5a14 14 0 0 1 7 3.5" opacity=".5"/><path d="M8.5 16a5 5 0 0 1 7 0" opacity=".5"/><path d="M3.5 3.5l17 17"/>' +
    Z,
  wired: A + '<rect x="5.5" y="9" width="13" height="9.5" rx="1.5"/><path d="M9 9V5.5h6V9"/><path d="M10 13v2.5M14 13v2.5"/>' + Z,
  search: A + '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>' + Z,
  settings:
    A +
    '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/><circle cx="12" cy="12" r="6.6"/>' +
    Z,
  home: A + '<path d="M3.5 11L12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>' + Z,
  play: A + '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z" fill="currentColor" stroke="none"/>' + Z,
  camera: A + '<rect x="3" y="7" width="12.5" height="10" rx="2"/><path d="M15.5 10.5L21 7.5v9l-5.5-3"/>' + Z,
  grid:
    A +
    '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>' +
    Z,
  star: A + '<path d="M12 3.8l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7 1-5.6-4.1-3.9 5.6-.8z"/>' + Z,
  starFilled:
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.8l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5 2.7 1-5.6-4.1-3.9 5.6-.8z"/></svg>',
  back: A + '<path d="M15 5l-7 7 7 7"/>' + Z,
  refresh: A + '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>' + Z,
  edit: A + '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>' + Z,
};
