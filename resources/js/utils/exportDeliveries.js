import { formatNumber, formatQty } from './format';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pdfText(value, maxLen = 40) {
  const clean = String(value ?? '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const truncated = clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}.` : clean;
  return truncated.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function loadLogoAssets() {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 200;
        const h = img.naturalHeight || 160;

        // PNG data URL for Excel
        const pngCanvas = document.createElement('canvas');
        pngCanvas.width = w;
        pngCanvas.height = h;
        const pngCtx = pngCanvas.getContext('2d');
        pngCtx.drawImage(img, 0, 0, w, h);
        const pngDataUrl = pngCanvas.toDataURL('image/png');

        // JPEG bytes (white background) for native PDF XObject (/DCTDecode)
        const jpgCanvas = document.createElement('canvas');
        jpgCanvas.width = w;
        jpgCanvas.height = h;
        const jpgCtx = jpgCanvas.getContext('2d');
        jpgCtx.fillStyle = '#ffffff';
        jpgCtx.fillRect(0, 0, w, h);
        jpgCtx.drawImage(img, 0, 0, w, h);
        const jpgDataUrl = jpgCanvas.toDataURL('image/jpeg', 0.92);
        const base64 = jpgDataUrl.split(',')[1] || '';
        const binaryStr = atob(base64);
        const jpgBytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i += 1) {
          jpgBytes[i] = binaryStr.charCodeAt(i);
        }

        resolve({ width: w, height: h, pngDataUrl, jpgBytes });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = '/images/logo.png';
  });
}

function buildPlateRecap(deliveries) {
  const map = new Map();
  deliveries.forEach((d) => {
    const plate = String(d.truck_plate || '-').trim().toUpperCase() || '-';
    if (!map.has(plate)) {
      map.set(plate, {
        plate,
        vendors: new Set(),
        tripCount: 0,
        totalPrimary: 0,
        totalSecondary: 0,
        totalNetKg: 0,
      });
    }
    const entry = map.get(plate);
    if (d.transporter_name) {
      entry.vendors.add(String(d.transporter_name).trim());
    }
    entry.tripCount += 1;
    entry.totalPrimary += Number(d.qty_delivered || 0);
    entry.totalSecondary += Number(d.secondary_qty || 0);
    entry.totalNetKg += Number(d.net_weight_kg || 0);
  });

  return Array.from(map.values())
    .sort((a, b) => a.plate.localeCompare(b.plate, 'id', { numeric: true, sensitivity: 'base' }))
    .map((entry) => ({
      ...entry,
      vendorText: Array.from(entry.vendors).join(', ') || '-',
    }));
}

function buildVendorRecap(deliveries) {
  const map = new Map();
  let grandPrimary = 0;

  deliveries.forEach((d) => {
    const vendorName = String(d.transporter_name || '-').trim() || '-';
    const plate = String(d.truck_plate || '').trim().toUpperCase();
    const qty = Number(d.qty_delivered || 0);
    grandPrimary += qty;

    if (!map.has(vendorName)) {
      map.set(vendorName, {
        vendorName,
        plates: new Set(),
        tripCount: 0,
        totalPrimary: 0,
        totalNetKg: 0,
      });
    }
    const entry = map.get(vendorName);
    if (plate) {
      entry.plates.add(plate);
    }
    entry.tripCount += 1;
    entry.totalPrimary += qty;
    entry.totalNetKg += Number(d.net_weight_kg || 0);
  });

  return Array.from(map.values())
    .sort((a, b) => a.vendorName.localeCompare(b.vendorName, 'id', { numeric: true, sensitivity: 'base' }))
    .map((entry) => ({
      ...entry,
      plateCount: entry.plates.size,
      sharePct: grandPrimary > 0 ? Number(((entry.totalPrimary / grandPrimary) * 100).toFixed(2)) : 0,
    }));
}

