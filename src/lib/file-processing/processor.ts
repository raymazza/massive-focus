import { generateId } from '@/lib/utils/id';
import { nowISO } from '@/lib/utils/date';
import type { UploadedMaterial, MaterialFileType } from '@/types/materials';
import { extractTextFromPdf } from './pdf-extractor';
import { extractTextFromDocx } from './docx-extractor';
import { extractTextFromSpreadsheet } from './spreadsheet-extractor';
import { compressImage } from './image-compressor';

const MIME_MAP: Record<string, MaterialFileType> = {
  'application/pdf': 'pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'text/csv': 'csv',
  'text/plain': 'text',
  'text/markdown': 'markdown',
  'image/png': 'image',
  'image/jpeg': 'image',
  'image/webp': 'image',
};

const EXT_MAP: Record<string, MaterialFileType> = {
  '.pdf': 'pdf',
  '.docx': 'docx',
  '.xlsx': 'xlsx',
  '.csv': 'csv',
  '.txt': 'text',
  '.md': 'markdown',
  '.png': 'image',
  '.jpg': 'image',
  '.jpeg': 'image',
  '.webp': 'image',
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_TEXT_LENGTH = 50_000; // Truncate extracted text to 50k chars

export const ACCEPTED_EXTENSIONS = '.pdf,.docx,.txt,.md,.csv,.xlsx,.png,.jpg,.jpeg,.webp';

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function processFile(file: File): Promise<UploadedMaterial> {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`File "${file.name}" exceeds 10 MB limit.`);
  }

  const ext = '.' + (file.name.split('.').pop()?.toLowerCase() || '');
  const fileType = MIME_MAP[file.type] || EXT_MAP[ext];

  if (!fileType) {
    throw new Error(`Unsupported file type: ${file.type || ext}`);
  }

  let content: string;

  switch (fileType) {
    case 'pdf':
      content = await extractTextFromPdf(file);
      break;
    case 'docx':
      content = await extractTextFromDocx(file);
      break;
    case 'xlsx':
    case 'csv':
      content = await extractTextFromSpreadsheet(file);
      break;
    case 'text':
    case 'markdown':
      content = await file.text();
      break;
    case 'image':
      content = await compressImage(file);
      break;
    default:
      throw new Error(`Unsupported file type: ${fileType}`);
  }

  // Truncate text content to prevent localStorage bloat
  if (fileType !== 'image' && content.length > MAX_TEXT_LENGTH) {
    content = content.slice(0, MAX_TEXT_LENGTH) + '\n\n[... content truncated at 50,000 characters]';
  }

  return {
    id: generateId(),
    fileName: file.name,
    fileType,
    content,
    mimeType: file.type || `application/${fileType}`,
    size: file.size,
    uploadedAt: nowISO(),
  };
}
