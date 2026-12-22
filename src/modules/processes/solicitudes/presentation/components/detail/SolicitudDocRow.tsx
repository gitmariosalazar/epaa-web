import React from 'react';
import { ColorChip } from '@/shared/presentation/components/chip/ColorChip';
import type { DocumentoAdjuntoResponse } from '../../../domain/models/Solicitud';
import {
  isOfficialCroquisDocument,
  isRejectedDocument
} from '../../../domain/policies/SolicitudDetailPolicy';
import { getDocEstadoUI } from '@/shared/presentation/utils/colors/docs.colors';
import { DocumentIcon } from '@/shared/presentation/utils/icons/CustomIcons';
import { Upload, Clock, FilePenLine } from 'lucide-react';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Tooltip } from '@/shared/presentation/components/common/Tooltip/Tooltip';

const TIPO_DOC_LABEL: Record<number | string, string> = {
  1: 'Cédula de identidad o pasaporte (copia)',
  2: 'RUC',
  3: 'Papeleta de votación vigente',
  4: 'Escritura del predio debidamente inscrita',
  5: 'Comprobante de pago del Impuesto Predial',
  6: 'Certificado de no adeudar al GADM-AA',
  7: 'Nombramiento de representante legal',
  8: 'Autorización del propietario',
  9: 'Plano de instalación',
  10: 'Croquis de ubicación'
};

interface SolicitudDocRowProps {
  doc: DocumentoAdjuntoResponse;
  onClick: () => void;
  uploadingDocId?: string | null;
  onFileReplace?: (docId: string, file: File, documentTypeId: number) => void;
  onOpenCroquisCorrection?: (doc: DocumentoAdjuntoResponse) => void;
}

export const SolicitudDocRow: React.FC<SolicitudDocRowProps> = ({
  doc,
  onClick,
  uploadingDocId,
  onFileReplace,
  onOpenCroquisCorrection
}) => {
  const docUI = getDocEstadoUI(doc.estadoValidacion);
  const docLabel =
    doc.descripcionAdicional?.trim() ||
    TIPO_DOC_LABEL[Number(doc.tipodocumento)] ||
    `Documento ${doc.tipodocumento}`;
  const StateIcon = docUI.icon;
  const isRejected = isRejectedDocument(doc);
  const canRecreateCroquis =
    isRejected && isOfficialCroquisDocument(doc) && Boolean(onOpenCroquisCorrection);

  return (
    <Tooltip
      className="sol-detail-doc-row sol-detail-doc-row--interactive"
      onClick={onClick}
      content="Haz clic para abrir el visor en este documento"
    >
      <div className="sol-detail-doc-row__icon">
        <DocumentIcon fileName={doc.url} size={16} />
      </div>
      <div className="sol-detail-doc-row__info">
        <h4 className="sol-detail-doc-row__label">{docLabel}</h4>
        <span className="sol-detail-doc-row__filename">
          {doc.url.split('/').pop()}
        </span>
        {doc.observacion && (
          <ColorChip
            color={docUI.color}
            label={`Obs: ${doc.observacion}`}
            variant="soft"
            borderRadius={3}
            size="xs"
            icon={<StateIcon size={12} />}
          />
        )}
      </div>
      <div className="sol-detail-doc-row__badge" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.35rem' }}>
        <ColorChip
          color={docUI.color}
          label={doc.estadoValidacion}
          variant="soft"
          size="xs"
          icon={<StateIcon size={12} />}
        />
        {isRejected && (canRecreateCroquis || onFileReplace) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.35rem' }}>
            {canRecreateCroquis && onOpenCroquisCorrection && (
              <Button
                type="button"
                disabled={uploadingDocId === doc.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenCroquisCorrection(doc);
                }}
                variant="primary"
                size="xs"
                leftIcon={<FilePenLine size={11} />}
              >
                Rehacer / Subir Croquis
              </Button>
            )}
            {onFileReplace && (
              <>
                <Button
                  type="button"
                  disabled={uploadingDocId === doc.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    const input = document.getElementById(`file-input-admin-${doc.id}`);
                    if (input) input.click();
                  }}
                  variant='dashed'
                  size='xs'
                >
                  {uploadingDocId === doc.id ? (
                    <Clock size={10} className="sol-detail-loading__spinner" />
                  ) : (
                    <Upload size={10} />
                  )}
                  {uploadingDocId === doc.id ? 'Subiendo...' : 'Subir Corrección'}
                </Button>
                <input
                  type="file"
                  id={`file-input-admin-${doc.id}`}
                  style={{ display: 'none' }}
                  accept=".pdf,image/*"
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && onFileReplace) {
                      onFileReplace(doc.id, file, Number(doc.tipodocumento));
                    }
                  }}
                />
              </>
            )}
          </div>
        )}
      </div>
    </Tooltip>
  );
};
