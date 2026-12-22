import React, { useMemo, useState } from 'react';
import { Home, MapPin, Search, ShieldAlert } from 'lucide-react';
import { Modal } from '@/shared/presentation/components/Modal/Modal';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import type {
  AffectedConnectionGeoJsonFeature,
  ValveAffectedConnectionsSummary
} from '../../../domain/models/HydraulicGis';

const PAGE_SIZE = 100;

export interface ValveAffectedConnectionsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly connections: readonly AffectedConnectionGeoJsonFeature[];
  readonly summary: ValveAffectedConnectionsSummary | null;
  readonly loading: boolean;
  readonly onSelectConnection: (
    connection: AffectedConnectionGeoJsonFeature
  ) => void;
}

export const ValveAffectedConnectionsModal: React.FC<
  ValveAffectedConnectionsModalProps
> = ({
  isOpen,
  onClose,
  connections,
  summary,
  loading,
  onSelectConnection
}) => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);

  const filteredConnections = useMemo<
    readonly AffectedConnectionGeoJsonFeature[]
  >(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return connections;

    return connections.filter((conn) => {
      const p = conn.properties;
      return (
        p.cadastralKey.toLowerCase().includes(query) ||
        p.connectionId.toLowerCase().includes(query) ||
        (p.meterNumber ?? '').toLowerCase().includes(query) ||
        (p.address ?? '').toLowerCase().includes(query) ||
        p.zoneCode.toLowerCase().includes(query) ||
        p.sector.toLowerCase().includes(query) ||
        (p.suppliedByTank ?? '').toLowerCase().includes(query) ||
        p.closedValveCodes.some((code) => code.toLowerCase().includes(query))
      );
    });
  }, [connections, searchTerm]);

  const visibleConnections = useMemo(
    () => filteredConnections.slice(0, visibleLimit),
    [filteredConnections, visibleLimit]
  );

  const hasMore = filteredConnections.length > visibleLimit;

  const handleClose = () => {
    setSearchTerm('');
    setVisibleLimit(PAGE_SIZE);
    onClose();
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setVisibleLimit(PAGE_SIZE);
  };

  const handleSelect = (connection: AffectedConnectionGeoJsonFeature) => {
    onSelectConnection(connection);
    handleClose();
  };

  const valvesLabel = summary?.matchedValveCodes.join(', ') || '';
  const peopleLabel =
    summary && summary.estimatedAffectedPeople > 0
      ? ` · ~${summary.estimatedAffectedPeople} hab. estimados`
      : '';

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldAlert size={20} color="#ef4444" />
          <span>Acometidas Afectadas por Cierre de Válvulas</span>
        </div>
      }
      description={
        summary
          ? `Válvulas cerradas: ${valvesLabel} — ${summary.totalAffectedConnections} acometidas en ${summary.affectedZoneCodes.length} zona(s)${peopleLabel}`
          : 'Listado de acometidas domiciliarias dentro de las zonas afectadas por el corte simulado.'
      }
      size="xxl"
      height="95vh"
      maxHeight="95vh"
      footer={
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            gap: '0.75rem'
          }}
        >
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Mostrando {visibleConnections.length} de{' '}
            {filteredConnections.length} acometidas
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {hasMore && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
              >
                Cargar más (
                {Math.min(PAGE_SIZE, filteredConnections.length - visibleLimit)})
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleClose}>
              Cerrar
            </Button>
          </div>
        </div>
      }
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
          height: '100%',
          minHeight: 0,
          boxSizing: 'border-box',
          padding: '0.35rem'
        }}
      >
        <Input
          placeholder="Buscar por clave catastral, medidor, dirección, zona o válvula..."
          value={searchTerm}
          onChange={(e) => handleSearchChange(e.target.value)}
          leftIcon={<Search size={16} />}
          size="small"
          width="100%"
        />

        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            background: 'var(--surface)'
          }}
        >
          {loading ? (
            <div
              style={{
                padding: '2.5rem 1rem',
                textAlign: 'center',
                color: 'var(--text-secondary)',
                fontSize: '0.9rem'
              }}
            >
              Consultando acometidas afectadas en PostGIS...
            </div>
          ) : visibleConnections.length === 0 ? (
            <div
              style={{
                padding: '2.5rem 1rem',
                textAlign: 'center',
                color: 'var(--text-secondary)',
                fontSize: '0.9rem'
              }}
            >
              {searchTerm.trim()
                ? `No se encontraron acometidas con el criterio "${searchTerm}".`
                : 'No se registran acometidas geolocalizadas activas dentro de las zonas afectadas.'}
            </div>
          ) : (
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '0.84rem',
                textAlign: 'left'
              }}
            >
              <thead>
                <tr
                  style={{
                    backgroundColor: 'var(--background)',
                    borderBottom: '1px solid var(--border-color)',
                    color: 'var(--text-secondary)',
                    fontWeight: 600,
                    position: 'sticky',
                    top: 0,
                    zIndex: 2
                  }}
                >
                  <th style={{ padding: '10px 12px', width: '42px' }}>#</th>
                  <th style={{ padding: '10px 12px' }}>Clave Catastral</th>
                  <th style={{ padding: '10px 12px' }}>Medidor / Dirección</th>
                  <th style={{ padding: '10px 12px' }}>Zona / Válvula</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>
                    Acción
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleConnections.map((conn, index) => {
                  const p = conn.properties;
                  return (
                    <tr
                      key={conn.id ?? `${p.connectionId}_${index}`}
                      style={{
                        borderBottom: '1px solid var(--border-color)',
                        transition: 'background 0.15s ease'
                      }}
                    >
                      <td
                        style={{
                          padding: '9px 12px',
                          color: 'var(--text-secondary)'
                        }}
                      >
                        {index + 1}
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <Home size={14} color="#f97316" />
                          <span
                            style={{
                              fontFamily: 'monospace',
                              fontWeight: 700,
                              color: 'var(--text-primary)'
                            }}
                          >
                            {p.cadastralKey}
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.8rem' }}>
                          {p.meterNumber ? `Med: ${p.meterNumber}` : 'Sin medidor'}
                        </div>
                        {p.address && (
                          <div
                            style={{
                              fontSize: '0.75rem',
                              color: 'var(--text-secondary)',
                              maxWidth: '240px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}
                            title={p.address}
                          >
                            {p.address}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '9px 12px' }}>
                        <div
                          style={{
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            color: '#ef4444',
                            fontSize: '0.78rem'
                          }}
                        >
                          {p.zoneCode} · {p.closedValveCodes.join(', ')}
                        </div>
                        <div
                          style={{
                            fontSize: '0.74rem',
                            color: 'var(--text-secondary)'
                          }}
                        >
                          {p.sector}
                          {p.suppliedByTank ? ` · ${p.suppliedByTank}` : ''}
                        </div>
                      </td>
                      <td style={{ padding: '9px 12px', textAlign: 'right' }}>
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<MapPin size={13} />}
                          onClick={() => handleSelect(conn)}
                          title="Ubicar y enfocar esta acometida en el mapa"
                          style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                        >
                          Ubicar
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Modal>
  );
};
