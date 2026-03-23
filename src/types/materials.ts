export type MaterialFileType = 'pdf' | 'docx' | 'xlsx' | 'csv' | 'text' | 'markdown' | 'image';

export interface UploadedMaterial {
  id: string;
  fileName: string;
  fileType: MaterialFileType;
  content: string;       // Extracted text for documents; base64 data URL for images
  mimeType: string;      // e.g., 'application/pdf', 'image/jpeg'
  size: number;          // Original file size in bytes
  uploadedAt: string;    // ISO timestamp
}

export interface ExtractedQuestions {
  warmUpQuestions: string[];
  transitionQuestions: string[];
  keyQuestions: string[];
  closingQuestions: string[];
}
