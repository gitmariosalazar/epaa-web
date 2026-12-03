/**
 * CambioTitularPage — Módulo: owner-process
 * Carga los requisitos oficiales en vivo desde `GET /owner-process/requirements`
 * (con fallback seguro al catálogo local) y brinda acceso directo a las vistas operativas.
 */
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { TramiteRequisitosList } from '@/shared/presentation/components/TramiteRequisitosList';
import type { Requisito } from '@/shared/domain/models/TramiteBase';
import { GetCambioTitularRequisitosUseCase } from '../../application/usecases/GetCambioTitularRequisitosUseCase';
import { CambioTitularRepositoryImpl } from '../../infrastructure/repositories/CambioTitularRepositoryImpl';
import { GetOwnerRequirementsUseCase } from '../../application/usecases/GetOwnerRequirementsUseCase';
import { OwnerProcessRepositoryImpl } from '../../infrastructure/repositories/OwnerProcessRepositoryImpl';
import type { CambioTitular } from '../../domain/models/CambioTitular';
import type {
  OwnerPersonType,
  OwnerRequirementResponseDto,
} from '../../domain/dto/owner-process.dto';
import {
  Users,
  Clock,
  DollarSign,
  FileText,
  AlertCircle,
  FilePlus2,
  List,
  Zap,
  History,
} from 'lucide-react';
import { SupportContactCard } from '@/modules/tramites/presentation/components/SupportContactCard';
import '@/shared/presentation/components/TramiteRequisitosList/TramiteProcedurePage.css';
import '../styles/OwnerProcess.css';

const fallbackRepo = new CambioTitularRepositoryImpl();
const fallbackUseCase = new GetCambioTitularRequisitosUseCase(fallbackRepo);
const apiRepo = new OwnerProcessRepositoryImpl();
const apiRequirementsUseCase = new GetOwnerRequirementsUseCase(apiRepo);

const COLOR = '#f59e0b';

function mapRequirementDtoToUi(req: OwnerRequirementResponseDto): Requisito {
  const tipoNorm: Requisito['tipo'] =
    req.requirementType === 'formulario'
      ? 'formulario'
      : req.requirementType === 'pago'
        ? 'pago'
        : 'documento';

  return {
    id: req.requirementId,
    descripcion: `${req.documentTypeName} — ${req.description}`,
    tipo: tipoNorm,
    obligatorio: req.isMandatory,
    costo: req.cost > 0 ? req.cost : undefined,
    nota: req.note ?? undefined,
    documentTypeId: req.documentTypeId,
  };
}

