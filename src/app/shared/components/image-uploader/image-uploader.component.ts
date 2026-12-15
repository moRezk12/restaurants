import { Component, inject, input, output, signal } from '@angular/core';
import { ImageUploadService } from '../../../core/services/image-upload.service';
import { ToastService } from '../../../core/services/toast.service';

export interface PresetGalleryImage {
  label: string;
  url: string;
}

@Component({
  selector: 'app-image-uploader',
  imports: [],
  templateUrl: './image-uploader.component.html',
  styleUrl: './image-uploader.component.css',
})
export class ImageUploaderComponent {
  private readonly imageUpload = inject(ImageUploadService);
  private readonly toast = inject(ToastService);

  readonly label = input<string>('صورة الصنف');
  readonly value = input<string>('');
  readonly showPresets = input<boolean>(true);
  readonly valueChange = output<string>();

  protected readonly isProcessing = signal(false);
  protected readonly isDragging = signal(false);
  protected readonly urlDraft = signal('');
  protected readonly showGallery = signal(false);

  protected readonly presetGallery: PresetGalleryImage[] = [
    { label: 'مشويات مشكلة', url: 'images/mixed-grill.jpg' },
    { label: 'وليمة الفحم', url: 'images/hero-feast.jpg' },
    {
      label: 'سماش برجر',
      url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
    },
    { label: 'بيتزا فرن حجري', url: 'images/woodfire-pizza.jpg' },
    { label: 'باستا ألفريدو', url: 'images/truffle-pasta.jpg' },
    { label: 'مقبلات شامية', url: 'images/mezze-appetizers.jpg' },
    { label: 'كنافة بالفستق', url: 'images/kunafa-dessert.jpg' },
    { label: 'مشروبات طازجة', url: 'images/fresh-drinks.jpg' },
  ];

  async onFileSelected(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) {
      return;
    }
    await this.handleFile(file);
    inputEl.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      await this.handleFile(file);
    }
  }

  onUrlInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.urlDraft.set(val);
    this.valueChange.emit(val.trim());
  }

  selectPreset(url: string): void {
    this.valueChange.emit(url);
    this.showGallery.set(false);
    this.toast.success('تم اختيار الصورة من المعرض.');
  }

  clearImage(): void {
    this.urlDraft.set('');
    this.valueChange.emit('');
  }

  private async handleFile(file: File): Promise<void> {
    this.isProcessing.set(true);
    try {
      const processed = await this.imageUpload.processImageFile(file);
      this.valueChange.emit(processed.dataUrl);
      this.toast.success(`تم رفع وضغط الصورة بنجاح (${processed.sizeKb} كيلوبايت).`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'فشل رفع الصورة.';
      this.toast.error(message);
    } finally {
      this.isProcessing.set(false);
    }
  }
}
