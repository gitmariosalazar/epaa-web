import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import { Button } from '@/shared/presentation/components/Button/Button';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';
import { SupportContactCard } from '@/modules/tramites/presentation/components/SupportContactCard';
import {
  Accessibility,
  AlertCircle,
  Award,
  Clock,
  DollarSign,
  FilePlus2,
  FileText,
  Heart,
  List as ListIcon,
  Zap,
} from 'lucide-react';
import type {
  BenefitRequirementResponseDto,
  BenefitType,
} from '../../domain/dto/benefit-process.dto';
import { useBenefitProcessContext } from '../context/BenefitProcessContext';
import { BENEFIT_TYPE_CONFIG } from '../config/benefitProcessConfig';
import '@/shared/presentation/components/TramiteRequisitosList/TramiteProcedurePage.css';
import '../styles/BenefitProcess.css';
import '../styles/BenefitRequirementsPage.css';

interface BenefitRequirementsPageProps {
  initialType?: BenefitType;
}

const BENEFIT_TABS: readonly BenefitType[] = ['TERCERA_EDAD', 'DISCAPACIDAD'];

/**
 * BenefitRequirementsPage (SRP)
 * Página unificada de requisitos de Beneficios Sociales (Tercera Edad y Discapacidad)
 * alimentada dinámicamente desde PostgreSQL vía `GetBenefitRequirementsUseCase`.
 */
export const BenefitRequirementsPage: React.FC<
  BenefitRequirementsPageProps