export const CambioTitularPage: React.FC = () => {
  const navigate = useNavigate();
  const [fallbackData, setFallbackData] = useState<CambioTitular | null>(null);
  const [personType, setPersonType] = useState<OwnerPersonType>('NATURAL');
  const [liveRequisitos, setLiveRequisitos] = useState<Requisito[] | null>(
    null,
  );

  useEffect(() => {
    void fallbackUseCase.execute().then(setFallbackData);
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiRequirementsUseCase
      .execute(personType)
      .then((list) => {
        if (!cancelled && list.length > 0) {
          setLiveRequisitos(list.map(mapRequirementDtoToUi));
        }
      })
      .catch(() => {
        if (!cancelled) setLiveRequisitos(null);
      });
    return () => {
      cancelled = true;
    };
  }, [personType]);

  if (!fallbackData) {
    return (
      <PageLayout>
        <div
          style={{
            padding: '3rem',
            textAlign: 'center',
            color: 'var(--text-muted)',
          }}
        >
          Cargando...
        </div>
      </PageLayout>
    );
  }

  const displayedRequisitos = liveRequisitos ?? fallbackData.requisitos;
  const formCost = personType === 'JURIDICA' ? 5 : 3;

  return (
    <PageLayout>
      <div
        style={
          {
            height: '100%',
            '--tp-color': COLOR,
            '--tp-accent-bg': `${COLOR}14`,
          } as React.CSSProperties
        }
      >
        <div className="tp-scroll-layout">
          {/* ══ LEFT ══ */}
          <div className="tp-scroll-layout__left">
            <div className="tp-scroll-layout__sticky">
              <div>
                <h1
                  style={{
                    margin: 0,
                    fontSize: '1.1rem',
                    fontWeight: 800,
                    color: 'var(--text-main)',
                    lineHeight: 1.25,
                  }}
                >
                  Cambio de Titular / Propietario
                </h1>
                <span
                  style={{ color: 'var(--text-secondary)', fontSize: '0.78rem' }}
                >
                  Trámite 3 (CAMBIO_TITULAR) — Gestión integral de titularidad
                  de acometidas
                </span>
              </div>

              <div
                className="tp-hero"
                style={{ borderColor: `${COLOR}30`, padding: '0.875rem 1.1rem' }}
              >
                <div
                  className="tp-hero__icon"
                  style={{
                    background: `${COLOR}20`,
                    color: COLOR,
                    width: 40,
                    height: 40,
                  }}
                >
                  <Users size={19} />
                </div>
                <div className="tp-hero__text">
                  <h2 className="tp-hero__title" style={{ fontSize: '0.9rem' }}>
                    {fallbackData.nombre}
                  </h2>
                  <p className="tp-hero__desc" style={{ fontSize: '0.75rem' }}>
                    {fallbackData.descripcion}
                  </p>
                </div>
                <div className="tp-hero__badges">
                  <span
                    className="tp-badge tp-badge--accent"
                    style={{ fontSize: '0.68rem' }}
                  >
                    <Clock size={10} /> {fallbackData.tiempoEstimadoDias}d
                  </span>
                  <span
                    className="tp-badge tp-badge--accent"
                    style={{ fontSize: '0.68rem' }}
                  >
                    <DollarSign size={10} /> ${formCost}.00
                  </span>
                </div>
              </div>

              <div className="op-tabs">
                <button
                  type="button"
                  className={`op-tab ${personType === 'NATURAL' ? 'is-active' : ''}`}
                  onClick={() => setPersonType('NATURAL')}
                >
                  Persona Natural ($3.00)
                </button>
                <button
                  type="button"
                  className={`op-tab ${personType === 'JURIDICA' ? 'is-active' : ''}`}
                  onClick={() => setPersonType('JURIDICA')}
                >
                  Persona Jurídica ($5.00)
                </button>
              </div>
            </div>

            <div className="tp-scroll-layout__body">
              <div className="tp-card">
                <div className="tp-card__header">
                  <div
                    className="tp-card__header-icon"
                    style={{ background: `${COLOR}20`, color: COLOR }}
                  >
                    <FileText size={13} />
                  </div>
                  <h3 className="tp-card__title" style={{ fontSize: '0.78rem' }}>
                    Requisitos Oficiales ({displayedRequisitos.length})
                  </h3>
                </div>
                <div className="tp-card__body">
                  <TramiteRequisitosList requisitos={displayedRequisitos} />
                </div>
              </div>
            </div>
          </div>

          {/* ══ RIGHT ══ */}
          <div className="tp-scroll-layout__right">
            <div className="tp-card">
              <div className="tp-card__header">
                <div
                  className="tp-card__header-icon"
                  style={{ background: `${COLOR}20`, color: COLOR }}
                >
                  <AlertCircle size={13} />
                </div>
                <h3 className="tp-card__title" style={{ fontSize: '0.78rem' }}>
                  Accesos Operativos
                </h3>
              </div>
              <div
                className="tp-card__body op-stack"
                style={{ padding: '0.875rem 1rem' }}
              >
                <div className="tp-info-list">
                  {[
                    {
                      icon: <Clock size={13} />,
                      label: 'Tiempo estimado',
                      value: `${fallbackData.tiempoEstimadoDias} días hábiles`,
                    },
                    {
                      icon: <DollarSign size={13} />,
                      label: 'Formulario valorado',
                      value: `$${formCost}.00 USD`,
                      colored: true,
                    },
                    {
                      icon: <FileText size={13} />,
                      label: 'Total requisitos',
                      value: `${displayedRequisitos.length} ítems`,
                    },
                  ].map(({ icon, label, value, colored }) => (
                    <div key={label} className="tp-info-item">
                      <div
                        className="tp-info-item__icon"
                        style={{ width: 26, height: 26 }}
                      >
                        {icon}
                      </div>
                      <div className="tp-info-item__body">
                        <span
                          className="tp-info-item__label"
                          style={{ fontSize: '0.65rem' }}
                        >
                          {label}
                        </span>
                        <span
                          className="tp-info-item__value"
                          style={{
                            fontSize: '0.82rem',
                            ...(colored ? { color: COLOR } : {}),
                          }}
                        >
                          {value}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <Button
                  size="sm"
                  variant="primary"
                  fullWidth
                  onClick={() => navigate('/owner-process/new')}
                  leftIcon={<FilePlus2 size={14} />}
                >
                  Nueva Solicitud de Cambio
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  fullWidth
                  onClick={() => navigate('/owner-process/list')}
                  leftIcon={<List size={14} />}
                >
                  Gestionar Solicitudes
                </Button>
                <Button
                  size="sm"
                  variant="subtle"
                  color="amber"
                  fullWidth
                  onClick={() => navigate('/owner-process/direct-change')}
                  leftIcon={<Zap size={14} />}
                >
                  Cambio Directo (Ventanilla)
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  fullWidth
                  onClick={() => navigate('/owner-process/kardex')}
                  leftIcon={<History size={14} />}
                >
                  Consultar Kardex Histórico
                </Button>
              </div>
            </div>
            <div className="tp-support-small">
              <SupportContactCard />
            </div>
          </div>
        </div>
      </div>
    </PageLayout>
  );
};
