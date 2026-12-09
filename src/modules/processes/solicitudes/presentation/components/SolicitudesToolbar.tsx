/**
 * SolicitudesToolbar — SRP: renders the search, filter, and action toolbar.
 *
 * DIP: receives all state and callbacks as props — no direct context reads.
 * OCP: to add a new filter, extend the props without modifying other components.
 */
import React from 'react';
import { Search, RefreshCw, SlidersHorizontal, X } from 'lucide-react';
import { MdAssignmentAdd } from 'react-icons/md';
import { Select } from '@/shared/presentation/components/Input/Select';
import { Input } from '@/shared/presentation/components/Input/Input';
import { Button } from '@/shared/presentation/components/Button/Button';

interface ToolbarProps {
  search: string;
  onSearchChange: (v: string) => void;
  filterBy: string;
  onFilterByChange: (v: string) => void;
  event: string;
  onEventChange: (v: string) => void;
  sortBy: string;
  onSortByChange: (v: string) => void;
  totalCount: number;
  filteredCount: number;
  onRefresh: () => void;
  onNuevaSolicitud: () => void;
  activeFilter?: string;
}

export const SolicitudesToolbar: React.FC<ToolbarProps> = ({
  search,
  onSearchChange,
  filterBy,
  onFilterByChange,
  event,
  onEventChange,
  sortBy,
  onSortByChange,
  totalCount,
  filteredCount,
  onRefresh,
  onNuevaSolicitud,
  activeFilter
}) => {
  const hasFilters = search || event || filterBy;

  return (
    <div className="sol-toolbar">
      {/* Search */}
      <div className="sol-toolbar__search">
        <Input
          type="text"
          placeholder="Buscar por N° solicitud, dirección, cédula..."
          value={search}
          size='small'
          onChange={(e) => onSearchChange(e.target.value)}
          id="sol-search-input"
          leftIcon={<Search size={15} />}
        />
      </div>

      <div className="sol-toolbar__divider" />

      {/* Filter by field */}
      <Select
        size="small"
        value={filterBy}
        onChange={(e) => onFilterByChange(e.target.value)}
        title="Filtrar por campo"
        aria-label="Filtrar por"
        width={150}
      >
        <option value="">Todos los campos</option>
        <option value="codigo">Código</option>
        <option value="direccion">Dirección</option>
      </Select>

      {/* Status filter */}
      {!activeFilter && (
        <Select
          size="small"
          value={event}
          onChange={(e) => onEventChange(e.target.value)}
          title="Filtrar por estado"
          aria-label="Estado"
          width={160}
        >
          <option value="">Todos los estados</option>
          <option value="en_proceso">En Proceso</option>
          <option value="aprobada">Aprobadas</option>
          <option value="rechazada">Rechazadas</option>
          <option value="completada">Completadas</option>
        </Select>
      )}

      {/* Sort by */}
      <Select
        size="small"
        value={sortBy}
        onChange={(e) => onSortByChange(e.target.value)}
        title="Ordenar por"
        aria-label="Ordenar"
        width={140}
      >
        <option value="fecha_desc">Más recientes</option>
        <option value="fecha_asc">Más antiguos</option>
        <option value="estado">Estado</option>
        <option value="numero">N° Solicitud</option>
      </Select>

      {/* Clear filters */}
      {hasFilters && (
        <button
          className="sol-toolbar__btn"
          onClick={() => {
            onSearchChange('');
            onFilterByChange('');
            onEventChange('');
          }}
          title="Limpiar filtros"
        >
          <X size={13} /> Limpiar
        </button>
      )}

      <div className="sol-toolbar__divider" />

      {/* Refresh */}
      <button
        className="sol-toolbar__btn"
        onClick={onRefresh}
        id="btn-refrescar-solicitudes"
        title="Actualizar"
      >
        <RefreshCw size={14} /> Actualizar
      </button>

      {/* Nueva solicitud */}
      <Button
        size='xs'
        color='amber'
        variant='dashed'
        onClick={onNuevaSolicitud}
        id="btn-nueva-solicitud"
      >
        <MdAssignmentAdd size={16} /> Nueva Solicitud
      </Button>

      {/* Count */}
      <span className="sol-toolbar__count">
        <SlidersHorizontal size={12} style={{ display: 'inline', marginRight: 4 }} />
        {filteredCount} {filteredCount !== totalCount ? `/ ${totalCount}` : ''} resultado{filteredCount !== 1 ? 's' : ''}
      </span>
    </div>
  );
};
