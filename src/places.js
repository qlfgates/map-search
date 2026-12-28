const KEY = 'map-search-saved';

export function loadSaved() {
  try {
    const a = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(a) ? a.filter(p => p && Number.isFinite(p.lat) && Number.isFinite(p.lng)) : [];
  } catch { return []; }
}
export function storeSaved(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* 저장소를 쓸 수 없으면 이번 방문에만 유지된다 */ }
}

export const idOf = p => p.lat.toFixed(5) + ',' + p.lng.toFixed(5) + p.name;

export function distance(a, b) {
  const r = Math.PI / 180, h = Math.sin((a.lat - b.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((a.lng - b.lng) * r / 2) ** 2;
  const m = 12742000 * Math.asin(Math.sqrt(h));
  return m < 1000 ? Math.round(m) + 'm' : (m / 1000).toFixed(m < 1e4 ? 1 : 0) + 'km';
}
