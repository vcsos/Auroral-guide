import { withBase } from './paths.ts';

export const ICON_PATHS = {
  gallery: 'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM3 17l5-5 4 4 4-6 5 7M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  zoom: 'M18 10a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0Zm-2 5 5 6M7 10h7m-3.5-3.5v7',
  copy: 'M8 8h13v13H8ZM16 5V3H3v13h2',
  check: 'm4 12 5 5L20 6',
  expand: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M8 12h8',
  collapse: 'M8 3v5H3m18 0h-5V3M3 16h5v5m8 0v5-5h5',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.2',
  warning: 'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3ZM12 10v4m0 3v.2',
  book: 'M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  history: 'M3 11a9 9 0 1 1 2.8 7.6M3 5v6h6m3-4v5l3.5 2',
  page: 'M6 2.5h8L19 8v13.5H5V2.5ZM14 3v5h5M9 12h6M9 16h5',
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4.5 21a7.5 7.5 0 1 1 15 0',
  calendar: 'M5 5H19a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 10h18M8 3v4M16 3v4M8 14h.2m3.8 0h.2m3.8 0h.2M8 17h.2m3.8 0h.2',
  bookmark: 'M5.5 5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v16L12 17l-6.5 4Z',
  link: 'M9 7H7a5 5 0 0 0 0 10h2M15 7h2a5 5 0 0 1 0 10h-2M7.5 12h9',
  search: 'M20.5 20.5 16 16 M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 1 1 15 0',
  right: 'M3 12h18m-7-7 7 7-7 7',
  arrow: 'M5 19 19 5M5 5h14v14',
  back: 'M21 12H3m7 7-7-7 7-7',
  moon: 'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.6 1.6m10.8 10.8L19 19M5 19l1.6-1.6M17.4 6.6 19 5',
  menu: 'M3 7h18M3 16h18',
  close: 'M5 5l14 14M19 5 5 19',
  pause: 'M9 6v12M15 6v12',
  play: 'm8 5 10 7-10 7z',
  list: 'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
  up: 'M12 21V3M5 10l7-7 7 7',
  spark: 'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
  share: 'M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13',
  mail: 'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm0 0 9 7 9-7',
  qr: 'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 2h2m3 0h2m-7 3h2m3-1v3m-3 0h3',
  chevron: 'm9 6 6 6-6 6',
  chart: 'M4 19h16M7 16v-5M12 16V7M17 16v-8',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Z',
} as const;

export type IconName = keyof typeof ICON_PATHS;

export function ic(k: IconName, n = 19): string {
  const fill = k === 'spark' ? 'currentColor' : 'none';
  const sw = k === 'pause' ? 2.8 : 1.75;
  return `<svg width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true" fill="${fill}" stroke="currentColor" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"><path d="${ICON_PATHS[k]}"/></svg>`;
}

export const GITHUB_MARK = `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>`;

export function objectArt(type: string, base?: string): string {
  return `<img class="object" src="${withBase(`/assets/icons/${type}.svg`, base)}" width="128" height="128" alt="" aria-hidden="true" draggable="false">`;
}
