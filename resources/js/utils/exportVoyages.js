import { formatNumber } from './format';

const COMPANY_LOGO_URL = '/images/logo-pbm-light.png';
let cachedLogoAssets = null;

async function loadLogoAssets() {
  if (cachedLogoAssets) {
    return cachedLogoAssets;
  }

  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = COMPANY_LOGO_URL;
    });

    const width = img.naturalWidth || 200;
    const height = img.naturalHeight || 160;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    ctx.drawImage(img, 0, 0, width, height);
    const pngDataUrl = canvas.toDataURL('image/png');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const base64 = jpgDataUrl.split(',')[1] || '';
    const binaryStr = atob(base64);
    const jpgBytes = new Uint8Array(binaryStr.length);
    for (let i = 0; i < binaryStr.length; i += 1) {
      jpgBytes[i] = binaryStr.charCodeAt(i);
    }

    cachedLogoAssets = { width, height, pngDataUrl, jpgBytes };
    return cachedLogoAssets;
  } catch {
    return null;
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pdfText(value, maxLen = 40) {
  const clean = String(value ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const truncated = clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}.` : clean;
  return truncated.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function encodeAscii(str) {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i += 1) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
}

function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function buildVoyagesExcelHtml({ vessel, voyages, logoDataUrl }) {
  const vesselName = vessel?.vessel_name || '-';
  const imo = vessel?.imo_number || '-';
  const callSign = vessel?.call_sign || '-';
  const flag = vessel?.flag || '-';
  const vesselType = vessel?.vessel_type || '-';
  const gtDwt = `${formatNumber(vessel?.gross_tonnage)} GT / ${formatNumber(vessel?.dwt)} DWT`;
  const totalManifests = voyages.reduce((acc, v) => acc + (v.manifests?.length ?? 0), 0);

  const rowsHtml = voyages
    .map((v, idx) => {
      const docText = v.completeness ? `${v.completeness.verified}/${v.completeness.total}` : '-';
      return `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(v.voyage_number || '-')}</strong></td>
        <td>${escapeHtml(String(v.operation_type || '-').toUpperCase())}</td>
        <td>${escapeHtml(v.agent?.name || '-')}</td>
        <td>${escapeHtml(v.berth_location || '-')}</td>
        <td>${escapeHtml(v.eta ? `${v.eta} WIB` : '-')}</td>
        <td>${escapeHtml(v.etd ? `${v.etd} WIB` : '-')}</td>
        <td>${escapeHtml(String(v.status || '-').toUpperCase())}</td>
        <td>${escapeHtml(formatNumber(v.manifests?.length ?? 0))}</td>
        <td>${escapeHtml(docText)}</td>
      </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Daftar Voyage - ${escapeHtml(vesselName)}</title>
  <style>
    body { font-family: Arial, Helvetica, sans-serif; font-size: 11px; color: #111827; margin: 16px; }
    .meta { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    .meta td { padding: 3px 6px; border: none; font-size: 11px; vertical-align: middle; text-align: left; }
    table.data { width: 100%; border-collapse: collapse; }
    table.data th, table.data td { border: 1px solid #cbd5e1; padding: 5px 6px; text-align: center; vertical-align: middle; }
    table.data thead th { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; vertical-align: middle; }
    table.data tfoot td { background-color: #f1f5f9; font-weight: bold; text-align: center; vertical-align: middle; }
  </style>
</head>
<body>
  <table class="meta">
    <tr>
      ${logoDataUrl ? `<td rowspan="2" style="width:72px;"><img src="${logoDataUrl}" width="64" height="52" alt="PBM LSM" /></td>` : ''}
      <td colspan="3"><h2 style="margin:0;">LAPORAN DAFTAR VOYAGE KAPAL - PBM LSM</h2></td>
    </tr>
    <tr>
      <td colspan="3" style="color:#475569;">Perusahaan Bongkar Muat (PBM LSM) &middot; Kapal: ${escapeHtml(vesselName)}</td>
    </tr>
  </table>
  <table class="meta">
    <tr>
      <td><strong>Nama Kapal</strong>: ${escapeHtml(vesselName)}</td>
      <td><strong>IMO / Call Sign</strong>: ${escapeHtml(imo)} / ${escapeHtml(callSign)}</td>
      <td><strong>Bendera</strong>: ${escapeHtml(flag)}</td>
    </tr>
    <tr>
      <td><strong>Tipe Kapal</strong>: ${escapeHtml(vesselType)}</td>
      <td><strong>GT / DWT</strong>: ${escapeHtml(gtDwt)}</td>
      <td><strong>Dicetak</strong>: ${escapeHtml(new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }))} WIB</td>
    </tr>
  </table>
  <table class="data">
    <thead>
      <tr>
        <th>No</th>
        <th>No. Voyage</th>
        <th>Operasi</th>
        <th>Agen Kapal</th>
        <th>Lokasi Sandar</th>
        <th>ETA (WIB)</th>
        <th>ETD (WIB)</th>
        <th>Status</th>
        <th>Manifest</th>
        <th>Dokumen</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
    <tfoot>
      <tr>
        <td colspan="8">TOTAL (${voyages.length} VOYAGE)</td>
        <td>${escapeHtml(formatNumber(totalManifests))}</td>
        <td>-</td>
      </tr>
    </tfoot>
  </table>
</body>
</html>`;
}

export async function exportVoyagesToExcel({ vessel, voyages }) {
  const logo = await loadLogoAssets();
  const html = buildVoyagesExcelHtml({
    vessel,
    voyages,
    logoDataUrl: logo?.pngDataUrl || null,
  });
  const blob = new Blob(['\ufeff', html], {
    type: 'application/vnd.ms-excel;charset=utf-8',
  });
  const vesselSlug = (vessel?.vessel_name || 'kapal').replace(/[^a-zA-Z0-9]+/g, '-');
  triggerDownload(blob, `Daftar-Voyage-${vesselSlug}.xls`);
}

export async function exportVoyagesToPdf({ vessel, voyages }) {
  const logo = await loadLogoAssets();
  const pageWidth = 842; // A4 landscape pt
  const pageHeight = 595;
  const marginX = 28;
  const rowHeight = 17;
  const rowsPerPage = 25;
  const tableHeaderY = pageHeight - 108;
  const tableWidth = 786;

  const vesselName = vessel?.vessel_name || '-';
  const imo = vessel?.imo_number || '-';
  const callSign = vessel?.call_sign || '-';
  const flag = vessel?.flag || '-';
  const vesselType = vessel?.vessel_type || '-';
  const gtDwt = `${formatNumber(vessel?.gross_tonnage)} GT / ${formatNumber(vessel?.dwt)} DWT`;
  const totalManifests = voyages.reduce((acc, v) => acc + (v.manifests?.length ?? 0), 0);

  const cols = [
    { label: 'No', x: marginX, w: 30 },
    { label: 'No. Voyage', x: marginX + 30, w: 62 },
    { label: 'Operasi', x: marginX + 92, w: 68 },
    { label: 'Agen Kapal', x: marginX + 160, w: 148 },
    { label: 'Lokasi Sandar', x: marginX + 308, w: 132 },
    { label: 'ETA (WIB)', x: marginX + 440, w: 94 },
    { label: 'ETD (WIB)', x: marginX + 534, w: 94 },
    { label: 'Status', x: marginX + 628, w: 66 },
    { label: 'Manifest', x: marginX + 694, w: 46 },
    { label: 'Dokumen', x: marginX + 740, w: 46 },
  ];

  const logoDrawH = 42;
  const logoDrawW = logo ? Math.round((logo.width / logo.height) * logoDrawH) : 0;
  const headerTextX = logo ? marginX + logoDrawW + 12 : marginX;

  const drawCenteredCellText = (cmds, font, fontSize, rawText, colX, colW, cellY, cellH) => {
    const avgCharWidth = fontSize * (font === '/F2' ? 0.54 : 0.51);
    const maxChars = Math.max(4, Math.floor((colW - 6) / avgCharWidth));
    const displayStr = String(rawText ?? '')
      .replace(/[^\x20-\x7E]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const clipped = displayStr.length > maxChars ? `${displayStr.slice(0, maxChars - 1)}.` : displayStr;
    const estWidth = Math.min(colW - 6, clipped.length * avgCharWidth);
    const textX = Number((colX + Math.max(3, (colW - estWidth) / 2)).toFixed(2));
    const textY = Number((cellY + (cellH - fontSize * 0.72) / 2).toFixed(2));
    cmds.push(`BT ${font} ${fontSize} Tf ${textX} ${textY} Td (${pdfText(clipped, maxChars + 2)}) Tj ET`);
  };

  const totalPages = Math.max(1, Math.ceil(voyages.length / rowsPerPage));
  const printedAtText = `Dicetak: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`;
  const pageStreams = [];

  for (let p = 0; p < totalPages; p += 1) {
    const slice = voyages.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
    const cmds = [];

    if (logo) {
      const logoY = pageHeight - 66;
      cmds.push(`q ${logoDrawW} 0 0 ${logoDrawH} ${marginX} ${logoY} cm /Im1 Do Q`);
    }

    cmds.push('0.05 0.25 0.55 rg');
    cmds.push(
      `BT /F2 13 Tf ${headerTextX} ${pageHeight - 36} Td (${pdfText('LAPORAN DAFTAR VOYAGE KAPAL - PBM LSM', 85)}) Tj ET`,
    );
    cmds.push('0.1 0.1 0.1 rg');
    cmds.push(
      `BT /F1 8.5 Tf ${headerTextX} ${pageHeight - 50} Td (${pdfText(`Kapal: ${vesselName}  |  IMO: ${imo}  |  Call Sign: ${callSign}  |  Bendera: ${flag}`, 120)}) Tj ET`,
    );
    cmds.push(
      `BT /F1 8.5 Tf ${headerTextX} ${pageHeight - 62} Td (${pdfText(`Tipe: ${vesselType}  |  ${gtDwt}  |  Total Voyage: ${voyages.length}`, 120)}) Tj ET`,
    );

    let y = tableHeaderY;
    const headerH = 20;
    cmds.push('0.12 0.16 0.23 rg');
    cmds.push(`${marginX} ${y} ${tableWidth} ${headerH} re f`);
    cmds.push('1 1 1 rg');
    cols.forEach((c) => {
      drawCenteredCellText(cmds, '/F2', 8, c.label, c.x, c.w, y, headerH);
    });

    y -= rowHeight;
    slice.forEach((v, idx) => {
      const globalIdx = p * rowsPerPage + idx + 1;
      if (idx % 2 === 1) {
        cmds.push('0.96 0.97 0.99 rg');
        cmds.push(`${marginX} ${y} ${tableWidth} ${rowHeight} re f`);
      }
      cmds.push('0.82 0.85 0.9 RG 0.5 w');
      cmds.push(`${marginX} ${y} ${tableWidth} ${rowHeight} re S`);
      cmds.push('0.1 0.1 0.1 rg');

      const docText = v.completeness ? `${v.completeness.verified}/${v.completeness.total}` : '-';
      const values = [
        String(globalIdx),
        String(v.voyage_number || '-'),
        String(v.operation_type || '-').toUpperCase(),
        v.agent?.name || '-',
        v.berth_location || '-',
        v.eta ? `${v.eta}` : '-',
        v.etd ? `${v.etd}` : '-',
        String(v.status || '-').toUpperCase(),
        String(v.manifests?.length ?? 0),
        docText,
      ];

      cols.forEach((c, ci) => {
        drawCenteredCellText(cmds, ci === 1 ? '/F2' : '/F1', 7.5, values[ci], c.x, c.w, y, rowHeight);
      });

      y -= rowHeight;
    });

    if (p === totalPages - 1) {
      const totalH = 20;
      const totalY = y + rowHeight - totalH;
      cmds.push('0.91 0.94 0.97 rg');
      cmds.push(`${marginX} ${totalY} ${tableWidth} ${totalH} re f`);
      cmds.push('0.65 0.7 0.78 RG 0.7 w');
      cmds.push(`${marginX} ${totalY} ${tableWidth} ${totalH} re S`);
      cmds.push('0.05 0.1 0.2 rg');
      drawCenteredCellText(cmds, '/F2', 8, `TOTAL (${voyages.length} VOYAGE)`, marginX, cols[8].x - marginX, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, String(totalManifests), cols[8].x, cols[8].w, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, '-', cols[9].x, cols[9].w, totalY, totalH);
    }

    cmds.push('0.45 0.5 0.55 rg');
    cmds.push(`BT /F1 7.5 Tf ${marginX} 18 Td (${pdfText(printedAtText, 60)}) Tj ET`);
    cmds.push(`BT /F1 7.5 Tf ${pageWidth - 95} 18 Td (${pdfText(`Halaman ${p + 1} / ${totalPages}`, 25)}) Tj ET`);

    pageStreams.push(cmds.join('\n'));
  }

  const objects = [];
  const addTextObj = (str) => {
    objects.push([encodeAscii(str)]);
    return objects.length;
  };
  const addBinaryObj = (headerStr, binBytes, footerStr) => {
    objects.push([encodeAscii(headerStr), binBytes, encodeAscii(footerStr)]);
    return objects.length;
  };

  const catalogId = addTextObj('');
  const pagesId = addTextObj('');
  const fontRegularId = addTextObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldId = addTextObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  let imageObjId = null;
  if (logo?.jpgBytes?.length) {
    imageObjId = addBinaryObj(
      `<< /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.jpgBytes.length} >>\nstream\n`,
      logo.jpgBytes,
      '\nendstream',
    );
  }

  const xObjectRes = imageObjId ? `/XObject << /Im1 ${imageObjId} 0 R >>` : '';
  const pageIds = [];
  pageStreams.forEach((stream) => {
    const contentId = addTextObj(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId = addTextObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> ${xObjectRes} >> /Contents ${contentId} 0 R >>`,
    );
    pageIds.push(pageId);
  });

  objects[catalogId - 1] = [encodeAscii(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`)];
  objects[pagesId - 1] = [
    encodeAscii(
      `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`,
    ),
  ];

  const chunks = [];
  let byteOffset = 0;
  const pushBytes = (bytes) => {
    chunks.push(bytes);
    byteOffset += bytes.length;
  };

  pushBytes(encodeAscii('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n'));
  const offsets = [0];
  objects.forEach((parts, idx) => {
    offsets.push(byteOffset);
    pushBytes(encodeAscii(`${idx + 1} 0 obj\n`));
    parts.forEach((part) => pushBytes(part));
    pushBytes(encodeAscii('\nendobj\n'));
  });

  const xrefPos = byteOffset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  pushBytes(encodeAscii(xref));

  const blob = new Blob(chunks, { type: 'application/pdf' });
  const vesselSlug = vesselName.replace(/[^a-zA-Z0-9]+/g, '-');
  triggerDownload(blob, `Daftar-Voyage-${vesselSlug}.pdf`);
  return true;
}
