/**
 * INFRASTRUCTURE ADAPTER (SRP + DIP) — CanvasCroquisImageNormalizer
 *
 * Takes any user-uploaded croquis image (phone photo, hand-drawn sketch, scanned diagram)
 * and renders it onto an 800×500 white canvas using exact contain-fit scaling
 * (preserving aspect ratio, zero stretching/cropping) so it fits cleanly inside the
 * `CROQUIS DE UBICACIÓN` rectangle of the official EPAA-SERV PDF.
 */

import type {
  CroquisImageNormalizerPort,
  NormalizedCroquisImage
} from '../../domain/ports/CroquisImageNormalizerPort';
import { validateUploadedCroquisImageFile } from '../../domain/policies/OfficialSolicitudFormPolicy';

const DEFAULT_WIDTH = 800;
const DEFAULT_HEIGHT = 500;
const INNER_PADDING_PX = 14;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer la imagen seleccionada.'));
      }
    };
    reader.onerror = () =>
      reject(new Error('Ocurrió un error al leer la imagen del croquis.'));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('El archivo no es una imagen válida o está dañado.'));
    img.src = src;
  });
}

export class CanvasCroquisImageNormalizer
  implements CroquisImageNormalizerPort
{
  async normalizeToCroquisCanvas(
    file: File,
    targetWidth = DEFAULT_WIDTH,
    targetHeight = DEFAULT_HEIGHT
  ): Promise<NormalizedCroquisImage> {
    const validationError = validateUploadedCroquisImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }

    const rawDataUrl = await readFileAsDataUrl(file);
    const img = await loadImageElement(rawDataUrl);

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo procesar la imagen del croquis.');
    }

    // Crisp white paper background matching the official PDF box
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);

    const maxDrawW = targetWidth - INNER_PADDING_PX * 2;
    const maxDrawH = targetHeight - INNER_PADDING_PX * 2;
    const scale = Math.min(maxDrawW / img.width, maxDrawH / img.height);
    const drawW = Math.round(img.width * scale);
    const drawH = Math.round(img.height * scale);
    const offsetX = Math.round((targetWidth - drawW) / 2);
    const offsetY = Math.round((targetHeight - drawH) / 2);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

    return {
      dataUrl: canvas.toDataURL('image/png'),
      fileName: file.name
    };
  }
}
