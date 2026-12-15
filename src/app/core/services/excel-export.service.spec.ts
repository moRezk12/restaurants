import { describe, expect, it } from 'vitest';
import { ExcelExportService } from './excel-export.service';

describe('ExcelExportService', () => {
  const service = new ExcelExportService();

  it('builds a valid OOXML .xlsx ZIP binary with RTL Arabic sheets', () => {
    const bytes = service.buildWorkbookBytes([
      {
        name: 'ملخص الطلبات',
        headers: ['رقم الطلب', 'العميل', 'الإجمالي'],
        rows: [
          ['ORD-101', 'أحمد & علي', 450],
          ['ORD-102', 'سارة', 280],
        ],
      },
      {
        name: 'الإحصائيات',
        headers: ['البند', 'القيمة'],
        rows: [['المجموع', 730]],
      },
    ]);

    // Starts with PK\x03\x04 local file header signature
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);

    // Contains EOCD signature PK\x05\x06 at the tail
    const eocdOffset = bytes.length - 22;
    expect(bytes[eocdOffset]).toBe(0x50);
    expect(bytes[eocdOffset + 1]).toBe(0x4b);
    expect(bytes[eocdOffset + 2]).toBe(0x05);
    expect(bytes[eocdOffset + 3]).toBe(0x06);

    // Verify uncompressed UTF-8 XML payload contains required OOXML parts & RTL Arabic text
    const decoded = new TextDecoder().decode(bytes);
    expect(decoded).toContain('[Content_Types].xml');
    expect(decoded).toContain('xl/workbook.xml');
    expect(decoded).toContain('xl/styles.xml');
    expect(decoded).toContain('xl/worksheets/sheet1.xml');
    expect(decoded).toContain('xl/worksheets/sheet2.xml');
    expect(decoded).toContain('rightToLeft="1"');
    expect(decoded).toContain('ملخص الطلبات');
    expect(decoded).toContain('أحمد &amp; علي');
    expect(decoded).toContain('<v>450</v>');
  });
});
