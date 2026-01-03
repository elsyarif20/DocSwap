
export enum ConversionType {
  WORD_TO_PDF = 'WORD_TO_PDF',
  PDF_TO_WORD = 'PDF_TO_WORD',
  REFINEMENT = 'REFINEMENT'
}

export enum AppStatus {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface DocumentState {
  file: File | null;
  content: string;
  name: string;
  type: 'pdf' | 'docx' | '';
}

export interface ProcessingLog {
  id: string;
  timestamp: Date;
  message: string;
  progress: number;
}
