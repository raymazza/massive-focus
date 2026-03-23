'use client';

import { useState, useRef, useCallback } from 'react';
import { processFile, ACCEPTED_EXTENSIONS } from '@/lib/file-processing/processor';
import type { UploadedMaterial } from '@/types/materials';

interface FileUploadZoneProps {
  accept?: string;
  multiple?: boolean;
  maxFiles?: number;
  onFilesProcessed: (materials: UploadedMaterial[]) => void;
  onError?: (error: string) => void;
  label?: string;
  description?: string;
}

interface ProcessingFile {
  name: string;
  status: 'processing' | 'done' | 'error';
  error?: string;
}

export function FileUploadZone({
  accept = ACCEPTED_EXTENSIONS,
  multiple = true,
  maxFiles = 10,
  onFilesProcessed,
  onError,
  label = 'Upload research materials',
  description = 'Documents, images, or data files for your focus group',
}: FileUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [processingFiles, setProcessingFiles] = useState<ProcessingFile[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files).slice(0, maxFiles);
    if (fileArray.length === 0) return;

    // Initialize processing state
    setProcessingFiles(fileArray.map((f) => ({ name: f.name, status: 'processing' })));

    const results: UploadedMaterial[] = [];
    const errors: string[] = [];

    for (let i = 0; i < fileArray.length; i++) {
      const file = fileArray[i];
      try {
        const material = await processFile(file);
        results.push(material);
        setProcessingFiles((prev) =>
          prev.map((pf, idx) => idx === i ? { ...pf, status: 'done' } : pf),
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : `Failed to process ${file.name}`;
        errors.push(msg);
        setProcessingFiles((prev) =>
          prev.map((pf, idx) => idx === i ? { ...pf, status: 'error', error: msg } : pf),
        );
      }
    }

    if (results.length > 0) {
      onFilesProcessed(results);
    }
    if (errors.length > 0 && onError) {
      onError(errors.join('; '));
    }

    // Clear processing state after a short delay
    setTimeout(() => setProcessingFiles([]), 2000);
  }, [maxFiles, onFilesProcessed, onError]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
      // Reset input so the same file can be re-selected
      e.target.value = '';
    }
  };

  const isProcessing = processingFiles.some((f) => f.status === 'processing');

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        disabled={isProcessing}
        className={`
          w-full rounded-xl border-2 border-dashed p-5 transition-all cursor-pointer
          text-center
          ${isDragging
            ? 'border-accent bg-accent-muted/50'
            : 'border-border hover:border-accent/40 hover:bg-surface-raised'
          }
          ${isProcessing ? 'opacity-60 cursor-wait' : ''}
        `}
      >
        <div className="flex flex-col items-center gap-2">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <div>
            <p className="text-sm font-medium text-text-primary">{label}</p>
            <p className="text-xs text-text-tertiary mt-0.5">{description}</p>
          </div>
          <p className="text-[10px] text-text-muted">
            PDF, DOCX, TXT, MD, CSV, XLSX, PNG, JPG, WEBP · Max 10 MB each
          </p>
        </div>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleInputChange}
        className="hidden"
      />

      {/* Processing status */}
      {processingFiles.length > 0 && (
        <div className="space-y-1">
          {processingFiles.map((pf, i) => (
            <div key={i} className="flex items-center gap-2 text-xs px-1">
              {pf.status === 'processing' && (
                <svg className="animate-spin h-3 w-3 text-accent" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              {pf.status === 'done' && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-success">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
              {pf.status === 'error' && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-danger">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              )}
              <span className={`truncate ${pf.status === 'error' ? 'text-danger' : 'text-text-secondary'}`}>
                {pf.name}
                {pf.error && ` — ${pf.error}`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
