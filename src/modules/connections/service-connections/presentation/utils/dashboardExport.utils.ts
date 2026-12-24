import * as XLSX from 'xlsx';
import type {
  DashboardAdvanceResponse,
  DashboardUpdatedRecordItem
} from '../../domain/models/DashboardStats';

export function exportAdvanceDashboardToExcel(
  data: DashboardAdvanceResponse
): void {
  const workbook = XLSX.utils.book_new();
  const filter = data.avancePorFecha.filtro;

  const summaryRows = [
    { Metrica: 'Fecha Referencia', Valor: filter.fechaReferencia },
    { Metrica: 'Rango Inicio', Valor: filter.fechaInicio },
    { Metrica: 'Rango Fin', Valor: filter.fechaFin },
    {
      Metrica: 'Sector Filtrado',
      Valor: filter.sector !== null ? `Sector ${filter.sector}` : 'Todos'
    },
    {
      Metrica: 'Zona Filtrada',
      Valor: filter.zonaId !== null ? `Zona ${filter.zonaId}` : 'Todas'
    },
    { Metrica: 'Total Acometidas', Valor: data.resumen.total_universo },
    {
      Metrica: 'Progreso Consolidado (%)',
      Valor: data.resumen.pct_progreso_total
    },
    {
      Metrica: 'Actualizaciones en Fecha',
      Valor: data.resumen.actualizaciones_hoy
    },
    {
      Metrica: 'Actualizaciones en Rango',
      Valor:
        data.resumen.actualizaciones_en_rango ??
        data.resumen.actualizaciones_hoy
    },
    {
      Metrica: 'Con Fachada',
      Valor: data.coberturaFachadas.con_fachada
    },
    {
      Metrica: 'Sin Fachada',
      Valor: data.coberturaFachadas.sin_fachada
    },
    {
      Metrica: 'Cobertura Fachadas (%)',
      Valor: data.coberturaFachadas.porcentaje_fachada
    },
    {
      Metrica: 'Medidores Actualizados',
      Valor: data.actualizacionMedidores.actualizados
    },
    {
      Metrica: 'Medidores Actualizados en Fecha',
      Valor: data.actualizacionMedidores.actualizados_en_fecha
    },
    {
      Metrica: 'Medidores Actualizados en Rango',
      Valor:
        data.actualizacionMedidores.actualizados_en_rango ??
        data.avancePorFecha.enRango.medidoresActualizados
    },
    {
      Metrica: 'Con Ubicacion Ruta',
      Valor: data.coberturaUbicacionRuta.con_ubicacion_ruta
    }
  ];
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(summaryRows),
    'Resumen'
  );

  const tableRows = [
    {
      Tabla: 'Acometida',
      Universo: data.avancePorFecha.porTabla.acometida.total,
      ActualizadosEnFecha:
        data.avancePorFecha.porTabla.acometida.actualizadosEnFecha,
      NuevosEnFecha: data.avancePorFecha.porTabla.acometida.nuevosEnFecha,
      ModificadosEnFecha:
        data.avancePorFecha.porTabla.acometida.modificadosEnFecha,
      ActualizadosEnRango:
        data.avancePorFecha.porTabla.acometida.actualizadosEnRango,
      UltimaActualizacion:
        data.avancePorFecha.porTabla.acometida.ultimaActualizacion ?? ''
    },
    {
      Tabla: 'Ciudadano',
      Universo: data.avancePorFecha.porTabla.ciudadano.total,
      ActualizadosEnFecha:
        data.avancePorFecha.porTabla.ciudadano.actualizadosEnFecha,
      NuevosEnFecha: data.avancePorFecha.porTabla.ciudadano.nuevosEnFecha,
      ModificadosEnFecha:
        data.avancePorFecha.porTabla.ciudadano.modificadosEnFecha,
      ActualizadosEnRango:
        data.avancePorFecha.porTabla.ciudadano.actualizadosEnRango,
      UltimaActualizacion:
        data.avancePorFecha.porTabla.ciudadano.ultimaActualizacion ?? ''
    },
    {
      Tabla: 'Empresa',
      Universo: data.avancePorFecha.porTabla.empresa.total,
      ActualizadosEnFecha:
        data.avancePorFecha.porTabla.empresa.actualizadosEnFecha,
      NuevosEnFecha: data.avancePorFecha.porTabla.empresa.nuevosEnFecha,
      ModificadosEnFecha:
        data.avancePorFecha.porTabla.empresa.modificadosEnFecha,
      ActualizadosEnRango:
        data.avancePorFecha.porTabla.empresa.actualizadosEnRango,
      UltimaActualizacion:
        data.avancePorFecha.porTabla.empresa.ultimaActualizacion ?? ''
    },
    {
      Tabla: 'Predio',
      Universo: data.avancePorFecha.porTabla.predio.total,
      ActualizadosEnFecha:
        data.avancePorFecha.porTabla.predio.actualizadosEnFecha,
      NuevosEnFecha: data.avancePorFecha.porTabla.predio.nuevosEnFecha,
      ModificadosEnFecha:
        data.avancePorFecha.porTabla.predio.modificadosEnFecha,
      ActualizadosEnRango:
        data.avancePorFecha.porTabla.predio.actualizadosEnRango,
      UltimaActualizacion:
        data.avancePorFecha.porTabla.predio.ultimaActualizacion ?? ''
    }
  ];
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(tableRows),
    'AvancePorTabla'
  );

  if (data.avancePorFecha.serieDiaria.length > 0) {
    const dailyRows = data.avancePorFecha.serieDiaria.map((row) => ({
      Fecha: row.fecha,
      Acometidas: row.acometidas,
      Ciudadanos: row.ciudadanos,
      Empresas: row.empresas,
      Predios: row.predios,
      MedidoresActualizados: row.medidoresActualizados,
      ConFachada: row.conFachada,
      Total: row.total
    }));
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(dailyRows),
      'SerieDiaria'
    );
  }

  if (data.porSectores.length > 0) {
    const sectorRows = data.porSectores.map((s) => ({
      Sector: s.sector,
      Total: s.total,
      Actualizadas: s.totalActualizadas,
      Pendientes: s.pendientes,
      ProgresoPct: s.porcentaje,
      ConFachada: s.conFachada,
      SinFachada: s.sinFachada,
      FachadaPct: s.porcentajeFachada,
      MedidoresActualizados: s.medidoresActualizados,
      ConUbicacionRuta: s.conUbicacionRuta,
      ActualizadasEnFecha: s.actualizadasEnFecha,
      ActualizadasEnRango: s.actualizadasEnRango ?? s.actualizadasEnFecha,
      SinGPS: s.sinGeolocalizacion,
      SinPredio: s.sinPredio,
      SinCliente: s.sinCliente
    }));
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(sectorRows),
      'PorSectores'
    );
  }

  const filename = `avance-acometidas-${filter.fechaInicio}_${filter.fechaFin}.xlsx`;
  XLSX.writeFile(workbook, filename);
}

export function exportUpdatedRecordsToExcel(
  items: DashboardUpdatedRecordItem[],
  label: string
): void {
  const workbook = XLSX.utils.book_new();
  const rows = items.map((item) => ({
    Entidad: item.entity.toUpperCase(),
    Operacion: item.operationType,
    ID: item.recordId,
    ClaveCatastral: item.cadastralKey ?? '',
    ClienteID: item.clientId ?? '',
    NombreORazonSocial: item.displayName,
    Direccion: item.address ?? '',
    Sector: item.sector ?? '',
    Zona: item.zoneId ?? '',
    Medidor: item.meterNumber ?? '',
    TieneFachada:
      item.hasFacade === null ? '' : item.hasFacade ? 'SI' : 'NO',
    MedidorActualizado:
      item.meterUpdated === null ? '' : item.meterUpdated ? 'SI' : 'NO',
    UbicacionRuta:
      item.hasRouteLocation === null
        ? ''
        : item.hasRouteLocation
          ? 'SI'
          : 'NO',
    ActualizadoEn: new Date(item.updatedAt).toLocaleString('es-EC')
  }));

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(rows),
    'RegistrosActualizados'
  );
  XLSX.writeFile(workbook, `registros-actualizados-${label}.xlsx`);
}
