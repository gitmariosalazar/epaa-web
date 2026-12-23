import type { DocumentRequirementItem } from '@/shared/domain/models/DocumentUpload';
import type { ContractSignatureStatus } from '../repositories/SolicitudRepository';

export const SIGNED_CONTRACT_DOCUMENT_TYPE_CODE = 'CONTRATO_SERVICIO';
export const WATER_CONTRACT_DOCUMENT_TYPE_CODE = 'CONTRATO_AGUA_POTABLE';
export const SEWER_CONTRACT_DOCUMENT_TYPE_CODE = 'CONTRATO_CANALIZACION';

export interface ContractSignatureOption {
  readonly value: ContractSignatureStatus;
  readonly label: string;
  readonly desc: string;
}

export const CONTRACT_SIGNATURE_OPTIONS: readonly ContractSignatureOption[] =
  Object.freeze([
    {
      value: 'FIRMADO_USUARIO',
      label: 'Firmado por el Usuario / Cliente',
      desc: 'El cliente firmó — pendiente contrafirma de EPAA-AA'
    },
    {
      value: 'FIRMADO_EPAA',
      label: 'Firmado por EPAA-AA',
      desc: 'EPAA-AA firmó (si el cliente ya firmó, se promueve automáticamente a COMPLETO)'
    },
    {
      value: 'COMPLETO',
      label: 'Completo — Ambas Partes',
      desc: 'Los contratos cuentan con las firmas del cliente y de EPAA-AA'
    }
  ]);

export const SIGNED_CONTRACT_DOCUMENT_REQUIREMENT: DocumentRequirementItem =
  Object.freeze({
    id: SIGNED_CONTRACT_DOCUMENT_TYPE_CODE,
    title: 'Contrato de Servicio Firmado',
    description:
      'Adjunte el documento físico escaneado o firmado digitalmente del contrato de servicio.',
    note: 'Formatos permitidos: PDF, JPG o PNG (máximo 20 MB).',
    isMandatory: true,
    allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png'],
    maxSizeMb: 20
  });

export const WATER_CONTRACT_DOCUMENT_REQUIREMENT: DocumentRequirementItem =
  Object.freeze({
    id: WATER_CONTRACT_DOCUMENT_TYPE_CODE,
    title: 'Contrato de Agua Potable Firmado (EPAA-AA-FCO-07)',
    description:
      'Adjunte el PDF firmado del Contrato de Agua Potable (escaneado o firmado electrónicamente con FirmaEC).',
    note: 'Formatos permitidos: PDF, JPG o PNG (máximo 20 MB).',
    isMandatory: true,
    allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png'],
    maxSizeMb: 20
  });

export const SEWER_CONTRACT_DOCUMENT_REQUIREMENT: DocumentRequirementItem =
  Object.freeze({
    id: SEWER_CONTRACT_DOCUMENT_TYPE_CODE,
    title: 'Contrato de Canalización Firmado (EPAA-AA-FCO-08)',
    description:
      'Adjunte el PDF firmado del Contrato de Canalización (escaneado o firmado electrónicamente con FirmaEC).',
    note: 'Formatos permitidos: PDF, JPG o PNG (máximo 20 MB).',
    isMandatory: false,
    allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png'],
    maxSizeMb: 20
  });
