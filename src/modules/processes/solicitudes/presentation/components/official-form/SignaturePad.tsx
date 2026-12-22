/**
 * PRESENTATION (SRP) — SignaturePad
 *
 * Clean mouse/touch HTML5 Canvas signature pad exporting a transparent PNG data URL
 * for the "EL PROPIETARIO" signature block of the EPAA-SERV PDF.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, PenTool } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';

interface SignaturePadProps {
  signatureDataUrl: string | null;
  onChange: (dataUrl: string | null) => void;
  ownerIdNumber?: string;
}

const SIG_WIDTH = 540;
const SIG_HEIGHT = 150;

export const SignaturePad: React.FC<SignaturePadProps> = ({
  signatureDataUrl,
  onChange,
  ownerIdNumber
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasStroke, setHasStroke] = useState(Boolean(signatureDataUrl));

  useEffect(() => {
    if (!signatureDataUrl) {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        ctx.clearRect(0, 0, SIG_WIDTH, SIG_HEIGHT);
      }
      setHasStroke(false);
    }
  }, [signatureDataUrl]);

  const getPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * SIG_WIDTH) / rect.width,
      y: ((event.clientY - rect.top) * SIG_HEIGHT) / rect.height
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    const pt = getPoint(event);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    setIsDrawing(true);
    setHasStroke(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getPoint(event);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = useCallback(() => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      onChange(canvas.toDataURL('image/png'));
    }
  }, [isDrawing, onChange]);

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, SIG_WIDTH, SIG_HEIGHT);
    }
    setHasStroke(false);
    onChange(null);
  };

  return (
    <div className="signature-pad-card">
      <div className="signature-pad-card__header">
        <span className="signature-pad-card__title">
          <PenTool size={15} />
          Firma del Propietario en Pantalla
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          leftIcon={<Eraser size={14} />}
          disabled={!hasStroke}
          onClick={handleClear}
        >
          Limpiar firma
        </Button>
      </div>

      <div className="signature-pad-card__canvas-wrap">
        <canvas
          ref={canvasRef}
          width={SIG_WIDTH}
          height={SIG_HEIGHT}
          className="signature-pad-card__canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        <div className="signature-pad-card__guide">
          <span>EL PROPIETARIO {ownerIdNumber ? `· C.I. ${ownerIdNumber}` : ''}</span>
        </div>
      </div>
    </div>
  );
};
