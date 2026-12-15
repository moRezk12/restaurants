import { Injectable } from '@angular/core';
import { Branch } from '../../features/branches/models/branch.model';
import { OrderRecord, OrderStatus, OrderType } from '../../features/cart/models/order.model';
import { Category } from '../../features/menu/models/category.model';
import { MenuItem } from '../../features/menu/models/menu-item.model';

export type ExcelCellValue = string | number | boolean | null | undefined;

export interface ExcelSheetDefinition {
  name: string;
  headers: string[];
  rows: ExcelCellValue[][];
}

const ORDER_STATUS_AR: Record<OrderStatus, string> = {
  new: 'جديد',
  preparing: 'قيد التحضير',
  completed: 'مؤكد (تم)',
  cancelled: 'ملغي',
};

const ORDER_TYPE_AR: Record<OrderType, string> = {
  delivery: 'توصيل للمنزل',
  pickup: 'استلام من الفرع',
  'dine-in': 'داخل المطعم (طاولة)',
};

@Injectable({
  providedIn: 'root',
})
export class ExcelExportService {
  private readonly encoder = new TextEncoder();

  exportOrders(orders: OrderRecord[], currency: string, filenamePrefix = 'orders'): void {
    const sheets = this.buildOrderSheets(orders, currency);
    const bytes = this.buildWorkbookBytes(sheets);
    const dateStamp = new Date().toISOString().slice(0, 10);
    this.triggerDownload(bytes, `${filenamePrefix}-${dateStamp}.xlsx`);
  }

  exportMenu(items: MenuItem[], categories: Category[], currency: string): void {
    const catMap = new Map(categories.map((c) => [c.id, c.name]));
    const menuSheet: ExcelSheetDefinition = {
      name: 'المنيو والأصناف',
      headers: [
        'اسم الصنف',
        'القسم',
        `السعر (${currency})`,
        'السعر قبل الخصم',
        'متاح',
        'الأكثر طلباً',
        'وقت التحضير (د)',
        'الوصف',
      ],
      rows: items.map((item) => [
        item.name,
        catMap.get(item.categoryId) ?? 'غير مصنف',
        item.price,
        item.originalPrice ?? '',
        item.available ? 'نعم' : 'لا',
        item.featured ? 'نعم' : 'لا',
        item.prepTimeMinutes ?? '',
        item.description,
      ]),
    };

    const categoriesSheet: ExcelSheetDefinition = {
      name: 'الأقسام',
      headers: ['اسم القسم', 'الترتيب', 'الحالة', 'عدد الأصناف', 'الوصف'],
      rows: categories.map((cat) => [
        cat.name,
        cat.sortOrder,
        cat.active ? 'نشط' : 'مخفي',
        items.filter((i) => i.categoryId === cat.id).length,
        cat.description,
      ]),
    };

    const bytes = this.buildWorkbookBytes([menuSheet, categoriesSheet]);
    const dateStamp = new Date().toISOString().slice(0, 10);
    this.triggerDownload(bytes, `restaurant-menu-${dateStamp}.xlsx`);
  }

  exportFullReport(params: {
    orders: OrderRecord[];
    menuItems: MenuItem[];
    categories: Category[];
    branches: Branch[];
    currency: string;
  }): void {
    const catMap = new Map(params.categories.map((c) => [c.id, c.name]));
    const orderSheets = this.buildOrderSheets(params.orders, params.currency);

    const menuSheet: ExcelSheetDefinition = {
      name: 'المنيو والأصناف',
      headers: ['اسم الصنف', 'القسم', `السعر (${params.currency})`, 'الحالة', 'الوصف'],
      rows: params.menuItems.map((item) => [
        item.name,
        catMap.get(item.categoryId) ?? 'غير مصنف',
        item.price,
        item.available ? 'متاح' : 'غير متاح',
        item.description,
      ]),
    };

    const branchesSheet: ExcelSheetDefinition = {
      name: 'الفروع',
      headers: [
        'اسم الفرع',
        'المدينة',
        'العنوان',
        'واتساب الفرع',
        'أرقام الموبايل',
        `رسوم التوصيل (${params.currency})`,
        'مواعيد العمل',
        'الحالة',
      ],
      rows: params.branches.map((b) => [
        b.name,
        b.city,
        b.address,
        b.whatsappNumber,
        b.phones.join(' / '),
        b.deliveryFee,
        b.workingHours,
        b.isOpen ? 'مفتوح' : 'مغلق',
      ]),
    };

    const bytes = this.buildWorkbookBytes([...orderSheets, menuSheet, branchesSheet]);
    const dateStamp = new Date().toISOString().slice(0, 10);
    this.triggerDownload(bytes, `restaurant-full-report-${dateStamp}.xlsx`);
  }

