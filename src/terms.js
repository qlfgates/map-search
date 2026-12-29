// '교촌치킨, 자담치킨'처럼 쉼표로 나눈 검색어들. 한꺼번에 너무 많이 호출하지 않도록 5개까지만 찾는다.
export const MAX_TERMS = 5;
export const splitTerms = text => [...new Set(text.split(/[,，、]/).map(t => t.trim()).filter(Boolean))];

// 주소창의 #검색어&r=지역. 카카오맵과 구글맵 화면이 함께 쓴다.
export const readHash = () => { try { return location.hash.slice(1).split('&r=').map(decodeURIComponent); } catch { return []; } };
export const writeHash = (q, area) => history.replaceState(null, '', '#' + encodeURIComponent(q) + (area ? '&r=' + encodeURIComponent(area) : ''));
