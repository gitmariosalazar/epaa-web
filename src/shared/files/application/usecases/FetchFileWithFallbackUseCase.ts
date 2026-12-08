import type {
  FileCategory,
  FileRepository
} from '../../domain/repositories/FileRepository';
import {
  buildCandidateFileCategories,
  extractFileNameFromPath,
  resolveFileCategoryFromPath
} from '../../domain/utils/resolveFileCategory';

export interface FetchedFileBlob {
  blob: Blob;
  fileName: string;
  category: FileCategory;
}

const MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  pdf: 'application/pdf'
};

function inferMimeType(blob: Blob, fileName: string): string {
  if (blob.type && blob.type !== 'application/octet-stream') {
    return blob.type;
  }
  const extension = fileName.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXTENSION[extension] ?? 'image/jpeg';
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not convert file blob to data URL.'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

/**
 * FetchFileWithFallbackUseCase
 *
 * Clean Architecture — Application layer:
 * - SRP: Resolves the real file category from a backend path/URL and fetches the
 *   authenticated blob with ordered category fallbacks.
 * - DIP: Depends exclusively on the `FileRepository` domain contract.
 */
export class FetchFileWithFallbackUseCase {
  private readonly fileRepository: FileRepository;

  constructor(fileRepository: FileRepository) {
    this.fileRepository = fileRepository;
  }

  async fetchBlob(
    filePath: string,
    defaultCategory: FileCategory,
    fallbackCategories?: readonly FileCategory[],
    fallbackFileName?: string
  ): Promise<FetchedFileBlob> {
    const fileName =
      extractFileNameFromPath(filePath) ||
      extractFileNameFromPath(fallbackFileName ?? '');

    if (!fileName) {
      throw new Error('File path does not contain a valid filename.');
    }

    const primaryCategory = resolveFileCategoryFromPath(
      filePath,
      defaultCategory
    );
    const candidates = buildCandidateFileCategories(
      primaryCategory,
      fallbackCategories
    );

    let lastError: unknown;
    for (const category of candidates) {
      try {
        const blob = await this.fileRepository.preview(category, fileName);
        return { blob, fileName, category };
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error(`No se pudo obtener el archivo "${fileName}".`);
  }

  async fetchAsFile(
    filePath: string,
    defaultCategory: FileCategory,
    fallbackCategories?: readonly FileCategory[],
    fallbackFileName?: string
  ): Promise<File> {
    const { blob, fileName } = await this.fetchBlob(
      filePath,
      defaultCategory,
      fallbackCategories,
      fallbackFileName
    );
    const mimeType = inferMimeType(blob, fileName);
    return new File([blob], fileName, { type: mimeType });
  }

  async fetchAsDataUrl(
    filePath: string,
    defaultCategory: FileCategory,
    fallbackCategories?: readonly FileCategory[],
    fallbackFileName?: string
  ): Promise<string> {
    const { blob } = await this.fetchBlob(
      filePath,
      defaultCategory,
      fallbackCategories,
      fallbackFileName
    );
    return blobToDataUrl(blob);
  }
}
