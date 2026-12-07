import React from 'react';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Select } from '@/shared/presentation/components/Input/Select';
import { TextArea } from '@/shared/presentation/components/TextArea/TextArea';
import type { SolicitudConnectionType } from '../../../domain/dto/submit-with-documents.request';
import {
  getDiameterOptionsByServiceType,
  getDiameterPlaceholderByServiceType,
  isDiameterServiceType,
  resolveDiameterOnServiceTypeChange
} from '../../../domain/policies/ConnectionDiameterCatalogPolicy';

export interface FormAcometidaData {
  parroquia: string;
  barrio: string;
  calle_principal: string;
  calle_secundaria: string;
  tipo_acometida: SolicitudConnectionType | '';
  referencia: string;
  tipo_uso: string;
  diametro_solicitado: string;
  observaciones: string;
}

export const INITIAL_FORM_ACOMETIDA: FormAcometidaData = {
  parroquia: '',
  barrio: '',
  calle_principal: '',
  calle_secundaria: '',
  tipo_acometida: '',
  referencia: '',
  tipo_uso: '',
  diametro_solicitado: '',
  observaciones: ''
};

interface FormAcometidaProps {
  data: FormAcometidaData;
  onChange: (data: FormAcometidaData) => void;
  errors?: Record<string, string>;
}

export const FormAcometida: React.FC<FormAcometidaProps> = ({
  data,
  onChange,
  errors
}) => {
  const diameterOptions = getDiameterOptionsByServiceType(data.tipo_acometida);
  const diameterPlaceholder = getDiameterPlaceholderByServiceType(
    data.tipo_acometida
  );
  const isDiameterDisabled = diameterOptions.length === 0;

  const update =
    (field: keyof FormAcometidaData) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >
    ) => {
      onChange({ ...data, [field]: e.target.value });
    };

  const handleConnectionTypeChange = (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const rawValue = e.target.value;
    const nextServiceType: SolicitudConnectionType | '' = isDiameterServiceType(
      rawValue
    )
      ? rawValue
      : '';

    onChange({
      ...data,
      tipo_acometida: nextServiceType,
      diametro_solicitado: resolveDiameterOnServiceTypeChange(
        nextServiceType,
        data.diametro_solicitado || ''
      )
    });
  };

  return (
    <>
      <div className="solicitud-grid-2">
        <Input
          id="sol-barrio"
          label="Barrio / Sector"
          placeholder="Ej: El Calvario"
          value={data.barrio || ''}
          onChange={update('barrio')}
          required
          error={errors?.barrio}
          size="small"
        />
        <Input
          id="sol-calle-principal"
          label="Calle Principal"
          placeholder="Ej: Av. 24 de Mayo"
          value={data.calle_principal || ''}
          onChange={update('calle_principal')}
          required
          error={errors?.calle_principal}
          size="small"
        />
        <Input
          id="sol-calle-secundaria"
          label="Calle Secundaria"
          placeholder="Ej: Calle Rocafuerte"
          value={data.calle_secundaria || ''}
          onChange={update('calle_secundaria')}
          size="small"
        />
        <Select
          id="sol-tipo-acometida"
          label="Tipo de Acometida"
          required
          value={data.tipo_acometida || ''}
          onChange={handleConnectionTypeChange}
          size="small"
          error={errors?.tipo_acometida}
        >
          <option value="">Seleccione el tipo de acometida...</option>
          <option value="AGUA_POTABLE">Agua Potable</option>
          <option value="ALCANTARILLADO">Alcantarillado</option>
        </Select>
        <Input
          id="sol-referencia"
          label="Referencia"
          placeholder="Ej: Frente al parque"
          value={data.referencia || ''}
          onChange={update('referencia')}
          className="solicitud-grid-2__full"
          size="small"
        />
      </div>

      <div
        className="solicitud-form-section__header"
        style={{ marginTop: 'var(--spacing-lg)' }}
      >
        <h3>Detalles del Servicio</h3>
      </div>
      <div className="solicitud-grid-2">
        <Select
          label="Tipo de Uso"
          required
          value={data.tipo_uso || ''}
          onChange={update('tipo_uso')}
          size="small"
          error={errors?.tipo_uso}
        >
          <option value="">Seleccione el tipo de uso...</option>
          <option value="Residencial">Residencial</option>
          <option value="Comercial">Comercial</option>
          <option value="Industrial">Industrial</option>
          <option value="Servicio Público">Servicio Público</option>
        </Select>

        <Select
          id="sol-diametro"
          label="Diámetro Solicitado"
          required
          value={data.diametro_solicitado || ''}
          onChange={update('diametro_solicitado')}
          disabled={isDiameterDisabled}
          size="small"
          error={errors?.diametro_solicitado}
        >
          <option value="">{diameterPlaceholder}</option>
          {diameterOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>

        <div className="input-component solicitud-grid-2__full">
          <label className="input__label">Observaciones Adicionales</label>
          <div className="input__container">
            <TextArea
              id="sol-observaciones"
              placeholder="Información adicional sobre el predio o la solicitud..."
              value={data.observaciones || ''}
              onChange={update('observaciones')}
              rows={3}
            />
          </div>
        </div>
      </div>
    </>
  );
};
