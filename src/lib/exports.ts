import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import type { LibraryItem } from '../types';

export interface ExportTableOptions {
  title: string;
  subtitle: string;
  filename: string;
  columns: string[];
  rows: Array<Array<string | number>>;
}

export function downloadTableExcel({ title, filename, columns, rows }: ExportTableOptions): void {
  const sheetData = rows.map((row) => {
    const obj: Record<string, string | number> = {};
    columns.forEach((col, i) => {
      obj[col] = row[i] ?? '';
    });
    return obj;
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sheetData);
  // Set clean column widths so the .xlsx file opens neatly in Excel
  ws['!cols'] = columns.map((col, idx) => {
    const maxCell = rows.reduce((max, r) => Math.max(max, String(r[idx] ?? '').length), col.length);
    return { wch: Math.min(Math.max(maxCell + 4, 12), 48) };
  });
  const safeSheetName = title.replace(/[^a-zA-Z0-9 ]/g, '').slice(0, 30) || 'Report';
  XLSX.utils.book_append_sheet(wb, ws, safeSheetName);
  XLSX.writeFile(wb, `${filename}.xlsx`, { bookType: 'xlsx' });
}

export function downloadTablePdf({ title, subtitle, filename, columns, rows }: ExportTableOptions): void {
  const doc = new jsPDF({ orientation: columns.length > 5 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 81, 50);
  doc.text('AL-MISBAH FRIENDS', 40, 44);

  doc.setFontSize(13);
  doc.setTextColor(20, 26, 24);
  doc.text(title, 40, 66);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(93, 105, 100);
  doc.text(`${subtitle} · Generated ${new Date().toISOString().slice(0, 10)}`, 40, 82);

  autoTable(doc, {
    startY: 98,
    head: [columns],
    body: rows.map((r) => r.map((v) => String(v ?? ''))),
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [25, 32, 30],
    },
    headStyles: {
      fillColor: [15, 81, 50],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [246, 244, 239],
    },
    margin: { left: 40, right: 40, bottom: 40 },
  });

  doc.save(`${filename}.pdf`);
}

export function downloadLibraryPdf(item: LibraryItem): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;

  // Header brand bar
  doc.setFillColor(15, 81, 50);
  doc.rect(0, 0, pageWidth, 68, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(243, 213, 141);
  doc.text('AL-MISBAH FRIENDS · CLASS LIBRARY', margin, 40);

  let y = 104;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(180, 123, 29);
  doc.text(`${item.category.toUpperCase()}  ·  ${item.year}`, margin, y);
  y += 26;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(18, 27, 23);
  const titleLines = doc.splitTextToSize(item.title, maxWidth) as string[];
  doc.text(titleLines, margin, y);
  y += titleLines.length * 26 + 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(86, 102, 95);
  doc.text(`Author: ${item.author}`, margin, y);
  y += 18;

  doc.setDrawColor(216, 225, 220);
  doc.line(margin, y, pageWidth - margin, y);
  y += 24;

  if (item.summary) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 81, 50);
    doc.text('OVERVIEW', margin, y);
    y += 16;

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(55, 65, 61);
    const summaryLines = doc.splitTextToSize(item.summary, maxWidth) as string[];
    doc.text(summaryLines, margin, y);
    y += summaryLines.length * 16 + 20;
  }

  const bodyText = (item.content && item.content.trim())
    ? item.content.trim()
    : (item.contentPreview && item.contentPreview.trim())
    ? item.contentPreview.trim()
    : item.summary;

  if (bodyText) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11.5);
    doc.setTextColor(25, 32, 30);

    const paragraphs = bodyText.split(/\n+/);
    for (const para of paragraphs) {
      const lines = doc.splitTextToSize(para, maxWidth) as string[];
      for (const line of lines) {
        if (y > pageHeight - 56) {
          doc.addPage();
          y = 56;
        }
        doc.text(line, margin, y);
        y += 18;
      }
      y += 10;
    }
  }

  const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'library-document';
  doc.save(`${slug}.pdf`);
}
