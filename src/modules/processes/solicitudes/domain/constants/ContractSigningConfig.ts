import type { DocumentRequirementItem } from '@/shared/domain/models/DocumentUpload';
import type { ContractSignatureStatus } from '../repositories/SolicitudRepository';

export const SIGNED_CONTRACT_DOCUMENT_TYPE_CODE = 'CONTRATO_SERVICIO';

export interface ContractSignatureOption {
  readonly value: ContractSignatureStatus;
  readonly label: string;
  readonly desc: string;
}

export const CONTRACT_SIGNATURE_OPTIONS: readonly ContractSignatureOption[] =
  Object.freeze([
    {
      value: 'FIRMADO_CLIENTE',
      label: 'Firmado por el Cliente',
      desc: 'Solo el cliente firmó — EPAA pendiente'
    },
    {
      value: 'FIRMADO_EPAA',
      label: 'Firmado por EPAA',
      desc: 'Solo EPAA firmó — cliente pendiente'
    },
    {
      value: 'COMPLETO',
      label: 'Completo — Ambas Partes',
      desc: 'El contrato tiene las dos firmas requeridas'
    }
  ]);

export const SIGNED_CONTRACT_DOCUMENT_REQUIREMENT: DocumentRequirementItem =
  Object.freeze({
    id: SIGNED_CONTRACT_DOCUMENT_TYPE_CODE,
    title: 'Contrato de Servicio Firmado',
    description:
      'Adjunte el documento físico escaneado o firmado digitalmente del contrato de servicio.',
    note: 'Formatos permitidos: PDF, JPG o PNG (máximo 15 MB).',
    isMandatory: true,
    allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png'],
    maxSizeMb: 15
  });