  /**
   * Builds a valid native Office Open XML (.xlsx) workbook in memory with RTL Arabic support.
   */
  buildWorkbookBytes(sheets: ExcelSheetDefinition[]): Uint8Array {
    const safeSheets = sheets.map((sheet, idx) => ({
      ...sheet,
      name: this.sanitizeSheetName(sheet.name, idx + 1),
    }));

    const files: { path: string; data: Uint8Array }[] = [
      { path: '[Content_Types].xml', data: this.utf8(this.createContentTypesXml(safeSheets.length)) },
      { path: '_rels/.rels', data: this.utf8(this.createRootRelsXml()) },
      { path: 'xl/workbook.xml', data: this.utf8(this.createWorkbookXml(safeSheets)) },
      {
        path: 'xl/_rels/workbook.xml.rels',
        data: this.utf8(this.createWorkbookRelsXml(safeSheets.length)),
      },
      { path: 'xl/styles.xml', data: this.utf8(this.createStylesXml()) },
    ];

    safeSheets.forEach((sheet, idx) => {
      files.push({
        path: `xl/worksheets/sheet${idx + 1}.xml`,
        data: this.utf8(this.createWorksheetXml(sheet, idx === 0)),
      });
    });

    return this.packZip(files);
  }

  private buildOrderSheets(orders: OrderRecord[], currency: string): ExcelSheetDefinition[] {
    const summarySheet: ExcelSheetDefinition = {
      name: 'ملخص الطلبات',
      headers: [
        'رقم الطلب',
        'التاريخ والوقت',
        'الفرع',
        'واتساب الفرع',
        'نوع الطلب',
        'اسم العميل',
        'رقم الموبايل',
        'العنوان / الطاولة',
        'عدد الأصناف',
        `المجموع الفرعي (${currency})`,
        `التوصيل (${currency})`,
        `الإجمالي (${currency})`,
        'الحالة',
        'وقت التأكيد',
        'ملاحظات',
      ],
      rows: orders.map((order) => [
        order.orderNumber,
        this.formatDate(order.createdAt),
        order.branchName,
        order.branchWhatsapp,
        ORDER_TYPE_AR[order.orderType],
        order.customer.name,
        order.customer.phone,
        order.customer.address || (order.customer.tableNumber ? `طاولة ${order.customer.tableNumber}` : '-'),
        order.items.reduce((sum, i) => sum + i.quantity, 0),
        order.subtotal,
        order.deliveryFee,
        order.total,
        ORDER_STATUS_AR[order.status],
        order.confirmedAt ? this.formatDate(order.confirmedAt) : '-',
        order.customer.notes ?? '',
      ]),
    };

    const itemsRows: ExcelCellValue[][] = [];
    for (const order of orders) {
      for (const item of order.items) {
        itemsRows.push([
          order.orderNumber,
          order.branchName,
          order.customer.name,
          item.name,
          item.selectedVariant?.name ?? '-',
          item.selectedAddons.map((a) => a.name).join('، ') || '-',
          item.quantity,
          item.unitPrice,
          item.unitPrice * item.quantity,
          ORDER_STATUS_AR[order.status],
          item.notes ?? '',
        ]);
      }
    }

    const itemsSheet: ExcelSheetDefinition = {
      name: 'تفاصيل الأصناف',
      headers: [
        'رقم الطلب',
        'الفرع',
        'العميل',
        'الصنف',
        'الحجم / الخيار',
        'الإضافات',
        'الكمية',
        `سعر الوحدة (${currency})`,
        `إجمالي الصنف (${currency})`,
        'حالة الطلب',
        'ملاحظات الصنف',
      ],
      rows: itemsRows,
    };

    const confirmed = orders.filter((o) => o.status === 'completed');
    const cancelled = orders.filter((o) => o.status === 'cancelled');
    const pending = orders.filter((o) => o.status === 'new' || o.status === 'preparing');

    const statsSheet: ExcelSheetDefinition = {
      name: 'ملخص الإحصائيات',
      headers: ['البند', 'القيمة'],
      rows: [
        ['إجمالي عدد الطلبات', orders.length],
        ['الطلبات المؤكدة (تمت)', confirmed.length],
        ['الطلبات قيد الانتظار / التحضير', pending.length],
        ['الطلبات الملغاة', cancelled.length],
        [
          `إجمالي الإيراد المؤكد (${currency})`,
          confirmed.reduce((sum, o) => sum + o.total, 0),
        ],
        [
          `إجمالي الطلبات غير الملغاة (${currency})`,
          orders.filter((o) => o.status !== 'cancelled').reduce((sum, o) => sum + o.total, 0),
        ],
      ],
    };

    return [summarySheet, itemsSheet, statsSheet];
  }

