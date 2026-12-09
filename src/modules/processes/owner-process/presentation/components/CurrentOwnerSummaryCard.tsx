import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { CurrentOwnerResponseDto } from '../../domain/dto/owner-process.dto';
import { formatOwnerDate } from '../config/ownerProcessConfig';

export interface CurrentOwnerSummaryCardProps {
  currentOwner: CurrentOwnerResponseDto;
}

/**
 * CurrentOwnerSummaryCard
 *
 * Pure presentational summary strip showing the active owner of a connection.
 */
export const CurrentOwnerSummaryCard: React.FC<
  CurrentOwnerSummaryCardProps
> = ({ currentOwner }) => {
  return (
    <section className="op-kardex-owner-card">
      <div className="op-kardex-owner-card__header">
        <div className="op-kardex-owner-card__title-wrap">
          <ShieldCheck size={16} />
          <h2 className="op-kardex-owner-card__title">
            Titular Vigente — Acometida {currentOwner.connectionId}
          </h2>
        </div>
        <span className="op-pill op-pill--success">VIGENTE</span>
      </div>

      <div className="op-kardex-owner-card__grid">
        <div className="op-kardex-owner-card__item">
          <span className="op-kardex-owner-card__label">Propietario</span>
          <span className="op-kardex-owner-card__value">
            {currentOwner.currentClientName}
          </span>
        </div>
        <div className="op-kardex-owner-card__item">
          <span className="op-kardex-owner-card__label">Identificación</span>
          <span className="op-kardex-owner-card__value">
            {currentOwner.currentClientId}
          </span>
        </div>
        <div className="op-kardex-owner-card__item">
          <span className="op-kardex-owner-card__label">Clave catastral</span>
          <span className="op-kardex-owner-card__value">
            {currentOwner.cadastralKey}
          </span>
        </div>
        <div className="op-kardex-owner-card__item">
          <span className="op-kardex-owner-card__label">Medidor</span>
          <span className="op-kardex-owner-card__value">
            {currentOwner.meterNumber ?? '—'}
          </span>
        </div>
        <div className="op-kardex-owner-card__item">
          <span className="op-kardex-owner-card__label">Sector / Cuenta</span>
          <span className="op-kardex-owner-card__value">
            {currentOwner.sector} / {currentOwner.account}
          </span>
        </div>
        <div className="op-kardex-owner-card__item">
          <span className="op-kardex-owner-card__label">Vigencia desde</span>
          <span className="op-kardex-owner-card__value">
            {formatOwnerDate(currentOwner.ownershipStartDate)}
          </span>
        </div>
      </div>
    </section>
  );
};
