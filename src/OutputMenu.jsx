import Dropdown from './Dropdown.jsx';

// 지도 왼쪽 위의 출력 목록: 인쇄, 엑셀(정부 상가 정보), 엑셀(카카오맵 링크)
export default function OutputMenu({busy, onPrint, onStores, onExcel}) {
  return <Dropdown id="out" label={busy ? '준비 중' : '출력'} busy={busy} items={[
    {id: 'toPrint', text: '인쇄', run: onPrint},
    {id: 'toStores', text: '엑셀(이름·주소)', run: onStores},
    {id: 'toExcel', text: '엑셀(링크)', run: onExcel},
  ]} />;
}
