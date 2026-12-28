import {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {latLng} from './kakao.js';

// 지도 위 한 지점에 React 요소를 올린다.
export default function Overlay({map, lat, lng, x = 0.5, y = 0.5, z = 0, children}) {
  const [box] = useState(() => document.createElement('div'));
  useEffect(() => {
    const o = new window.kakao.maps.CustomOverlay({map, position: latLng({lat, lng}), content: box, clickable: true, xAnchor: x, yAnchor: y, zIndex: z});
    return () => o.setMap(null);
  }, [map, box, lat, lng, x, y, z]);
  return createPortal(children, box);
}