> = ({ initialType }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { getRequirementsUseCase } = useBenefitProcessContext();

  const resolvedInitialType = useMemo<BenefitType>(() => {
    if (initialType) return initialType;
    if (location.pathname.includes('discapacidad')) return 'DISCAPACIDAD';
    return 'TERCERA_EDAD';
  }, [initialType, location.pathname]);

  const [activeType, setActiveType] =
    useState<BenefitType>(resolvedInitialType);
  const [allRequirements, setAllRequirements] = useState<
    BenefitRequirementResponseDto[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setActiveType(resolvedInitialType);
  }, [resolvedInitialType]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    getRequirementsUseCase
      .execute()
      .then((list) => {
        if (active) setAllRequirements(list);
      })
      .catch(() => {
        if (active) setAllRequirements([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getRequirementsUseCase]);

  const activeCfg = BENEFIT_TYPE_CONFIG[activeType];
  const requirements = useMemo(
    () => allRequirements.filter((r) => r.benefitType === activeType),
    [allRequirements, activeType],
  );

  const totalCost = useMemo(() => {
    const sum = requirements.reduce((acc, r) => acc + Number(r.cost || 0), 0);
    return sum > 0 ? sum : activeCfg.costUsd;
  }, [requirements, activeCfg.costUsd]);

  return (
    <PageLayout>
      <div
        className={`bp-req-page ${activeType === 'DISCAPACIDAD'
            ? 'bp-req-page--discapacidad'
            : 'bp-req-page--tercera-edad'
          }`}
      >
        <div className="tp-scroll-layout">
          {/* ══ LEFT: sticky header + tabs + scrollable requirements ══ */}
          <div className="tp-scroll-layout__left">
            <div className="tp-scroll-layout__sticky">
              <div>
                <h1 className="bp-req-page__heading">
                  Beneficios y Descuentos Sociales
                </h1>
                <span className="bp-req-page__subheading">
                  Tercera Edad (Trámite 5) y Personas con Discapacidad (Trámite
                  6) · Un solo proceso unificado
                </span>
              </div>

              <div className="tp-hero bp-req-page__hero">
                <div className="tp-hero__icon bp-req-page__hero-icon">
                  {activeType === 'DISCAPACIDAD' ? (
                    <Accessibility size={19} />
                  ) : (
                    <Heart size={19} />
                  )}
                </div>
                <div className="tp-hero__text">
                  <h2 className="tp-hero__title bp-req-page__hero-title">
                    {activeCfg.label}
                  </h2>
                  <p className="tp-hero__desc bp-req-page__hero-desc">
                    {activeCfg.lawReference}
                  </p>
                </div>
                <div className="tp-hero__badges">
                  <span className="tp-badge tp-badge--accent bp-req-page__badge">
                    <Clock size={10} /> 3d
                  </span>
                  <span className="tp-badge tp-badge--accent bp-req-page__badge">
                    <DollarSign size={10} /> ${totalCost.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Tabs Tercera Edad / Discapacidad */}
              <div className="tp-tabs bp-req-page__tabs">
                {BENEFIT_TABS.map((typeKey) => {
                  const cfg = BENEFIT_TYPE_CONFIG[typeKey];
                  const isActive = typeKey === activeType;
                  return (
                    <button
                      key={typeKey}
                      type="button"
                      className={`tp-tab bp-req-page__tab${isActive ? ' tp-tab--active' : ''}`}
                      onClick={() => setActiveType(typeKey)}
                    >
                      {typeKey === 'DISCAPACIDAD' ? (
                        <Accessibility size={13} />
                      ) : (
                        <Heart size={13} />
                      )}
                      {cfg.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="tp-scroll-layout__body">
              <div className="tp-card">
                <div className="tp-card__header">
                  <div className="tp-card__header-icon bp-req-page__card-header-icon">
                    <FileText size={13} />
                  </div>
                  <h3 className="tp-card__title bp-req-page__card-title">
                    Requisitos Oficiales ({requirements.length})
                  </h3>
                </div>
                <div className="tp-card__body">
                  {isLoading ? (
                    <div className="bp-empty-box">
                      <CircularProgress />
                    </div>
                  ) : requirements.length === 0 ? (
                    <div className="bp-empty-box">
                      No se encontraron requisitos configurados para esta
                      modalidad.
                    </div>
                  ) : (
                    <div className="bp-doc-list">
                      {requirements.map((req, index) => (
                        <div key={req.requirementId} className="bp-doc-row">
                          <div className="bp-doc-row__info">
                            <div className="bp-doc-row__title">
                              <span>
                                {index + 1}. {req.documentTypeName}
                              </span>
                              {req.isMandatory && (
                                <span className="bp-pill bp-pill--mandatory">
                                  Obligatorio
                                </span>
                              )}
                              {req.cost > 0 && (
                                <span className="bp-pill bp-req-page__cost-pill">
                                  ${req.cost.toFixed(2)} USD
                                </span>
                              )}
                            </div>
                            <span className="bp-doc-row__sub">
                              {req.description}
                              {req.note ? ` · ${req.note}` : ''}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ══ RIGHT: sticky summary + actions + support ══ */}
          <div className="tp-scroll-layout__right">
            <div className="tp-card">
              <div className="tp-card__header">
                <div className="tp-card__header-icon bp-req-page__card-header-icon">
                  <AlertCircle size={13} />
                </div>
                <h3 className="tp-card__title bp-req-page__card-title">
                  Resumen y Accesos
                </h3>
              </div>
              <div className="tp-card__body bp-req-page__summary-body">
                <div className="tp-info-list">
                  {[
                    {
                      icon: <Clock size={13} />,
                      label: 'Tiempo estimado',
                      value: '3 días hábiles',
                      colored: false,
                    },
                    {
                      icon: <DollarSign size={13} />,
                      label: 'Costo del formulario',
                      value: `$${totalCost.toFixed(2)} USD`,
                      colored: true,
                    },
                    {
                      icon: <FileText size={13} />,
                      label: 'Total requisitos',
                      value: `${requirements.length} ítems`,
                      colored: false,
                    },
                  ].map(({ icon, label, value, colored }) => (
                    <div key={label} className="tp-info-item">
                      <div className="tp-info-item__icon bp-req-page__info-icon">
                        {icon}
                      </div>
                      <div className="tp-info-item__body">
                        <span className="tp-info-item__label bp-req-page__info-label">
                          {label}
                        </span>
                        <span
                          className={`tp-info-item__value bp-req-page__info-value${colored ? ' bp-req-page__info-value--accent' : ''
                            }`}
                        >
                          {value}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bp-req-page__actions">
                  <Button
                    size="xs"
                    variant="primary"
                    onClick={() =>
                      navigate(`/benefit-process/new?type=${activeType}`)
                    }
                    leftIcon={<FilePlus2 size={14} />}
                  >
                    Nueva Solicitud ({activeCfg.shortLabel})
                  </Button>
                  <Button
                    size="xs"
                    variant="dashed"
                    onClick={() => navigate('/benefit-process/list')}
                    leftIcon={<ListIcon size={14} />}
                  >
                    Ver Todas las Solicitudes
                  </Button>
                  <Button
                    size="xs"
                    variant="dashed"
                    onClick={() => navigate('/benefit-process/direct')}
                    leftIcon={<Zap size={14} />}
                  >
                    Aplicación Directa
                  </Button>
                  <Button
                    size="xs"
                    variant="dashed"
                    onClick={() => navigate('/benefit-process/records')}
                    leftIcon={<Award size={14} />}
                  >
                    Padrón de Beneficios
                  </Button>
                </div>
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
