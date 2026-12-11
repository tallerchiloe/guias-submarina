/* Generador del PDF de la Guía de Despacho · Submarina Chiloé
 * Usa jsPDF + jspdf-autotable. Funciona en el navegador (window.GuiaPDF). */
(function (global) {
  'use strict';

  const AZUL = [11, 60, 93];
  const CELESTE = [232, 242, 248];
  const GRIS = [110, 110, 110];
  const BORDE = [190, 205, 215];

  function formatoNumero(n, digitos) {
    return String(n).padStart(digitos || 2, '0');
  }

  function formatoFecha(iso) {
    if (!iso) return '';
    const p = String(iso).slice(0, 10).split('-');
    return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0] : String(iso);
  }

  /**
   * @param lib   { jsPDF, autoTable(doc, opciones) }
   * @param datos { numero, fecha, centro, piloto, items:[{cantidad,unidad,descripcion}], observaciones }
   * @param logo  { dataUrl } o null
   */
  function generarGuiaPDF(lib, datos, logo) {
    const doc = new lib.jsPDF({ unit: 'mm', format: 'letter' });
    const tabla = opts => lib.autoTable(doc, opts);
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const M = 15;
    const numero = typeof datos.numero === 'number' ? formatoNumero(datos.numero) : String(datos.numero);

    // ---------- Encabezado ----------
    const altoEnc = 28;
    if (logo && logo.dataUrl) {
      const p = doc.getImageProperties(logo.dataUrl);
      const esc = Math.min((datos.qr ? 86 : 112) / p.width, altoEnc / p.height);
      const w = p.width * esc, h = p.height * esc;
      doc.addImage(logo.dataUrl, p.fileType || 'PNG', M, M + (altoEnc - h) / 2, w, h);
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.setTextColor(...AZUL);
      doc.text('SUBMARINA CHILOÉ', M, M + 15);
    }

    const bw = 64, bx = W - M - bw, by = M;
    doc.setDrawColor(...AZUL);
    doc.setLineWidth(0.6);
    doc.rect(bx, by, bw, altoEnc);
    doc.setFillColor(...AZUL);
    doc.rect(bx, by, bw, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(datos.tipo === 'ENTRADA' ? 'GUÍA DE ENTRADA' : 'GUÍA DE DESPACHO', bx + bw / 2, by + 5.6, { align: 'center' });
    doc.setTextColor(...AZUL);
    doc.setFontSize(21);
    doc.text('N° ' + numero, bx + bw / 2, by + 18.5, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...GRIS);
    if (datos.taller) { doc.setFont('helvetica', 'bold'); doc.setTextColor(...AZUL); }
    doc.text(datos.taller ? String(datos.taller).toUpperCase() : 'Documento de uso interno', bx + bw / 2, by + 24.8, { align: 'center' });

    // ---------- Código QR de recepción ----------
    if (datos.qr && global.qrcode) {
      const q = global.qrcode(0, 'M');
      q.addData(String(datos.qr));
      q.make();
      const nm = q.getModuleCount(), lado = 27, cel = lado / nm, qx = bx - 5 - lado, qy = M;
      doc.setFillColor(0, 0, 0);
      for (let r = 0; r < nm; r++) for (let c = 0; c < nm; c++) {
        if (q.isDark(r, c)) doc.rect(qx + c * cel, qy + r * cel, cel + 0.03, cel + 0.03, 'F');
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(...AZUL);
      doc.text('ESCANEAR AL RECIBIR', qx + lado / 2, qy + lado + 2.6, { align: 'center' });
    }

    let y = M + altoEnc + 5;
    doc.setDrawColor(...AZUL);
    doc.setLineWidth(0.8);
    doc.line(M, y, W - M, y);
    y += 5;

    // ---------- Datos ----------
    tabla({
      startY: y,
      theme: 'grid',
      margin: { left: M, right: M },
      styles: { font: 'helvetica', fontSize: 10.5, cellPadding: 2.8, lineColor: BORDE, lineWidth: 0.2, textColor: [30, 30, 30] },
      columnStyles: { 0: { cellWidth: 48, fontStyle: 'bold', fillColor: CELESTE, textColor: AZUL } },
      body: datos.tipo === 'ENTRADA' ? [
        ['Fecha', formatoFecha(datos.fecha)],
        ['Centro de origen', datos.centro || ''],
        ['Destino', datos.destino || ''],
        ['Piloto', datos.piloto || '']
      ] : [
        ['Fecha', formatoFecha(datos.fecha)],
        ['Centro de cultivo', datos.centro || ''],
        ['Piloto', datos.piloto || '']
      ]
    });
    y = doc.lastAutoTable.finalY + 9;

    // ---------- Detalle ----------
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...AZUL);
    doc.text(datos.tipo === 'ENTRADA' ? 'DETALLE DE LA ENTRADA' : 'DETALLE DEL DESPACHO', M, y);
    y += 2.5;

    const filas = (datos.items || [])
      .filter(i => i && (i.cantidad || i.descripcion))
      .map(i => [String(i.cantidad || ''), String(i.descripcion || '')]);
    while (filas.length < 6) filas.push(['', '']);

    tabla({
      startY: y,
      theme: 'grid',
      margin: { left: M, right: M },
      head: [['Cant.', 'Detalle']],
      body: filas,
      styles: { font: 'helvetica', fontSize: 10, cellPadding: 2.5, minCellHeight: 8, lineColor: BORDE, lineWidth: 0.2, textColor: [30, 30, 30] },
      headStyles: { fillColor: AZUL, textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
      columnStyles: { 0: { cellWidth: 24, halign: 'center' } },
      alternateRowStyles: { fillColor: [248, 251, 253] }
    });
    y = doc.lastAutoTable.finalY + 9;

    // ---------- Observaciones ----------
    if (datos.observaciones && String(datos.observaciones).trim()) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(...AZUL);
      doc.text('OBSERVACIONES', M, y);
      y += 2.5;
      tabla({
        startY: y,
        theme: 'grid',
        margin: { left: M, right: M },
        body: [[String(datos.observaciones)]],
        styles: { font: 'helvetica', fontSize: 10, cellPadding: 3, lineColor: BORDE, lineWidth: 0.2, textColor: [30, 30, 30] }
      });
      y = doc.lastAutoTable.finalY + 9;
    }

    // ---------- Firmas ----------
    const altoF = 56;
    if (y + altoF > H - 18) { doc.addPage(); y = M; }
    const yF = Math.max(y, H - 18 - altoF);
    const anchoF = (W - 2 * M - 10) / 2;

    function cajaFirma(x, titulo, lineas) {
      doc.setDrawColor(...AZUL);
      doc.setLineWidth(0.4);
      doc.rect(x, yF, anchoF, altoF);
      doc.setFillColor(...CELESTE);
      doc.rect(x, yF, anchoF, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...AZUL);
      doc.text(titulo, x + anchoF / 2, yF + 4.8, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(40, 40, 40);
      doc.setDrawColor(150, 150, 150);
      doc.setLineWidth(0.2);
      lineas.forEach((l, i) => {
        const ly = yF + 16 + i * 9.5;
        doc.text(l.etiqueta, x + 4, ly);
        const ex = x + 4 + doc.getTextWidth(l.etiqueta) + 2;
        if (l.valor) doc.text(l.valor, ex, ly);
        else doc.line(ex, ly + 0.8, x + anchoF - 4, ly + 0.8);
      });
      // Espacio amplio para la firma
      const lf = yF + altoF - 9;
      doc.setDrawColor(60, 60, 60);
      doc.setLineWidth(0.3);
      doc.line(x + 10, lf, x + anchoF - 10, lf);
      doc.setFontSize(8.5);
      doc.setTextColor(...GRIS);
      doc.text('Firma', x + anchoF / 2, lf + 4.5, { align: 'center' });
    }

    if (datos.tipo === 'ENTRADA') {
      cajaFirma(M, 'ENTREGA (DESDE CENTRO)', [
        { etiqueta: 'Nombre:', valor: datos.retira || '' },
        { etiqueta: 'RUT:' }
      ]);
      cajaFirma(M + anchoF + 10, 'RECIBE (TALLER)', [
        { etiqueta: 'Nombre:' },
        { etiqueta: 'RUT:' }
      ]);
    } else {
      cajaFirma(M, 'ENTREGA', [
        { etiqueta: 'Nombre:' },
        { etiqueta: 'RUT:' }
      ]);
      cajaFirma(M + anchoF + 10, 'RETIRA (INSUMOS / ROV)', [
        { etiqueta: 'Nombre:', valor: datos.retira || '' },
        { etiqueta: 'RUT:' }
      ]);
    }

    // ---------- Registro fotográfico (opcional) ----------
    const fotos = (datos.fotos || []).filter(f => f && f.dataUrl);
    if (fotos.length) {
      const celdaW = (W - 2 * M - 8) / 2;
      const celdaH = (H - 2 * M - 30 - 8) / 2;
      fotos.forEach((f, i) => {
        if (i % 4 === 0) {
          doc.addPage();
          doc.setFillColor(...AZUL);
          doc.rect(M, M, W - 2 * M, 9, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10.5);
          doc.setTextColor(255, 255, 255);
          doc.text('REGISTRO FOTOGRÁFICO · GUÍA N° ' + numero, M + 4, M + 6.2);
        }
        const k = i % 4;
        const x = M + (k % 2) * (celdaW + 8);
        const y0 = M + 16 + Math.floor(k / 2) * (celdaH + 8);
        doc.setDrawColor(...BORDE);
        doc.setLineWidth(0.3);
        doc.rect(x, y0, celdaW, celdaH);
        const w0 = f.ancho || 4, h0 = f.alto || 3;
        const esc = Math.min((celdaW - 4) / w0, (celdaH - 10) / h0);
        const w = w0 * esc, h = h0 * esc;
        doc.addImage(f.dataUrl, 'JPEG', x + (celdaW - w) / 2, y0 + 2 + (celdaH - 10 - h) / 2, w, h, undefined, 'FAST');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...GRIS);
        doc.text('Foto ' + (i + 1) + ' de ' + fotos.length, x + celdaW / 2, y0 + celdaH - 3, { align: 'center' });
      });
    }

    // ---------- Pie de página ----------
    const paginas = doc.getNumberOfPages();
    for (let i = 1; i <= paginas; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...GRIS);
      doc.text('Submarina Chiloé · ' + (datos.taller ? datos.taller + ' · ' : '') + (datos.tipo === 'ENTRADA' ? 'Guía de Entrada N° ' : 'Guía de Despacho N° ') + numero +
               ' · Documento de control interno, sin validez tributaria', W / 2, H - 8, { align: 'center' });
    }
    return doc;
  }

  const api = { generarGuiaPDF, formatoNumero, formatoFecha };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.GuiaPDF = api;
})(typeof window !== 'undefined' ? window : globalThis);
