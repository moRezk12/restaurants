import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { encodeQrCode, QrMatrix, renderQrToSvg } from '../../../../shared/utils/qr-encoder';

@Component({
  selector: 'app-qr-display',
  imports: [],
  templateUrl: './qr-display.component.html',
  styleUrl: './qr-display.component.css',
})
export class QrDisplayComponent {
  private readonly sanitizer = inject(DomSanitizer);

  readonly value = input.required<string>();
  readonly title = input<string>('');
  readonly subtitle = input<string>('');
  readonly caption = input<string>('امسح الكود بكاميرا هاتفك لتصفح المنيو');
  readonly foregroundColor = input<string>('#181411');
  readonly backgroundColor = input<string>('#FFFFFF');

  protected readonly matrix = computed<QrMatrix | null>(() => {
    const val = this.value().trim();
    if (!val) {
      return null;
    }
    try {
      return encodeQrCode(val);
    } catch {
      return null;
    }
  });

  protected readonly svgMarkup = computed<SafeHtml>(() => {
    const mat = this.matrix();
    if (!mat) {
      return '';
    }
    const rawSvg = renderQrToSvg(mat, this.foregroundColor(), this.backgroundColor(), 4);
    return this.sanitizer.bypassSecurityTrustHtml(rawSvg);
  });

  downloadBrandedPng(filename = 'restaurant-menu-qr.png'): void {
    const mat = this.matrix();
    if (!mat) {
      return;
    }

    const canvas = document.createElement('canvas');
    const width = 900;
    const height = 1120;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    // Card background
    ctx.fillStyle = '#FAF7F2';
    ctx.fillRect(0, 0, width, height);

    // Top dark header band
    ctx.fillStyle = '#181411';
    ctx.fillRect(0, 0, width, 210);

    // Accent divider
    ctx.fillStyle = '#C85A17';
    ctx.fillRect(0, 210, width, 10);

    // Restaurant title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(this.title() || 'المنيو الرقمي', width / 2, 105);

    if (this.subtitle()) {
      ctx.fillStyle = '#F3C46B';
      ctx.font = '600 28px Cairo, sans-serif';
      ctx.fillText(this.subtitle(), width / 2, 165);
    }

    // White rounded container for QR
    const boxSize = 620;
    const boxX = (width - boxSize) / 2;
    const boxY = 275;
    ctx.fillStyle = this.backgroundColor();
    ctx.fillRect(boxX, boxY, boxSize, boxSize);
    ctx.strokeStyle = '#E5D8C8';
    ctx.lineWidth = 4;
    ctx.strokeRect(boxX, boxY, boxSize, boxSize);

    // Draw QR modules crisply
    const border = 4;
    const totalModules = mat.size + border * 2;
    const cellSize = Math.floor(boxSize / totalModules);
    const qrPixelSize = cellSize * totalModules;
    const offsetX = boxX + Math.floor((boxSize - qrPixelSize) / 2);
    const offsetY = boxY + Math.floor((boxSize - qrPixelSize) / 2);

    ctx.fillStyle = this.foregroundColor();
    for (let y = 0; y < mat.size; y++) {
      for (let x = 0; x < mat.size; x++) {
        if (mat.modules[y][x]) {
          ctx.fillRect(
            offsetX + (x + border) * cellSize,
            offsetY + (y + border) * cellSize,
            cellSize,
            cellSize,
          );
        }
      }
    }

    // Caption at bottom
    ctx.fillStyle = '#181411';
    ctx.font = 'bold 30px Cairo, sans-serif';
    ctx.fillText(this.caption(), width / 2, 975);

    ctx.fillStyle = '#7C6F64';
    ctx.font = '500 20px sans-serif';
    ctx.fillText(this.value().slice(0, 68), width / 2, 1035);

    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }
}
