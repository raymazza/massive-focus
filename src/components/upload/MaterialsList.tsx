'use client';

import { formatFileSize } from '@/lib/file-processing/processor';
import type { UploadedMaterial } from '@/types/materials';

interface MaterialsListProps {
  materials: UploadedMaterial[];
  onRemove?: (id: string) => void;
  compact?: boolean;
}

function getFileIcon(fileType: string): string {
  switch (fileType) {
    case 'pdf': return '\uD83D\uDCC4';     // 📄
    case 'docx': return '\uD83D\uDCC3';    // 📃
    case 'xlsx':
    case 'csv': return '\uD83D\uDCCA';     // 📊
    case 'image': return '\uD83D\uDDBC\uFE0F'; // 🖼️
    case 'text':
    case 'markdown': return '\uD83D\uDCDD'; // 📝
    default: return '\uD83D\uDCC1';         // 📁
  }
}

export function MaterialsList({
  materials,
  onRemove,
  compact = false,
}: MaterialsListProps) {
  if (materials.length === 0) return null;

  return (
    <div className={`flex flex-wrap gap-2 ${compact ? '' : 'mt-2'}`}>
      {materials.map((material) => (
        <div
          key={material.id}
          className={`
            flex items-center gap-2 rounded-lg border border-border-subtle
            bg-surface-raised transition-colors group
            ${compact ? 'px-2 py-1' : 'px-3 py-2'}
          `}
        >
          {/* Thumbnail for images, icon for documents */}
          {material.fileType === 'image' ? (
            <img
              src={material.content}
              alt={material.fileName}
              className={`rounded object-cover ${compact ? 'w-6 h-6' : 'w-8 h-8'}`}
            />
          ) : (
            <span className={compact ? 'text-xs' : 'text-sm'}>
              {getFileIcon(material.fileType)}
            </span>
          )}

          {/* File info */}
          <div className="min-w-0">
            <p className={`text-text-primary truncate max-w-[140px] ${compact ? 'text-[10px]' : 'text-xs font-medium'}`}>
              {material.fileName}
            </p>
            {!compact && (
              <p className="text-[10px] text-text-muted">
                {formatFileSize(material.size)}
              </p>
            )}
          </div>

          {/* Remove button */}
          {onRemove && (
            <button
              onClick={() => onRemove(material.id)}
              className="text-text-muted hover:text-danger shrink-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center w-5 h-5 rounded hover:bg-danger/10"
              title="Remove"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
