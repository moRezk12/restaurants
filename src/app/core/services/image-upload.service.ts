import { Injectable } from '@angular/core';

export interface ProcessedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  sizeKb: number;
}

@Injectable({
  providedIn: 'root',
})
export class ImageUploadService {
  private readonly maxWidth = 960;
  private readonly maxHeight = 720;
  private readonly jpegQuality = 0.82;

  async processImageFile(file: File): Promise<ProcessedImageResult> {
    if (!file.type.startsWith('image/')) {
      throw new Error('يرجى اختيار ملف صورة صالح (JPG, PNG, WebP).');
    }

    if (file.size > 10 * 1024 * 1024) {
      throw new Error('حجم الصورة كبير جداً، الحد الأقصى 10 ميجابايت.');
    }

    const rawDataUrl = await this.readAsDataUrl(file);
    const img = await this.loadImage(rawDataUrl);

    let targetWidth = img.naturalWidth || img.width;
    let targetHeight = img.naturalHeight || img.height;

    const widthRatio = this.maxWidth / targetWidth;
    const heightRatio = this.maxHeight / targetHeight;
    const ratio = Math.min(1, widthRatio, heightRatio);

    targetWidth = Math.max(1, Math.round(targetWidth * ratio));
    targetHeight = Math.max(1, Math.round(targetHeight * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        dataUrl: rawDataUrl,
        width: targetWidth,
        height: targetHeight,
        sizeKb: Math.round((rawDataUrl.length * 3) / 4 / 1024),
      };
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const outputMime = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
    let compressed = canvas.toDataURL(outputMime, this.jpegQuality);
    if (!compressed.startsWith('data:image/')) {
      compressed = canvas.toDataURL('image/jpeg', this.jpegQuality);
    }

    const sizeKb = Math.round((compressed.length * 3) / 4 / 1024);
    return {
      dataUrl: compressed,
      width: targetWidth,
      height: targetHeight,
      sizeKb,
    };
  }

  private readAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
      reader.readAsDataURL(file);
    });
  }

  private loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('تعذر معالجة الصورة المختارة.'));
      img.src = src;
    });
  }
}
