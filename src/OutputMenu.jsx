import Dropdown from './Dropdown.jsx';

// 지도 왼쪽 위의 출력 목록: 인쇄, 엑셀
export default function OutputMenu({busy, onPrint, onExcel}) {
  return <Dropdown id="out" label={busy ? '준비 중' : '출력'} busy={busy} items={[
    {id: 'toPrint', text: '인쇄', run: onPrint},
    {id: 'toExcel', text: '엑셀(링크)', run: onExcel},
  ]} />;
}
