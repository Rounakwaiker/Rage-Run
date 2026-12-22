const paths:Record<string,string>={
 play:'<path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/>',
 map:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9c2 2 2 4 0 6m2-9c5 4 5 8 0 12"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
 settings:'<path d="m9 3 1-1h4l1 3 3 1 2-1 2 4-2 2v3l2 2-2 4-3-1-2 1-1 3h-4l-1-3-3-1-2 1-2-4 2-2v-3L2 9l2-4 3 1 2-1z"/><circle cx="12" cy="12" r="3"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
 arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
 back:'<path d="M20 12H5m6-6-6 6 6 6"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>',
 restart:'<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>',
 gem:'<path d="m12 2 8 8-8 12-8-12zM4 10h16M8 10l4 12 4-12"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 3"/>',
 skull:'<path d="M5 15a9 9 0 1 1 14 0l-2 2v4H7v-4zM9 10v3m6-3v3m-5 5v3m4-3v3"/>',
 trophy:'<path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3a5 5 0 0 0 5 5m9-8h4v3a5 5 0 0 1-5 5m-4 2v5m-5 1h10"/>',
 shop:'<path d="M3 9l2-6h14l2 6M3 9c0 4 5 4 5 0 0 4 4 4 4 0 0 4 4 4 4 0 0 4 5 4 5 0M5 13v8h14v-8m-9 8v-6h4v6"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 flag:'<path d="M5 22V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>'
};
export function icon(name:string,size=20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]??''}</svg>`;
}
export function brandMark() {
  return `<svg viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true"><path fill="#ff796a" d="M3 3h21v4h5v18h-5v4H3z"/><path fill="#292342" d="M8 8h13v3h4v7h-5l6 7h-7l-5-7h-2v7H8zm4 4v3h8v-3z" fill-rule="evenodd"/><path fill="#ffd477" d="M3 3h21v3H3z"/></svg>`;
}
