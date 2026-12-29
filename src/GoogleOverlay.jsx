import {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';

// 구글 지도 위 한 지점에 React 요소를 올린다. x, y는 요소에서 그 지점에 맞출 자리(0~1)다.
export default function GoogleOverlay({map, lat, lng, x = 0.5, y = 0.5, z = 0, children}) {
  const [box] = useState(() => Object.assign(document.createElement('div'), {style: 'position:absolute'}));
  useEffect(() => {
    const o = new google.maps.OverlayView();
    o.onAdd = () => { google.maps.OverlayView.preventMapHitsAndGesturesFrom(box); o.getPanes().floatPane.append(box); };
    o.draw = () => {
      const p = o.getProjection().fromLatLngToDivPixel(new google.maps.LatLng(lat, lng));
      box.style.cssText = `position:absolute;left:${p.x}px;top:${p.y}px;transform:translate(${-x * 100}%,${-y * 100}%);z-index:${z}`;
    };
    o.onRemove = () => box.remove();
    o.setMap(map);
    return () => o.setMap(null);
  }, [map, box, lat, lng, x, y, z]);
  return createPortal(children, box);
}
