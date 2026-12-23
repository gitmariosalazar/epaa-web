/**
 * WalkInReceiptVoucher — Comprobante de Recepción en Ventanilla (Híbrido)
 *
 * SRP: Renders an on-screen citizen tracking summary and produces a clean,
 *      escaped printable voucher (`window.print()` in a dedicated print window)
 *      so walk-in citizens receive their official `SOL-EPAA-YYYY-XXXX` code
 *      and instructions to monitor or continue their trámite online.
 * Zero `any`.
 */
import React, { useCallback } from 'react';
import { Globe, Printer } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';

export interface WalkInReceiptVoucherProps {
  readonly requestNumber: string | null;
  readonly tramiteName?: string | null;
  readonly clientId?: string | null;
  readonly clientFullName?: string | null;
  readonly address?: string | null;
  readonly docsSubidos: number;
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const buildPrintableReceiptHtml = (
  props: WalkInReceiptVoucherProps,
  issuedAt: string
): string => {
  const code = escapeHtml(props.requestNumber?.trim() || 'PENDIENTE');
  const tramite = escapeHtml(
    props.tramiteName?.trim() || 'Solicitud de Acometida'
  );
  const citizen = escapeHtml(
    props.clientFullName?.trim() || 'Solicitante registrado'
  );
  const cedula = escapeHtml(props.clientId?.trim() || '—');
  const address = escapeHtml(props.address?.trim() || '—');
  const docs = String(props.docsSubidos);

  return `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <title>Comprobante de Recepción — ${code}</title>
    <style>
      body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 24px; }
      .receipt { max-width: 560px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; padding: 24px; }
      .header { border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 16px; }
      .org { font-size: 13px; font-weight: 700; color: #0369a1; letter-spacing: 0.03em; }
      .title { font-size: 18px; font-weight: 700; margin: 4px 0 0; }
      .code-box { background: #f0f9ff; border: 1px dashed #0284c7; border-radius: 8px; padding: 12px; text-align: center; margin: 16px 0; }
      .code-label { font-size: 11px; text-transform: uppercase; color: #475569; letter-spacing: 0.06em; }
      .code-value { font-size: 20px; font-weight: 800; color: #0f172a; margin-top: 4px; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
      td { padding: 6px 4px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
      td.k { color: #475569; width: 38%; font-weight: 600; }
      .guide { margin-top: 18px; padding: 12px; background: #f8fafc; border-radius: 8px; font-size: 12px; line-height: 1.5; color: #334155; }
      .guide strong { color: #0f172a; }
      .footer { margin-top: 16px; font-size: 11px; color: #64748b; text-align: center; }
      @media print { body { margin: 0; } .receipt { border: none; } }
    </style>
  </head>
  <body>
    <div class="receipt">
      <div class="header">
        <div class="org">EPAA-AA · EMPRESA PÚBLICA DE AGUA POTABLE Y ALCANTARILLADO DE ANTONIO ANTE</div>
        <div class="title">Comprobante de Recepción de Trámite en Ventanilla</div>
      </div>
      <div class="code-box">
        <div class="code-label">Código Oficial de Seguimiento</div>
        <div class="code-value">${code}</div>
      </div>
      <table>
        <tr><td class="k">Trámite</td><td>${tramite}</td></tr>
        <tr><td class="k">Solicitante</td><td>${citizen}</td></tr>
        <tr><td class="k">Cédula / RUC</td><td>${cedula}</td></tr>
        <tr><td class="k">Dirección del predio</td><td>${address}</td></tr>
        <tr><td class="k">Documentos recibidos</td><td>${docs} archivo(s)</td></tr>
        <tr><td class="k">Fecha de emisión</td><td>${escapeHtml(issuedAt)}</td></tr>
      </table>
      <div class="guide">
        <strong>Seguimiento en línea (Trámite Híbrido):</strong><br />
        Puede consultar el avance de su solicitud, corregir documentos, subir comprobantes de pago y descargar/firmar sus contratos ingresando al <strong>Portal Ciudadano EPAA-AA</strong> con su número de <strong>Cédula / RUC (${cedula})</strong>, o acercándose a ventanilla con este código.
      </div>
      <div class="footer">Conserve este comprobante hasta la activación definitiva de su suministro.</div>
    </div>
    <script>window.onload = function () { window.print(); };</script>
  </body>
</html>`;
};

export const WalkInReceiptVoucher: React.FC<WalkInReceiptVoucherProps> = (
  props
) => {
  const handlePrintVoucher = useCallback(() => {
    const issuedAt = new Date().toLocaleString('es-EC', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const printWindow = window.open('', '_blank', 'width=720,height=820');
    if (!printWindow) return;
    printWindow.document.open();
    printWindow.document.write(buildPrintableReceiptHtml(props, issuedAt));
    printWindow.document.close();
  }, [props]);

  return (
    <div className="solicitud-success__hybrid-box">
      <div className="solicitud-success__hybrid-header">
        <Globe size={15} />
        <span>Seguimiento Híbrido (Ventanilla + Portal Ciudadano)</span>
      </div>
      <p className="solicitud-success__hybrid-text">
        El ciudadano podrá consultar el avance de este trámite, subir pagos o
        firmar contratos desde el <strong>Portal Ciudadano</strong> ingresando
        con su cédula/RUC
        {props.clientId ? (
          <>
            {' '}
            (<strong>{props.clientId}</strong>)
          </>
        ) : null}
        , o continuar presencialmente en ventanilla con el código oficial.
      </p>
      <div className="solicitud-success__hybrid-actions">
        <Button
          type="button"
          variant="primary"
          size="xs"
          leftIcon={<Printer size={14} />}
          onClick={handlePrintVoucher}
        >
          Imprimir Comprobante para el Ciudadano
        </Button>
      </div>
    </div>
  );
};