function buildManifestBalanceRecap(deliveries, targetManifestQty) {
  const targetQty = Number(targetManifestQty || 0);
  const chronological = [...deliveries].sort((a, b) => {
    const dateCmp = String(a.work_date || '').localeCompare(String(b.work_date || ''));
    if (dateCmp !== 0) return dateCmp;
    const shiftCmp = Number(a.shift_number || 0) - Number(b.shift_number || 0);
    if (shiftCmp !== 0) return shiftCmp;
    return Number(a.trip_sequence || 0) - Number(b.trip_sequence || 0);
  });

  const groupMap = new Map();
  chronological.forEach((d) => {
    const dateKey = d.work_date || d.work_date_formatted || '-';
    const shiftKey = String(d.shift_number || '-');
    const key = `${dateKey}|${shiftKey}`;
    if (!groupMap.has(key)) {
      groupMap.set(key, {
        workDateFormatted: d.work_date_formatted || d.work_date || '-',
        shiftNumber: shiftKey,
        tripCount: 0,
        deliveredPrimary: 0,
        deliveredSecondary: 0,
      });
    }
    const g = groupMap.get(key);
    g.tripCount += 1;
    g.deliveredPrimary += Number(d.qty_delivered || 0);
    g.deliveredSecondary += Number(d.secondary_qty || 0);
  });

  let runningBalance = targetQty;
  const rows = Array.from(groupMap.values()).map((g) => {
    const openingBalance = Number(runningBalance.toFixed(4));
    const deliveredPrimary = Number(g.deliveredPrimary.toFixed(4));
    const closingBalance = Number((openingBalance - deliveredPrimary).toFixed(4));
    runningBalance = closingBalance;
    return {
      ...g,
      openingBalance,
      deliveredPrimary,
      closingBalance,
    };
  });

  const totalDelivered = Number(
    rows.reduce((acc, r) => acc + r.deliveredPrimary, 0).toFixed(4),
  );
  const totalSecondary = Number(
    rows.reduce((acc, r) => acc + r.deliveredSecondary, 0).toFixed(4),
  );

  return {
    targetQty,
    totalDelivered,
    totalSecondary,
    finalBalance: Number((targetQty - totalDelivered).toFixed(4)),
    rows,
  };
}

