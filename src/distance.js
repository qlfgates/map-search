export function distance(a, b) {
  const r = Math.PI / 180, h = Math.sin((a.lat - b.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((a.lng - b.lng) * r / 2) ** 2;
  const m = 12742000 * Math.asin(Math.sqrt(h));
  return m < 1000 ? Math.round(m) + 'm' : (m / 1000).toFixed(m < 1e4 ? 1 : 0) + 'km';
}
