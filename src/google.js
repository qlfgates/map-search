import {GOOGLE_KEY} from './config.js';

let sdk;
// 구글 지도 스크립트를 한 번만 불러온다.
export function loadGoogle() {
  return sdk ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    window.googleReady = ok;
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_KEY)}&v=weekly&loading=async&language=ko&region=KR&callback=googleReady`;
    s.onerror = () => { sdk = null; s.remove(); no(Error('sdk')); };
    document.head.append(s);
  }).then(() => Promise.all([google.maps.importLibrary('maps'), google.maps.importLibrary('places')]));
}

// 요청하는 항목이 요금을 정한다. 전화번호, 영업시간, 평점을 넣으면 더 비싼 등급이 되어 무료 사용량이 줄어든다.
const FIELDS = ['id', 'displayName', 'formattedAddress', 'location', 'types', 'googleMapsURI'];

// 주차장, 입구처럼 찾는 곳에 딸린 시설은 결과에서 뺀다. [시설 판별, 그 시설을 직접 찾는 검색어]
const EXTRAS = [
  [p => p.types.some(t => /^parking/.test(t)) || /주차장$/.test(p.name), /주차|파킹|parking/i],
  [p => /((?<!대)입구|출구|입출구)\s*\d*$/.test(p.name), /(?<!대)입구|출구/],
  [p => p.types.includes('public_bathroom') || /화장실$/.test(p.name), /화장실|toilet|restroom/i],
  [p => /매표소$/.test(p.name), /매표/],
];

// 한 번에 최대 20곳. bounds가 있으면 그 안에서만, at이 있으면 그 둘레를 우선해 찾는다.
export async function searchGoogle(q, {bounds, at}) {
  const {places} = await google.maps.places.Place.searchByText({
    textQuery: q, fields: FIELDS, language: 'ko', region: 'kr', maxResultCount: 20,
    ...(bounds ? {locationRestriction: bounds} : at && {locationBias: {center: at, radius: 5000}}),
  });
  return places.map(p => ({
    id: p.id, name: p.displayName || '', addr: (p.formattedAddress || '').replace(/^대한민국 /, ''),
    lat: p.location.lat(), lng: p.location.lng(), types: p.types || [], web: p.googleMapsURI,
  })).filter(p => !EXTRAS.some(([is, wanted]) => is(p) && !wanted.test(q)));
}
