import {strToU8, zipSync} from 'fflate';

// 검색 결과를 엑셀 파일로 받는다. 카카오 정책상 이름, 주소, 전화번호, 좌표는 파일로 저장할 수 없어
// 저장이 허용된 카카오맵 링크와 사용자가 입력한 검색 조건만 넣는다.
const esc = t => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = t => `<c t="inlineStr"><is><t>${esc(t)}</t></is></c>`;
const link = url => url ? `<c s="1" t="str"><f>HYPERLINK("${esc(url)}","카카오맵에서 보기")</f><v>카카오맵에서 보기</v></c>` : text('');
const NS = 'http://schemas.openxmlformats.org', XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

export function makeExcel(list, {query, region, date}) {
  const rows = [['번호', '검색어', '지역', '검색한 날', '카카오맵 링크', '메모'].map(text).join('')]
    .concat(list.map((p, i) => `<c><v>${i + 1}</v></c>` + text(query) + text(region) + text(date) + link(p.web) + text('')));
  const file = {
    '[Content_Types].xml': `<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': `<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets><sheet name="검색 결과" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `<styleSheet xmlns="${NS}/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><u/><sz val="11"/><color rgb="FF0B4EA2"/><name val="맑은 고딕"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0" xfId="0"/><xf fontId="1" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${NS}/spreadsheetml/2006/main"><cols>${[7, 26, 22, 14, 20, 40].map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map(r => `<row>${r}</row>`).join('')}</sheetData></worksheet>`,
  };
  return zipSync(Object.fromEntries(Object.entries(file).map(([k, v]) => [k, strToU8(XML + v)])));
}

export function downloadExcel(list, info) {
  const url = URL.createObjectURL(new Blob([makeExcel(list, info)], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a = Object.assign(document.createElement('a'), {href: url, download: `검색결과_${info.date}.xlsx`});
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
