import type { DocumentRequirementItem } from '@/shared/domain/models/DocumentUpload';

export const SIGNED_INSPECTION_REPORT_DOCUMENT_TYPE_CODE =
  'INFORME_INSPECCION_FIRMADO';

export const SIGNED_INSPECTION_REPORT_DOCUMENT_REQUIREMENT: DocumentRequirementItem =
  Object.freeze({
    id: SIGNED_INSPECTION_REPORT_DOCUMENT_TYPE_CODE,
    title: 'Solicitud / Informe Técnico PDF Firmado',
    description:
      'Adjunte la Hoja Oficial EPAA-SERV firmada por los departamentos correspondientes (física escaneada o firmada electrónicamente con FirmaEC).',
    note: 'Formatos permitidos: PDF, JPG o PNG (máximo 20 MB).',
    isMandatory: true,
    allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png'],
    maxSizeMb: 20
  });
