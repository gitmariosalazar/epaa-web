/**
 * PRESENTATION (SRP) — CroquisEditor
 *
 * Interactive HTML5 Canvas croquis editor supporting:
 *  - Map image background (Google Maps / OSM) OR blank/grid freehand canvas
 *  - Freehand pen, straight lines, directional arrows, property pin markers
 *  - Floating street-name / reference text labels with readable pill backgrounds
 *  - Undo, clear annotations, and automatic PNG export for PDF embedding
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Eraser,
  Grid,
  MapPin,
  Minus,
  Pencil,
  Trash2,
  Type,
  Undo2
} from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import type {
  CanvasPoint,
  CroquisCanvasElement
} from '../../../domain/models/OfficialSolicitudForm';

type CroquisTool = 'pen' | 'line' | 'arrow' | 'text' | 'marker';

interface CroquisEditorProps {
  mapBackgroundDataUrl: string | null;
  removeBackgroundLabel?: string;
  onRemoveMapBackground: () => void;
  onCroquisExport: (pngDataUrl: string | null) => void;
}

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;

const COLOR_SWATCHES = [
  { label: 'Azul EPAA', value: '#0b3c7d' },
  { label: 'Negro', value: '#0f172a' },
  { label: 'Rojo Predio', value: '#dc2626' },
  { label: 'Verde', value: '#15803d' }
] as const;

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  from: CanvasPoint,
  to: CanvasPoint,
  headLength: number
): void {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(
    to.x - headLength * Math.cos(angle - Math.PI / 6),
    to.y - headLength * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    to.x - headLength * Math.cos(angle + Math.PI / 6),
    to.y - headLength * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();
}

function renderElement(
  ctx: CanvasRenderingContext2D,
  el: CroquisCanvasElement
): void {
  ctx.save();
  if (el.kind === 'stroke') {
    if (el.points.length < 2) {
      ctx.restore();
      return;
    }
    ctx.strokeStyle = el.color;
    ctx.lineWidth = el.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(el.points[0].x, el.points[0].y);
    for (let i = 1; i < el.points.length; i += 1) {
      ctx.lineTo(el.points[i].x, el.points[i].y);
    }
    ctx.stroke();
  } else if (el.kind === 'line' || el.kind === 'arrow') {
    ctx.strokeStyle = el.color;
    ctx.fillStyle = el.color;
    ctx.lineWidth = el.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(el.start.x, el.start.y);
    ctx.lineTo(el.end.x, el.end.y);
    ctx.stroke();
    if (el.kind === 'arrow') {
      drawArrowHead(ctx, el.start, el.end, 12 + el.width * 1.5);
    }
  } else if (el.kind === 'text') {
    ctx.font = `bold ${el.fontSize}px sans-serif`;
    const paddingX = 8;
    const paddingY = 5;
    const textWidth = ctx.measureText(el.text).width;
    const boxW = textWidth + paddingX * 2;
    const boxH = el.fontSize + paddingY * 2;
    const bx = Math.min(Math.max(4, el.position.x - boxW / 2), CANVAS_WIDTH - boxW - 4);
    const by = Math.min(Math.max(4, el.position.y - boxH / 2), CANVAS_HEIGHT - boxH - 4);

    // High-contrast label pill so street names are crisp over satellite or road maps
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = el.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = el.color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(el.text, bx + paddingX, by + boxH / 2 + 0.5);
  } else if (el.kind === 'marker') {
    const { x, y } = el.position;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x - 11, y - 11, x - 11, y - 26, x, y - 26);
    ctx.bezierCurveTo(x + 11, y - 26, x + 11, y - 11, x, y);
    ctx.closePath();
    ctx.fillStyle = el.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y - 18, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.font = 'bold 11px sans-serif';
    const pillW = ctx.measureText(el.label).width + 12;
    ctx.fillStyle = el.color;
    ctx.beginPath();
    ctx.roundRect(x - pillW / 2, y + 4, pillW, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(el.label, x, y + 13);
  }
  ctx.restore();
}

export const CroquisEditor: React.FC<CroquisEditorProps> = ({
  mapBackgroundDataUrl,
  removeBackgroundLabel = 'Quitar fondo',
  onRemoveMapBackground,
  onCroquisExport
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImageRef = useRef<HTMLImageElement | null>(null);

  const [tool, setTool] = useState<CroquisTool>('text');
  const [color, setColor] = useState<string>('#0b3c7d');
  const [strokeWidth, setStrokeWidth] = useState<number>(3);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [elements, setElements] = useState<readonly CroquisCanvasElement[]>([]);
  const [activeDraft, setActiveDraft] = useState<CroquisCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);
  const [bgLoadedVersion, setBgLoadedVersion] = useState<number>(0);

  // Floating text prompt when adding street names or landmarks
  const [pendingTextPoint, setPendingTextPoint] = useState<CanvasPoint | null>(null);
  const [pendingTextValue, setPendingTextValue] = useState<string>('');

  useEffect(() => {
    if (!mapBackgroundDataUrl) {
      bgImageRef.current = null;
      setBgLoadedVersion((v) => v + 1);
      return;
    }

    const img = new Image();
    img.onload = () => {
      bgImageRef.current = img;
      setBgLoadedVersion((v) => v + 1);
    };
    img.src = mapBackgroundDataUrl;
  }, [mapBackgroundDataUrl]);

  const redrawCanvas = useCallback(
    (
      currentElements: readonly CroquisCanvasElement[],
      draftElement: CroquisCanvasElement | null,
      shouldExport: boolean
    ) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      if (bgImageRef.current) {
        ctx.drawImage(bgImageRef.current, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      } else if (showGrid) {
        ctx.save();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        for (let gx = 40; gx < CANVAS_WIDTH; gx += 40) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, CANVAS_HEIGHT);
          ctx.stroke();
        }
        for (let gy = 40; gy < CANVAS_HEIGHT; gy += 40) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(CANVAS_WIDTH, gy);
          ctx.stroke();
        }
        ctx.restore();
      }

      for (const item of currentElements) {
        renderElement(ctx, item);
      }
      if (draftElement) {
        renderElement(ctx, draftElement);
      }

      if (shouldExport) {
        const hasContent =
          Boolean(bgImageRef.current) || currentElements.length > 0;
        onCroquisExport(hasContent ? canvas.toDataURL('image/png') : null);
      }
    },
    [onCroquisExport, showGrid]
  );

  useEffect(() => {
    redrawCanvas(elements, activeDraft, !isDrawing);
  }, [elements, activeDraft, isDrawing, bgLoadedVersion, redrawCanvas]);

  const getCanvasPoint = (
    event: React.PointerEvent<HTMLCanvasElement>
  ): CanvasPoint => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const point = getCanvasPoint(event);

    if (tool === 'text') {
      setPendingTextPoint(point);
      setPendingTextValue('');
      return;
    }

    if (tool === 'marker') {
      const markerEl: CroquisCanvasElement = {
        id: `m-${Date.now()}`,
        kind: 'marker',
        color: '#dc2626',
        position: point,
        label: 'MI PREDIO'
      };
      setElements((prev) => [...prev, markerEl]);
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDrawing(true);

    if (tool === 'pen') {
      setActiveDraft({
        id: `s-${Date.now()}`,
        kind: 'stroke',
        color,
        width: strokeWidth,
        points: [point]
      });
    } else if (tool === 'line' || tool === 'arrow') {
      setActiveDraft({
        id: `l-${Date.now()}`,
        kind: tool,
        color,
        width: strokeWidth,
        start: point,
        end: point
      });
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !activeDraft) return;
    const point = getCanvasPoint(event);

    if (activeDraft.kind === 'stroke') {
      setActiveDraft({
        ...activeDraft,
        points: [...activeDraft.points, point]
      });
    } else if (activeDraft.kind === 'line' || activeDraft.kind === 'arrow') {
      setActiveDraft({
        ...activeDraft,
        end: point
      });
    }
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (activeDraft) {
      setElements((prev) => [...prev, activeDraft]);
      setActiveDraft(null);
    }
  };

  const commitPendingText = () => {
    const trimmed = pendingTextValue.trim();
    if (pendingTextPoint && trimmed) {
      const textEl: CroquisCanvasElement = {
        id: `t-${Date.now()}`,
        kind: 'text',
        color,
        fontSize: 14,
        position: pendingTextPoint,
        text: trimmed
      };
      setElements((prev) => [...prev, textEl]);
    }
    setPendingTextPoint(null);
    setPendingTextValue('');
  };

  const handleUndo = () => {
    setElements((prev) => prev.slice(0, -1));
  };

  const handleClearDrawings = () => {
    setElements([]);
    setPendingTextPoint(null);
    setPendingTextValue('');
  };

  return (
    <div className="croquis-editor">
      <div className="croquis-editor__toolbar">
        <div className="croquis-editor__tool-group">
          <button
            type="button"
            className={`croquis-tool-btn ${tool === 'text' ? 'croquis-tool-btn--active' : ''}`}
            onClick={() => setTool('text')}
            title="Agregar nombre de calle o referencia sobre el mapa/croquis"
          >
            <Type size={15} />
            <span>Calle / Texto</span>
          </button>
          <button
            type="button"
            className={`croquis-tool-btn ${tool === 'pen' ? 'croquis-tool-btn--active' : ''}`}
            onClick={() => setTool('pen')}
            title="Dibujo a mano alzada"
          >
            <Pencil size={15} />
            <span>Lápiz</span>
          </button>
          <button
            type="button"
            className={`croquis-tool-btn ${tool === 'line' ? 'croquis-tool-btn--active' : ''}`}
            onClick={() => setTool('line')}
            title="Dibujar línea recta (calles o linderos)"
          >
            <Minus size={15} />
            <span>Línea</span>
          </button>
          <button
            type="button"
            className={`croquis-tool-btn ${tool === 'arrow' ? 'croquis-tool-btn--active' : ''}`}
            onClick={() => setTool('arrow')}
            title="Dibujar flecha de acceso"
          >
            <ArrowUpRight size={15} />
            <span>Flecha</span>
          </button>
          <button
            type="button"
            className={`croquis-tool-btn ${tool === 'marker' ? 'croquis-tool-btn--active' : ''}`}
            onClick={() => setTool('marker')}
            title="Colocar marcador de predio"
          >
            <MapPin size={15} />
            <span>Marcar Predio</span>
          </button>
        </div>

        <div className="croquis-editor__tool-group">
          <div className="croquis-colors">
            {COLOR_SWATCHES.map((swatch) => (
              <button
                key={swatch.value}
                type="button"
                aria-label={swatch.label}
                title={swatch.label}
                className={`croquis-color-dot ${color === swatch.value ? 'croquis-color-dot--active' : ''}`}
                style={{ backgroundColor: swatch.value }}
                onClick={() => setColor(swatch.value)}
              />
            ))}
          </div>

          <select
            aria-label="Grosor de línea"
            className="croquis-width-select"
            value={strokeWidth}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
          >
            <option value={2}>Fino</option>
            <option value={3}>Medio</option>
            <option value={5}>Grueso</option>
          </select>

          {!mapBackgroundDataUrl && (
            <button
              type="button"
              className={`croquis-tool-btn ${showGrid ? 'croquis-tool-btn--active' : ''}`}
              onClick={() => setShowGrid((prev) => !prev)}
              title="Mostrar/ocultar cuadrícula guía"
            >
              <Grid size={15} />
            </button>
          )}
        </div>

        <div className="croquis-editor__tool-group">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<Undo2 size={14} />}
            disabled={elements.length === 0}
            onClick={handleUndo}
          >
            Deshacer
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<Eraser size={14} />}
            disabled={elements.length === 0}
            onClick={handleClearDrawings}
          >
            Limpiar trazos
          </Button>
          {mapBackgroundDataUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<Trash2 size={14} />}
              onClick={onRemoveMapBackground}
            >
              {removeBackgroundLabel}
            </Button>
          )}
        </div>
      </div>

      <div className="croquis-editor__stage">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className={`croquis-editor__canvas croquis-editor__canvas--${tool}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />

        {pendingTextPoint && (
          <div
            className="croquis-text-popover"
            style={{
              left: `${Math.min(72, Math.max(4, (pendingTextPoint.x / CANVAS_WIDTH) * 100))}%`,
              top: `${Math.min(80, Math.max(6, (pendingTextPoint.y / CANVAS_HEIGHT) * 100))}%`
            }}
          >
            <input
              type="text"
              autoFocus
              placeholder="Ej: Calle Bolívar, Parque Central..."
              value={pendingTextValue}
              onChange={(e) => setPendingTextValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitPendingText();
                } else if (e.key === 'Escape') {
                  setPendingTextPoint(null);
                }
              }}
            />
            <div className="croquis-text-popover__actions">
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={commitPendingText}
              >
                Colocar
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setPendingTextPoint(null)}
              >
                Cancelar
              </Button>
            </div>
          </div>
        )}
      </div>

      <p className="croquis-editor__hint">
        {tool === 'text'
          ? 'Haz clic en cualquier punto del croquis para escribir el nombre de una calle, parque o referencia.'
          : tool === 'marker'
            ? 'Haz clic donde se ubica tu predio para colocar el marcador rojo.'
            : 'Dibuja directamente sobre el lienzo (o encima del mapa capturado). Los cambios se guardan automáticamente.'}
      </p>
    </div>
  );
};
