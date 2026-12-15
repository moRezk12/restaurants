export type QrTargetMode = 'menu' | 'branch' | 'table' | 'whatsapp';

export interface QrConfig {
  mode: QrTargetMode;
  branchId: string;
  tableNumber: string;
  foregroundColor: string;
  backgroundColor: string;
  caption: string;
}