  private triggerDownload(bytes: Uint8Array, filename: string): void {
    const blob = new Blob([bytes.buffer as ArrayBuffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  private createContentTypesXml(sheetCount: number): string {
    const overrides = Array.from(
      { length: sheetCount },
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    ).join('');

    return (
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
      overrides +
      `</Types>`
    );
  }

  private createRootRelsXml(): string {
    return (
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
      `</Relationships>`
    );
  }

  private createWorkbookXml(sheets: ExcelSheetDefinition[]): string {
    const sheetTags = sheets
      .map(
        (sheet, idx) =>
          `<sheet name="${this.escapeXml(sheet.name)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`,
      )
      .join('');

    return (
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
      `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<sheets>${sheetTags}</sheets>` +
      `</workbook>`
    );
  }

  private createWorkbookRelsXml(sheetCount: number): string {
    const sheetRels = Array.from(
      { length: sheetCount },
      (_, idx) =>
        `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`,
    ).join('');

    const styleRel = `<Relationship Id="rId${sheetCount + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;

    return (
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      sheetRels +
      styleRel +
      `</Relationships>`
    );
  }

  private createStylesXml(): string {
    return (
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<fonts count="2">` +
      `<font><sz val="11"/><color rgb="FF181411"/><name val="Cairo"/></font>` +
      `<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Cairo"/></font>` +
      `</fonts>` +
      `<fills count="4">` +
      `<fill><patternFill patternType="none"/></fill>` +
      `<fill><patternFill patternType="gray125"/></fill>` +
      `<fill><patternFill patternType="solid"><fgColor rgb="FF181411"/><bgColor indexed="64"/></patternFill></fill>` +
      `<fill><patternFill patternType="solid"><fgColor rgb="FFFAF7F2"/><bgColor indexed="64"/></patternFill></fill>` +
      `</fills>` +
      `<borders count="2">` +
      `<border><left/><right/><top/><bottom/><diagonal/></border>` +
      `<border>` +
      `<left style="thin"><color rgb="FFE5D8C8"/></left>` +
      `<right style="thin"><color rgb="FFE5D8C8"/></right>` +
      `<top style="thin"><color rgb="FFE5D8C8"/></top>` +
      `<bottom style="thin"><color rgb="FFE5D8C8"/></bottom>` +
      `<diagonal/>` +
      `</border>` +
      `</borders>` +
      `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
      `<cellXfs count="3">` +
      `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>` +
      `<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>` +
      `<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>` +
      `</cellXfs>` +
      `</styleSheet>`
    );
  }

  private createWorksheetXml(sheet: ExcelSheetDefinition, isSelected: boolean): string {
    const colWidths = sheet.headers.map((header, colIdx) => {
      let maxLen = header.length;
      for (const row of sheet.rows) {
        const val = row[colIdx];
        const len = val === null || val === undefined ? 0 : String(val).length;
        if (len > maxLen) {
          maxLen = len;
        }
      }
      return Math.min(45, Math.max(14, maxLen + 5));
    });

    const colsXml = colWidths
      .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
      .join('');

    const headerCells = sheet.headers
      .map(
        (h, colIdx) =>
          `<c r="${this.colLetter(colIdx)}1" t="inlineStr" s="1"><is><t>${this.escapeXml(h)}</t></is></c>`,
      )
      .join('');

    const dataRowsXml = sheet.rows
      .map((row, rowIdx) => {
        const excelRow = rowIdx + 2;
        const styleIdx = rowIdx % 2 === 1 ? 2 : 0;
        const cells = sheet.headers
          .map((_, colIdx) => {
            const ref = `${this.colLetter(colIdx)}${excelRow}`;
            const raw = row[colIdx];
            if (typeof raw === 'number' && Number.isFinite(raw)) {
              return `<c r="${ref}" s="${styleIdx}"><v>${raw}</v></c>`;
            }
            const text = raw === null || raw === undefined ? '' : String(raw);
            return `<c r="${ref}" t="inlineStr" s="${styleIdx}"><is><t>${this.escapeXml(text)}</t></is></c>`;
          })
          .join('');
        return `<row r="${excelRow}">${cells}</row>`;
      })
      .join('');

    return (
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<sheetViews><sheetView${isSelected ? ' tabSelected="1"' : ''} rightToLeft="1" workbookViewId="0"/></sheetViews>` +
      `<cols>${colsXml}</cols>` +
      `<sheetData>` +
      `<row r="1" ht="26" customHeight="1">${headerCells}</row>` +
      dataRowsXml +
      `</sheetData>` +
      `</worksheet>`
    );
  }

  private colLetter(index: number): string {
    let n = index + 1;
    let out = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      out = String.fromCharCode(65 + rem) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  }

  private sanitizeSheetName(name: string, fallbackIndex: number): string {
    const cleaned = (name || '')
      .replace(/[\\/?*[\]:]/g, ' ')
      .trim()
      .slice(0, 31);
    return cleaned || `Sheet${fallbackIndex}`;
  }

  private escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private formatDate(iso: string): string {
    try {
      return new Date(iso).toLocaleString('ar-EG');
    } catch {
      return iso;
    }
  }

  private utf8(text: string): Uint8Array {
    return this.encoder.encode(text);
  }

  /**
   * Minimal standards-compliant PKZIP (Store method 0) packer with IEEE CRC-32.
   */
  private packZip(entries: { path: string; data: Uint8Array }[]): Uint8Array {
    const localParts: Uint8Array[] = [];
    const centralParts: Uint8Array[] = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = this.utf8(entry.path);
      const crc = this.crc32(entry.data);
      const size = entry.data.length;

      // Local File Header (30 bytes)
      const localHeader = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(localHeader.buffer);
      lv.setUint32(0, 0x04034b50, true); // signature
      lv.setUint16(4, 20, true); // version needed
      lv.setUint16(6, 0x0800, true); // UTF-8 flag
      lv.setUint16(8, 0, true); // compression: store
      lv.setUint16(10, 0, true); // mod time
      lv.setUint16(12, 0x5421, true); // mod date
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localHeader.set(nameBytes, 30);

      localParts.push(localHeader, entry.data);

      // Central Directory Header (46 bytes)
      const centralHeader = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(centralHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true); // version made by
      cv.setUint16(6, 20, true); // version needed
      cv.setUint16(8, 0x0800, true); // UTF-8 flag
      cv.setUint16(10, 0, true); // compression: store
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0x5421, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      centralHeader.set(nameBytes, 46);

      centralParts.push(centralHeader);
      offset += localHeader.length + size;
    }

    const centralDirOffset = offset;
    const centralDirSize = centralParts.reduce((sum, p) => sum + p.length, 0);

    // End of Central Directory (22 bytes)
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralDirSize, true);
    ev.setUint32(16, centralDirOffset, true);
    ev.setUint16(20, 0, true);

    const totalLen = offset + centralDirSize + eocd.length;
    const output = new Uint8Array(totalLen);
    let cursor = 0;
    for (const part of localParts) {
      output.set(part, cursor);
      cursor += part.length;
    }
    for (const part of centralParts) {
      output.set(part, cursor);
      cursor += part.length;
    }
    output.set(eocd, cursor);
    return output;
  }

  private crc32(bytes: Uint8Array): number {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc ^= bytes[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
}