function buildExcelHtml({
  manifest,
  deliveries,
  filters,
  primaryUnit,
  secondaryUnit,
  useSecondary,
  logoDataUrl,
}) {
  const vesselName = manifest?.voyage?.vessel?.vessel_name || '-';
  const voyageNumber = manifest?.voyage?.voyage_number || '-';
  const blNumber = manifest?.bl_number || '-';
  const commodity = manifest?.commodity_name || '-';
  const consignee = manifest?.consignee?.name || '-';
  const totalPrimary = deliveries.reduce((acc, d) => acc + Number(d.qty_delivered || 0), 0);
  const totalSecondary = deliveries.reduce((acc, d) => acc + Number(d.secondary_qty || 0), 0);
  const totalNetKg = deliveries.reduce((acc, d) => acc + Number(d.net_weight_kg || 0), 0);
  const vendorRecap = buildVendorRecap(deliveries);
  const plateRecap = buildPlateRecap(deliveries);
  const balanceRecap = buildManifestBalanceRecap(deliveries, manifest?.manifest_qty);

  const filterSummary = [
    filters.date ? `Tanggal: ${filters.date}` : 'Tanggal: Semua',
    filters.shift ? `Shift: ${filters.shift}` : 'Shift: Semua',
    filters.vendor ? `Vendor: ${filters.vendor}` : null,
    filters.search ? `Cari: "${filters.search}"` : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const rowsHtml = deliveries
    .map(
      (d, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>#${escapeHtml(d.trip_sequence)}</td>
        <td>${escapeHtml(d.sj_number)}</td>
        <td>${escapeHtml(d.do_number || '-')}</td>
        <td>${escapeHtml(d.work_date_formatted || d.work_date || '-')}</td>
        <td>Shift ${escapeHtml(d.shift_number)}</td>
        <td><strong>${escapeHtml(d.truck_plate)}</strong></td>
        <td>${escapeHtml(d.transporter_name || '-')}</td>
        <td>${escapeHtml(formatQty(d.qty_delivered, 3))} ${escapeHtml(primaryUnit)}</td>
        <td>${d.net_weight_kg > 0 ? `${escapeHtml(formatNumber(d.net_weight_kg))} Kg` : '-'}</td>
        <td>${escapeHtml((d.specifications ?? []).join(', ') || '-')}</td>
        <td>${escapeHtml(String(d.status || '').toUpperCase())}</td>
      </tr>
    `,
    )
    .join('');

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Riwayat Ritase Pengiriman - ${escapeHtml(vesselName)} (${escapeHtml(voyageNumber)})</title>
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
      <td colspan="3"><h2 style="margin:0;">${escapeHtml(buildDeliveryExportFileName(manifest, '').replace(/\.$/, '').toUpperCase())} - PBM LSM</h2></td>
    </tr>
    <tr>
      <td colspan="3" style="color:#475569;">Perusahaan Bongkar Muat (PBM LSM) &middot; ${escapeHtml(filterSummary)}</td>
    </tr>
  </table>
  <table class="meta">
    <tr>
      <td><strong>Kapal</strong>: ${escapeHtml(vesselName)}</td>
      <td><strong>Voyage</strong>: ${escapeHtml(voyageNumber)}</td>
      <td><strong>No. B/L</strong>: ${escapeHtml(blNumber)}</td>
    </tr>
    <tr>
      <td><strong>Komoditas</strong>: ${escapeHtml(commodity)}</td>
      <td><strong>Consignee</strong>: ${escapeHtml(consignee)}</td>
      <td><strong>Dicetak</strong>: ${escapeHtml(new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }))} WIB</td>
    </tr>
  </table>
  <table class="data">
    <thead>
      <tr>
        <th>No</th>
        <th>No. SJ</th>
        <th>Kode SJ</th>
        <th>No. DO</th>
        <th>Tanggal</th>
        <th>Shift</th>
        <th>Nopol Truk</th>
        <th>Vendor Truk</th>
        <th>Qty (${escapeHtml(primaryUnit)})</th>
        <th>Netto (Kg)</th>
        <th>Spesifikasi</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
    <tfoot>
      <tr>
        <td colspan="8">TOTAL (${deliveries.length} RITASE)</td>
        <td>${escapeHtml(formatQty(totalPrimary, 3))} ${escapeHtml(primaryUnit)}</td>
        <td>${totalNetKg > 0 ? `${escapeHtml(formatNumber(totalNetKg))} Kg` : '-'}</td>
        <td colspan="2"></td>
      </tr>
    </tfoot>
  </table>

  <br /><br />
  <h3 style="margin:12px 0 6px 0; page-break-before: always;">REKAP TOTAL RITASE PER VENDOR TRUK</h3>
  <table class="data">
    <thead>
      <tr>
        <th>No</th>
        <th>Vendor Truk</th>
        <th>Jumlah Armada (Nopol)</th>
        <th>Jumlah Ritase</th>
        <th>Total Qty (${escapeHtml(primaryUnit)})</th>
        <th>Porsi (%)</th>
        <th>Total Netto (Kg)</th>
      </tr>
    </thead>
    <tbody>
      ${vendorRecap
        .map(
          (row, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(row.vendorName)}</strong></td>
        <td>${escapeHtml(formatNumber(row.plateCount))} Unit</td>
        <td>${escapeHtml(formatNumber(row.tripCount))} Ritase</td>
        <td>${escapeHtml(formatQty(row.totalPrimary, 3))} ${escapeHtml(primaryUnit)}</td>
        <td>${escapeHtml(formatQty(row.sharePct, 2))}%</td>
        <td>${row.totalNetKg > 0 ? `${escapeHtml(formatNumber(row.totalNetKg))} Kg` : '-'}</td>
      </tr>`,
        )
        .join('')}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="2">TOTAL (${vendorRecap.length} VENDOR)</td>
        <td>${escapeHtml(formatNumber(plateRecap.length))} Unit</td>
        <td>${escapeHtml(formatNumber(deliveries.length))} Ritase</td>
        <td>${escapeHtml(formatQty(totalPrimary, 3))} ${escapeHtml(primaryUnit)}</td>
        <td>100%</td>
        <td>${totalNetKg > 0 ? `${escapeHtml(formatNumber(totalNetKg))} Kg` : '-'}</td>
      </tr>
    </tfoot>
  </table>

  <br /><br />
  <h3 style="margin:12px 0 6px 0; page-break-before: always;">REKAP TOTAL RITASE PER NOMOR PLAT</h3>
  <table class="data">
    <thead>
      <tr>
        <th>No</th>
        <th>Nopol Truk</th>
        <th>Vendor Truk</th>
        <th>Jumlah Ritase</th>
        <th>Total Qty (${escapeHtml(primaryUnit)})</th>
        <th>Total Netto (Kg)</th>
      </tr>
    </thead>
    <tbody>
      ${plateRecap
        .map(
          (row, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(row.plate)}</strong></td>
        <td>${escapeHtml(row.vendorText)}</td>
        <td>${escapeHtml(formatNumber(row.tripCount))} Ritase</td>
        <td>${escapeHtml(formatQty(row.totalPrimary, 3))} ${escapeHtml(primaryUnit)}</td>
        <td>${row.totalNetKg > 0 ? `${escapeHtml(formatNumber(row.totalNetKg))} Kg` : '-'}</td>
      </tr>`,
        )
        .join('')}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="3">TOTAL (${plateRecap.length} NOPOL)</td>
        <td>${escapeHtml(formatNumber(deliveries.length))} Ritase</td>
        <td>${escapeHtml(formatQty(totalPrimary, 3))} ${escapeHtml(primaryUnit)}</td>
        <td>${totalNetKg > 0 ? `${escapeHtml(formatNumber(totalNetKg))} Kg` : '-'}</td>
      </tr>
    </tfoot>
  </table>

  <br /><br />
  <h3 style="margin:12px 0 6px 0; page-break-before: always;">REKAP PENGURANGAN TARGET MANIFEST (BALANCE)</h3>
  <table class="meta">
    <tr>
      <td><strong>Target Manifest</strong>: ${escapeHtml(formatQty(balanceRecap.targetQty, 3))} ${escapeHtml(primaryUnit)}</td>
      <td><strong>Total Terkirim</strong>: ${escapeHtml(formatQty(balanceRecap.totalDelivered, 3))} ${escapeHtml(primaryUnit)}</td>
      <td><strong>Sisa Balance</strong>: ${escapeHtml(formatQty(balanceRecap.finalBalance, 3))} ${escapeHtml(primaryUnit)}</td>
    </tr>
  </table>
  <table class="data">
    <thead>
      <tr>
        <th>No</th>
        <th>Tanggal</th>
        <th>Shift</th>
        <th>Jumlah Ritase</th>
        <th>Stok Awal (${escapeHtml(primaryUnit)})</th>
        <th>Terkirim (${escapeHtml(primaryUnit)})</th>
        <th>Sisa Balance (${escapeHtml(primaryUnit)})</th>
      </tr>
    </thead>
    <tbody>
      ${balanceRecap.rows
        .map(
          (row, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>${escapeHtml(row.workDateFormatted)}</td>
        <td>Shift ${escapeHtml(row.shiftNumber)}</td>
        <td>${escapeHtml(formatNumber(row.tripCount))} Ritase</td>
        <td>${escapeHtml(formatQty(row.openingBalance, 3))} ${escapeHtml(primaryUnit)}</td>
        <td>-${escapeHtml(formatQty(row.deliveredPrimary, 3))} ${escapeHtml(primaryUnit)}</td>
        <td><strong>${escapeHtml(formatQty(row.closingBalance, 3))} ${escapeHtml(primaryUnit)}</strong></td>
      </tr>`,
        )
        .join('')}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="3">TOTAL / SISA AKHIR</td>
        <td>${escapeHtml(formatNumber(deliveries.length))} Ritase</td>
        <td>${escapeHtml(formatQty(balanceRecap.targetQty, 3))} ${escapeHtml(primaryUnit)}</td>
        <td>-${escapeHtml(formatQty(balanceRecap.totalDelivered, 3))} ${escapeHtml(primaryUnit)}</td>
        <td>${escapeHtml(formatQty(balanceRecap.finalBalance, 3))} ${escapeHtml(primaryUnit)}</td>
      </tr>
    </tfoot>
  </table>
</body>
</html>`;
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

function sanitizeFilePart(value, fallback = '') {
  return String(value ?? fallback)
    .replace(/[\\/:*?"<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildDeliveryExportFileName(manifest, ext) {
  const vessel = sanitizeFilePart(manifest?.voyage?.vessel?.vessel_name, 'Kapal');
  const rawVoyage = sanitizeFilePart(manifest?.voyage?.voyage_number, '');
  const voyage = rawVoyage
    ? /^voyage\b/i.test(rawVoyage)
      ? rawVoyage
      : `Voyage ${rawVoyage}`
    : 'Voyage';
  const profile = sanitizeFilePart(
    manifest?.cargo_profile?.name || manifest?.cargo_profile?.code || manifest?.commodity_name,
    'Muatan',
  );

  return `${vessel} ${voyage} Rekap Delivery ${profile}.${ext}`;
}

export async function exportDeliveriesToExcel(params) {
  const logo = await loadLogoAssets();
  const html = buildExcelHtml({ ...params, logoDataUrl: logo?.pngDataUrl || null });
  const blob = new Blob(['\ufeff', html], {
    type: 'application/vnd.ms-excel;charset=utf-8',
  });
  triggerDownload(blob, buildDeliveryExportFileName(params.manifest, 'xls'));
}

function encodeAscii(str) {
  const bytes = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i += 1) {
    bytes[i] = str.charCodeAt(i) & 0xff;
  }
  return bytes;
}

/**
 * Generates a direct-download A4 Landscape PDF 1.4 binary with embedded company logo.
 */
export async function exportDeliveriesToPdf({
  manifest,
  deliveries,
  filters,
  primaryUnit,
  secondaryUnit,
  useSecondary,
}) {
  const logo = await loadLogoAssets();
  const pageWidth = 842; // A4 landscape pt
  const pageHeight = 595;
  const marginX = 28;
  const rowHeight = 17;
  const rowsPerPage = 25;
  const tableHeaderY = pageHeight - 108;

  const vesselName = manifest?.voyage?.vessel?.vessel_name || '-';
  const voyageNumber = manifest?.voyage?.voyage_number || '-';
  const blNumber = manifest?.bl_number || '-';
  const commodity = manifest?.commodity_name || '-';
  const consignee = manifest?.consignee?.name || '-';
  const totalPrimary = deliveries.reduce((acc, d) => acc + Number(d.qty_delivered || 0), 0);
  const totalSecondary = deliveries.reduce((acc, d) => acc + Number(d.secondary_qty || 0), 0);
  const totalNetKg = deliveries.reduce((acc, d) => acc + Number(d.net_weight_kg || 0), 0);
  const vendorRecap = buildVendorRecap(deliveries);
  const plateRecap = buildPlateRecap(deliveries);
  const balanceRecap = buildManifestBalanceRecap(deliveries, manifest?.manifest_qty);
  const filterSummary = [
    filters.date ? `Tanggal: ${filters.date}` : 'Tanggal: Semua',
    filters.shift ? `Shift: ${filters.shift}` : 'Shift: Semua',
    filters.search ? `Cari: ${filters.search}` : null,
  ]
    .filter(Boolean)
    .join(' | ');

  const cols = [
    { label: 'No', x: marginX, w: 28 },
    { label: 'No. SJ', x: marginX + 28, w: 42 },
    { label: 'Kode SJ', x: marginX + 70, w: 96 },
    { label: 'Tanggal', x: marginX + 166, w: 68 },
    { label: 'Shift', x: marginX + 234, w: 50 },
    { label: 'Nopol Truk', x: marginX + 284, w: 90 },
    { label: 'Vendor Truk', x: marginX + 374, w: 126 },
    { label: `Qty (${primaryUnit})`, x: marginX + 500, w: 78 },
    { label: 'Spesifikasi', x: marginX + 578, w: 140 },
    { label: 'Status', x: marginX + 718, w: 68 },
  ];
  const tableWidth = 786;

  // Logo display dimensions (max height 42pt)
  const logoDrawH = 42;
  const logoDrawW = logo ? Math.round((logo.width / logo.height) * logoDrawH) : 0;
  const headerTextX = logo ? marginX + logoDrawW + 12 : marginX;

  const drawPageHeader = (cmds, titleText, subLine2) => {
    if (logo) {
      const logoY = pageHeight - 66;
      cmds.push(`q ${logoDrawW} 0 0 ${logoDrawH} ${marginX} ${logoY} cm /Im1 Do Q`);
    }
    cmds.push('0.05 0.25 0.55 rg');
    cmds.push(`BT /F2 13 Tf ${headerTextX} ${pageHeight - 36} Td (${pdfText(titleText, 85)}) Tj ET`);
    cmds.push('0.1 0.1 0.1 rg');
    cmds.push(
      `BT /F1 8.5 Tf ${headerTextX} ${pageHeight - 50} Td (${pdfText(`Kapal: ${vesselName}  |  Voyage: ${voyageNumber}  |  B/L: ${blNumber}`, 115)}) Tj ET`,
    );
    cmds.push(
      `BT /F1 8.5 Tf ${headerTextX} ${pageHeight - 62} Td (${pdfText(subLine2, 125)}) Tj ET`,
    );
  };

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

  const drawTableHeader = (cmds, columns, yPos) => {
    const headerH = 20;
    cmds.push('0.12 0.16 0.23 rg');
    cmds.push(`${marginX} ${yPos} ${tableWidth} ${headerH} re f`);
    cmds.push('1 1 1 rg');
    columns.forEach((c) => {
      drawCenteredCellText(cmds, '/F2', 8, c.label, c.x, c.w, yPos, headerH);
    });
  };

  const rawPageCmds = [];
  const totalPages = Math.max(1, Math.ceil(deliveries.length / rowsPerPage));

  for (let p = 0; p < totalPages; p += 1) {
    const slice = deliveries.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
    const cmds = [];
    drawPageHeader(
      cmds,
      `${buildDeliveryExportFileName(manifest, '').replace(/\.$/, '').toUpperCase()} - PBM LSM`,
      `Komoditas: ${commodity}  |  Consignee: ${consignee}  |  ${filterSummary}`,
    );

    let y = tableHeaderY;
    drawTableHeader(cmds, cols, y);

    // Rows
    y -= rowHeight;
    slice.forEach((d, idx) => {
      const globalIdx = p * rowsPerPage + idx + 1;
      if (idx % 2 === 1) {
        cmds.push('0.96 0.97 0.99 rg');
        cmds.push(`${marginX} ${y} ${tableWidth} ${rowHeight} re f`);
      }
      cmds.push('0.82 0.85 0.9 RG 0.5 w');
      cmds.push(`${marginX} ${y} ${tableWidth} ${rowHeight} re S`);
      cmds.push('0.1 0.1 0.1 rg');

      const values = [
        String(globalIdx),
        `#${d.trip_sequence}`,
        d.sj_number || '-',
        d.work_date_formatted || d.work_date || '-',
        `Shift ${d.shift_number}`,
        d.truck_plate || '-',
        d.transporter_name || '-',
        `${formatQty(d.qty_delivered, 3)}`,
        (d.specifications ?? []).join(', ') || '-',
        String(d.status || '').toUpperCase(),
      ];

      cols.forEach((c, ci) => {
        drawCenteredCellText(cmds, '/F1', 7.5, values[ci], c.x, c.w, y, rowHeight);
      });

      y -= rowHeight;
    });

    // Total Row on Last Page
    if (p === totalPages - 1) {
      const totalH = 20;
      const totalY = y + rowHeight - totalH;
      cmds.push('0.91 0.94 0.97 rg');
      cmds.push(`${marginX} ${totalY} ${tableWidth} ${totalH} re f`);
      cmds.push('0.65 0.7 0.78 RG 0.7 w');
      cmds.push(`${marginX} ${totalY} ${tableWidth} ${totalH} re S`);
      cmds.push('0.05 0.1 0.2 rg');
      drawCenteredCellText(cmds, '/F2', 8, `TOTAL (${deliveries.length} RITASE)`, marginX, cols[7].x - marginX, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, `${formatQty(totalPrimary, 3)} ${primaryUnit}`, cols[7].x, cols[7].w, totalY, totalH);
    }

    rawPageCmds.push(cmds);
  }

  // SECTION 2 (NEW PAGE): Rekap Total Ritase per Vendor Truk
  const vendorCols = [
    { label: 'No', x: marginX, w: 38 },
    { label: 'Vendor Truk', x: marginX + 38, w: 268 },
    { label: 'Jumlah Armada', x: marginX + 306, w: 120 },
    { label: 'Jumlah Ritase', x: marginX + 426, w: 120 },
    { label: `Total Qty (${primaryUnit})`, x: marginX + 546, w: 140 },
    { label: 'Porsi (%)', x: marginX + 686, w: 100 },
  ];

  const vendorPages = Math.max(1, Math.ceil(vendorRecap.length / rowsPerPage));
  for (let p = 0; p < vendorPages; p += 1) {
    const slice = vendorRecap.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
    const cmds = [];
    drawPageHeader(
      cmds,
      'REKAP TOTAL RITASE PER VENDOR TRUK - PBM LSM',
      `Komoditas: ${commodity}  |  Consignee: ${consignee}  |  Total Vendor: ${vendorRecap.length}  |  Total Ritase: ${deliveries.length}`,
    );

    let y = tableHeaderY;
    drawTableHeader(cmds, vendorCols, y);

    y -= rowHeight;
    slice.forEach((row, idx) => {
      const globalIdx = p * rowsPerPage + idx + 1;
      if (idx % 2 === 1) {
        cmds.push('0.96 0.97 0.99 rg');
        cmds.push(`${marginX} ${y} ${tableWidth} ${rowHeight} re f`);
      }
      cmds.push('0.82 0.85 0.9 RG 0.5 w');
      cmds.push(`${marginX} ${y} ${tableWidth} ${rowHeight} re S`);
      cmds.push('0.1 0.1 0.1 rg');

      const values = [
        String(globalIdx),
        row.vendorName,
        `${formatNumber(row.plateCount)} Nopol`,
        `${formatNumber(row.tripCount)} Ritase`,
        `${formatQty(row.totalPrimary, 3)} ${primaryUnit}`,
        `${formatQty(row.sharePct, 2)}%`,
      ];

      vendorCols.forEach((c, ci) => {
        drawCenteredCellText(cmds, ci === 1 ? '/F2' : '/F1', 8, values[ci], c.x, c.w, y, rowHeight);
      });

      y -= rowHeight;
    });

    if (p === vendorPages - 1) {
      const totalH = 20;
      const totalY = y + rowHeight - totalH;
      cmds.push('0.91 0.94 0.97 rg');
      cmds.push(`${marginX} ${totalY} ${tableWidth} ${totalH} re f`);
      cmds.push('0.65 0.7 0.78 RG 0.7 w');
      cmds.push(`${marginX} ${totalY} ${tableWidth} ${totalH} re S`);
      cmds.push('0.05 0.1 0.2 rg');
      drawCenteredCellText(cmds, '/F2', 8, `TOTAL (${vendorRecap.length} VENDOR)`, marginX, vendorCols[2].x - marginX, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, `${formatNumber(plateRecap.length)} Nopol`, vendorCols[2].x, vendorCols[2].w, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, `${formatNumber(deliveries.length)} Ritase`, vendorCols[3].x, vendorCols[3].w, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, `${formatQty(totalPrimary, 3)} ${primaryUnit}`, vendorCols[4].x, vendorCols[4].w, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, '100%', vendorCols[5].x, vendorCols[5].w, totalY, totalH);
    }

    rawPageCmds.push(cmds);
  }

  // SECTION 3 (NEW PAGE): Rekap Total Ritase per Nomor Plat
  const plateCols = [
    { label: 'No', x: marginX, w: 40 },
    { label: 'Nopol Truk', x: marginX + 40, w: 146 },
    { label: 'Vendor Truk', x: marginX + 186, w: 290 },
    { label: 'Jumlah Ritase', x: marginX + 476, w: 140 },
    { label: `Total Qty (${primaryUnit})`, x: marginX + 616, w: 170 },
  ];

  const platePages = Math.max(1, Math.ceil(plateRecap.length / rowsPerPage));
  for (let p = 0; p < platePages; p += 1) {
    const slice = plateRecap.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
    const cmds = [];
    drawPageHeader(
      cmds,
      'REKAP TOTAL RITASE PER NOMOR PLAT - PBM LSM',
      `Komoditas: ${commodity}  |  Consignee: ${consignee}  |  Total Nopol: ${plateRecap.length}  |  Total Ritase: ${deliveries.length}`,
    );

    let y = tableHeaderY;
    drawTableHeader(cmds, plateCols, y);

    y -= rowHeight;
    slice.forEach((row, idx) => {
      const globalIdx = p * rowsPerPage + idx + 1;
      if (idx % 2 === 1) {
        cmds.push('0.96 0.97 0.99 rg');
        cmds.push(`${marginX} ${y} ${tableWidth} ${rowHeight} re f`);
      }
      cmds.push('0.82 0.85 0.9 RG 0.5 w');
      cmds.push(`${marginX} ${y} ${tableWidth} ${rowHeight} re S`);
      cmds.push('0.1 0.1 0.1 rg');

      const values = [
        String(globalIdx),
        row.plate,
        row.vendorText,
        `${formatNumber(row.tripCount)} Ritase`,
        `${formatQty(row.totalPrimary, 3)} ${primaryUnit}`,
      ];

      plateCols.forEach((c, ci) => {
        drawCenteredCellText(cmds, '/F1', 8, values[ci], c.x, c.w, y, rowHeight);
      });

      y -= rowHeight;
    });

    if (p === platePages - 1) {
      const totalH = 20;
      const totalY = y + rowHeight - totalH;
      cmds.push('0.91 0.94 0.97 rg');
      cmds.push(`${marginX} ${totalY} ${tableWidth} ${totalH} re f`);
      cmds.push('0.65 0.7 0.78 RG 0.7 w');
      cmds.push(`${marginX} ${totalY} ${tableWidth} ${totalH} re S`);
      cmds.push('0.05 0.1 0.2 rg');
      drawCenteredCellText(cmds, '/F2', 8, `TOTAL (${plateRecap.length} NOPOL)`, marginX, plateCols[3].x - marginX, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, `${formatNumber(deliveries.length)} Ritase`, plateCols[3].x, plateCols[3].w, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, `${formatQty(totalPrimary, 3)} ${primaryUnit}`, plateCols[4].x, plateCols[4].w, totalY, totalH);
    }

    rawPageCmds.push(cmds);
  }

  // SECTION 3 (NEW PAGE): Rekap Pengurangan Target Manifest (Running Balance)
  const balanceCols = [
    { label: 'No', x: marginX, w: 36 },
    { label: 'Tanggal', x: marginX + 36, w: 110 },
    { label: 'Shift', x: marginX + 146, w: 84 },
    { label: 'Jumlah Ritase', x: marginX + 230, w: 116 },
    { label: `Stok Awal (${primaryUnit})`, x: marginX + 346, w: 146 },
    { label: `Terkirim (${primaryUnit})`, x: marginX + 492, w: 146 },
    { label: `Sisa Balance (${primaryUnit})`, x: marginX + 638, w: 148 },
  ];

  const balancePages = Math.max(1, Math.ceil(balanceRecap.rows.length / rowsPerPage));
  for (let p = 0; p < balancePages; p += 1) {
    const slice = balanceRecap.rows.slice(p * rowsPerPage, (p + 1) * rowsPerPage);
    const cmds = [];
    drawPageHeader(
      cmds,
      'REKAP PENGURANGAN TARGET MANIFEST (BALANCE) - PBM LSM',
      `Target Manifest: ${formatQty(balanceRecap.targetQty, 3)} ${primaryUnit}  |  Total Terkirim: ${formatQty(balanceRecap.totalDelivered, 3)} ${primaryUnit}  |  Sisa Balance: ${formatQty(balanceRecap.finalBalance, 3)} ${primaryUnit}`,
    );

    let y = tableHeaderY;
    drawTableHeader(cmds, balanceCols, y);

    y -= rowHeight;
    slice.forEach((row, idx) => {
      const globalIdx = p * rowsPerPage + idx + 1;
      if (idx % 2 === 1) {
        cmds.push('0.96 0.97 0.99 rg');
        cmds.push(`${marginX} ${y} ${tableWidth} ${rowHeight} re f`);
      }
      cmds.push('0.82 0.85 0.9 RG 0.5 w');
      cmds.push(`${marginX} ${y} ${tableWidth} ${rowHeight} re S`);
      cmds.push('0.1 0.1 0.1 rg');

      const values = [
        String(globalIdx),
        row.workDateFormatted,
        `Shift ${row.shiftNumber}`,
        `${formatNumber(row.tripCount)} Ritase`,
        `${formatQty(row.openingBalance, 3)} ${primaryUnit}`,
        `-${formatQty(row.deliveredPrimary, 3)} ${primaryUnit}`,
        `${formatQty(row.closingBalance, 3)} ${primaryUnit}`,
      ];

      balanceCols.forEach((c, ci) => {
        const isLast = ci === balanceCols.length - 1;
        drawCenteredCellText(cmds, isLast ? '/F2' : '/F1', 8, values[ci], c.x, c.w, y, rowHeight);
      });

      y -= rowHeight;
    });

    if (p === balancePages - 1) {
      const totalH = 20;
      const totalY = y + rowHeight - totalH;
      cmds.push('0.91 0.94 0.97 rg');
      cmds.push(`${marginX} ${totalY} ${tableWidth} ${totalH} re f`);
      cmds.push('0.65 0.7 0.78 RG 0.7 w');
      cmds.push(`${marginX} ${totalY} ${tableWidth} ${totalH} re S`);
      cmds.push('0.05 0.1 0.2 rg');
      drawCenteredCellText(cmds, '/F2', 8, 'TOTAL / SISA AKHIR', marginX, balanceCols[3].x - marginX, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, `${formatNumber(deliveries.length)} Ritase`, balanceCols[3].x, balanceCols[3].w, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, `${formatQty(balanceRecap.targetQty, 3)} ${primaryUnit}`, balanceCols[4].x, balanceCols[4].w, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, `-${formatQty(balanceRecap.totalDelivered, 3)} ${primaryUnit}`, balanceCols[5].x, balanceCols[5].w, totalY, totalH);
      drawCenteredCellText(cmds, '/F2', 8, `${formatQty(balanceRecap.finalBalance, 3)} ${primaryUnit}`, balanceCols[6].x, balanceCols[6].w, totalY, totalH);
    }

    rawPageCmds.push(cmds);
  }

  const totalAllPages = rawPageCmds.length;
  const printedAtText = `Dicetak: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`;
  const pageStreams = rawPageCmds.map((cmds, idx) => {
    cmds.push('0.45 0.5 0.55 rg');
    cmds.push(`BT /F1 7.5 Tf ${marginX} 18 Td (${pdfText(printedAtText, 60)}) Tj ET`);
    cmds.push(`BT /F1 7.5 Tf ${pageWidth - 95} 18 Td (${pdfText(`Halaman ${idx + 1} / ${totalAllPages}`, 25)}) Tj ET`);
    return cmds.join('\n');
  });

  // Assemble PDF 1.4 binary chunks (supports binary JPEG XObject)
  const objects = [];
  const addTextObj = (str) => {
    objects.push([encodeAscii(str)]);
    return objects.length;
  };
  const addBinaryObj = (headerStr, binBytes, footerStr) => {
    objects.push([encodeAscii(headerStr), binBytes, encodeAscii(footerStr)]);
    return objects.length;
  };

  const catalogId = addTextObj(''); // 1
  const pagesId = addTextObj(''); // 2
  const fontRegularId = addTextObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'); // 3
  const fontBoldId = addTextObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'); // 4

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
    parts.forEach((p) => pushBytes(p));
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
  triggerDownload(blob, buildDeliveryExportFileName(manifest, 'pdf'));
  return true;
}
