// 두 곳 사이의 직선거리(m)
export function meters(a, b) {
  const r = Math.PI / 180, h = Math.sin((a.lat - b.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((a.lng - b.lng) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
export function distance(a, b) {
  const m = meters(a, b);
  return m < 1000 ? Math.round(m) + 'm' : (m / 1000).toFixed(m < 1e4 ? 1 : 0) + 'km';
}
export const byDistance = (list, at) => at ? [...list].sort((a, b) => meters(a, at) - meters(b, at)) : list;
