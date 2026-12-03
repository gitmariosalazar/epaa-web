import React from 'react';
import { MapPin } from 'lucide-react';
import { ConnectionStateChip } from '@/shared/presentation/components/chip/ConnectionStateChip';
import type { ConnectionAndPropertyResponse } from '@/modules/connections/service-connections/domain/models/Connection';

export interface IncidentConnectionsTableProps {
  connections: ConnectionAndPropertyResponse[];
  selectedId: string | null;
  onSelect: (conn: ConnectionAndPropertyResponse) => void;
}

/**
 * IncidentConnectionsTable
 *
 * SOLID Principles:
 * - SRP: Exclusively renders the selectable table of found connections.
 * - OCP: Displays connection attributes cleanly; can be styled/extended independently.
 * - ISP: Only requires the list of connections, selected ID, and select callback.
 */
export const IncidentConnectionsTable: React.FC<
  IncidentConnectionsTableProps
> = ({ connections, selectedId, onSelect }) => {
  if (connections.length === 0) return null;

  return (
    <div className="wo-connections-table-wrapper">
      <div className="wo-connections-table-header">
        <MapPin size={16} />
        <span>
          Acometidas encontradas ({connections.length}) — Seleccione una
        </span>
      </div>
      <div className="wo-connections-table-scroll">
        <table className="wo-connections-table">
          <thead>
            <tr>
              <th style={{ width: '40px' }}></th>
              <th>Clave Catastral</th>
              <th>Dirección</th>
              <th>Medidor</th>
              <th>Tarifa</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {connections.map((conn) => {
              const isSelected = conn.connectionId === selectedId;
              const meter =
                conn.connectionMeterNumberCurrent ||
                conn.connectionMeterNumber ||
                conn.connectionMeterNumberPreview ||
                '—';

              return (
                <tr
                  key={conn.connectionId}
                  className={`wo-connections-table-row ${
                    isSelected ? 'wo-connections-table-row--selected' : ''
                  }`}
                  onClick={() => onSelect(conn)}
                >
                  <td>
                    <div
                      className={`wo-radio ${
                        isSelected ? 'wo-radio--active' : ''
                      }`}
                    >
                      {isSelected && <div className="wo-radio-dot" />}
                    </div>
                  </td>
                  <td className="wo-connections-cell--key">
                    {conn.connectionCadastralKey || '—'}
                  </td>
                  <td>{conn.connectionAddress || '—'}</td>
                  <td>{meter}</td>
                  <td>{conn.connectionRateName || '—'}</td>
                  <td>
                    {conn.connectionStatus ? (
                      <ConnectionStateChip
                        statusName={conn.connectionStatus}
                        size="sm"
                        variant="soft"
                      />
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
