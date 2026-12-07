import type { InspectionReportResponse } from '@/modules/processes/solicitudes/domain/dto/WorkOrderReportResponse';
import {
  normalizeReportServiceType,
  ROAD_SURFACE_TYPE_LABELS,
  SEWER_COLLECTOR_MATERIAL_LABELS,
  SEWER_SYSTEM_TYPE_LABELS,
  WATER_MAIN_MATERIAL_LABELS
} from '@/modules/processes/solicitudes/domain/enums/ReportServiceEnums';
import type {
  ClientResponse,
  CompanyResponse,
  RequestDetailByClientResponse
} from '@/modules/processes/solicitudes/domain/models/Solicitud';
import logoEpaa from '@/assets/images/epaa.png';
import React from 'react';
import { Document, Page, Text, View, Image } from '@react-pdf/renderer';
import { colors, styles } from './stylesDetailWorkOrderTemplate';

interface Props {
  inspectionReport: InspectionReportResponse;
  requestByClient: RequestDetailByClientResponse;
}

const formatCurrency = (value: number | null | undefined): string =>
  `$ ${Number(value ?? 0).toFixed(2)}`;

export const InspectionReportDocument: React.FC<Props> = ({
  inspectionReport,
  requestByClient
}) => {
  const dateStr = new Date().toLocaleDateString('es-EC', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const reqDate = inspectionReport.createdAt
    ? new Date(inspectionReport.createdAt)
    : new Date();
  const day = reqDate.getDate().toString().padStart(2, '0');
  const month = (reqDate.getMonth() + 1).toString().padStart(2, '0');
  const year = reqDate.getFullYear().toString();

  const reqNumber = inspectionReport.request?.requestNumber || 'S/N';
  const materials = inspectionReport.workOrder?.materials || [];
  const workers = inspectionReport.workOrder?.workers || [];
  const totalMaterials = materials.reduce(
    (acc, m) => acc + Number(m.subtotal || 0),
    0
  );

  const serviceType =
    inspectionReport.serviceType ??
    normalizeReportServiceType(inspectionReport.request?.connectionType) ??
    'AGUA_POTABLE';
  const isWater = serviceType === 'AGUA_POTABLE';
  const isSewer = serviceType === 'ALCANTARILLADO';

  const water = inspectionReport.waterDetail ?? null;
  const sewer = inspectionReport.sewerDetail ?? null;
  const roadSurfaceLabel = inspectionReport.roadSurfaceType
    ? ROAD_SURFACE_TYPE_LABELS[inspectionReport.roadSurfaceType]
    : '—';
  const streetCrossingLabel =
    inspectionReport.requiresStreetCrossing === true
      ? 'Sí'
      : inspectionReport.requiresStreetCrossing === false
        ? 'No'
        : '—';
  const networkDistanceLabel =
    inspectionReport.networkDistanceMeters != null
      ? `${inspectionReport.networkDistanceMeters}`
      : '—';

  const companyClient: CompanyResponse | null =
    requestByClient.company !== null ? requestByClient.company : null;
  const personClient: ClientResponse | null =
    requestByClient.company !== null ? null : requestByClient.person;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* ========== HEADER ========== */}
        <View style={styles.header} fixed>
          <View style={styles.headerLeft}>
            {logoEpaa && typeof logoEpaa === 'string' && (
              <Image source={logoEpaa} style={styles.logo} />
            )}
            <Text style={styles.companyName}>
              EMPRESA PÚBLICA DE AGUA POTABLE Y {'\n'} ALCANTARILLADO DE ANTONIO
              ANTE
            </Text>
          </View>
          <Text style={styles.generatedDate}>Generado: {dateStr}</Text>
        </View>

        {/* ========== FOOTER INSTITUCIONAL ========== */}
        <View style={styles.footer} fixed>
          <View style={styles.footerLine}>
            <View style={styles.footerBadge}>
              <Text style={styles.footerBadgeTitle}>Antonio Ante</Text>
              <Text style={styles.footerBadgeSub}>
                ADMINISTRACIÓN 2023 - 2027
              </Text>
            </View>
            <Text style={styles.footerInfo}>
              Atuntaqui-Ecuador{'\n'}
              Calle Bolívar y González Suárez esq.{'\n'}
              Telf: (+593) 062 906 823{'\n'}
              www.epaa.gob.ec{'\n'}
            </Text>
          </View>
        </View>

        {/* ========== CABECERA SOLICITUD + ESPECIE ========== */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start'
          }}
        >
          <View
            style={{
              alignItems: 'center',
              padding: 4,
              borderRadius: 5,
              borderWidth: 1,
              borderColor: '#7f8c8d'
            }}
          >
            <Text
              style={{ fontSize: 7.5, color: '#7f8c8d', letterSpacing: 0.3 }}
            >
              ESPECIE VALORADA
            </Text>
            <Text
              style={{
                fontFamily: 'Helvetica-Bold',
                fontSize: 12,
                marginTop: 3,
                color: '#2c3e50'
              }}
            >
              $ 3,00
            </Text>
          </View>

          <View
            style={{
              alignItems: 'center',
              padding: 4,
              borderRadius: 5,
              borderWidth: 1,
              borderColor: '#7f8c8d'
            }}
          >
            <Text
              style={{
                fontSize: 7.5,
                color: '#2c3e50',
                fontFamily: 'Helvetica-Bold',
                letterSpacing: 0.3
              }}
            >
              TIPO DE SERVICIO
            </Text>
            <Text
              style={{
                fontFamily: 'Helvetica-Bold',
                fontSize: 10,
                marginTop: 3,
                color: '#2c3e50'
              }}
            >
              {isWater ? 'AGUA POTABLE' : 'ALCANTARILLADO'}
            </Text>
          </View>

          <View style={styles.solicitudWrapper}>
            <View style={styles.solicitudBox}>
              <Text style={styles.solicitudTitle}>
                SOLICITUD DE SERVICIOS VARIOS
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={styles.labelNumber}>N°: </Text>
              <Text style={styles.reqNumber}>{reqNumber}</Text>
            </View>
            <Text style={styles.reqDate}>
              Fecha de Solicitud: {day}/{month}/{year}
            </Text>
          </View>
        </View>

        <View style={styles.bannerInspectionMain}>
          <Text style={styles.bannerText}>
            INFORME DE INSPECCIÓN TÉCNICA ({inspectionReport.result})
          </Text>
        </View>

        {/* ========== CONTENIDO ========== */}
        <View>
          {companyClient ? (
            <View style={styles.clientInfoContainer} wrap={false}>
              <Text style={styles.clientTitle}>
                INFORMACIÓN DEL SOLICITANTE
              </Text>
              <View style={styles.clientInfoRow}>
                <View
                  style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                >
                  <Text style={styles.clientInfoLabel}>CLIENTE:</Text>
                  <Text style={styles.clientInfoValue}>
                    {companyClient.businessName || 'N/A'}
                  </Text>
                </View>
                <View style={{ flex: 1.2, flexDirection: 'row' }}>
                  <Text style={styles.clientInfoLabel}>C.I. / RUC:</Text>
                  <Text style={styles.clientInfoValue}>
                    {companyClient.ruc || 'N/A'}
                  </Text>
                </View>
              </View>
              <View style={[styles.clientInfoRow, { marginBottom: 0 }]}>
                <View
                  style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                >
                  <Text style={styles.clientInfoLabel}>DIRECCIÓN:</Text>
                  <Text style={styles.clientInfoValue}>
                    {companyClient.address || 'N/A'}
                  </Text>
                </View>
                <View style={{ flex: 1.2, flexDirection: 'row' }}>
                  <Text style={styles.clientInfoLabel}>TELÉFONO:</Text>
                  <Text style={styles.clientInfoValue}>
                    {companyClient.phones.map((p) => p.numero).join(', ') ||
                      'N/A'}
                  </Text>
                </View>
              </View>
              <View style={[styles.clientInfoRow, { marginBottom: 0 }]}>
                <View
                  style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                >
                  <Text style={styles.clientInfoLabel}>CORREO:</Text>
                  <Text style={styles.clientInfoValue}>
                    {companyClient.emails.map((e) => e.correo).join(', ') ||
                      'N/A'}
                  </Text>
                </View>
                <View style={{ flex: 1.2, flexDirection: 'row' }}>
                  <Text style={styles.clientInfoLabel}>TIPO:</Text>
                  <Text style={styles.clientInfoValue}>PERSONA JURÍDICA</Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.clientInfoContainer} wrap={false}>
              <Text style={styles.clientTitle}>
                INFORMACIÓN DEL SOLICITANTE
              </Text>
              <View style={styles.clientInfoRow}>
                <View
                  style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                >
                  <Text style={styles.clientInfoLabel}>CLIENTE:</Text>
                  <Text style={styles.clientInfoValue}>
                    {personClient
                      ? `${personClient.firstName} ${personClient.lastName}`.trim()
                      : 'N/A'}
                  </Text>
                </View>
                <View style={{ flex: 1.2, flexDirection: 'row' }}>
                  <Text style={styles.clientInfoLabel}>C.I. / RUC:</Text>
                  <Text style={styles.clientInfoValue}>
                    {personClient?.personId || 'N/A'}
                  </Text>
                </View>
              </View>
              <View style={[styles.clientInfoRow, { marginBottom: 0 }]}>
                <View
                  style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                >
                  <Text style={styles.clientInfoLabel}>DIRECCIÓN:</Text>
                  <Text style={styles.clientInfoValue}>
                    {personClient?.address || 'N/A'}
                  </Text>
                </View>
                <View style={{ flex: 1.2, flexDirection: 'row' }}>
                  <Text style={styles.clientInfoLabel}>TELÉFONO:</Text>
                  <Text style={styles.clientInfoValue}>
                    {personClient?.phones.map((p) => p.numero).join(', ') ||
                      'N/A'}
                  </Text>
                </View>
              </View>
              <View style={[styles.clientInfoRow, { marginBottom: 0 }]}>
                <View
                  style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                >
                  <Text style={styles.clientInfoLabel}>CORREO:</Text>
                  <Text style={styles.clientInfoValue}>
                    {personClient?.emails.map((e) => e.correo).join(', ') ||
                      'N/A'}
                  </Text>
                </View>
                <View style={{ flex: 1.2, flexDirection: 'row' }}>
                  <Text style={styles.clientInfoLabel}>TIPO:</Text>
                  <Text style={styles.clientInfoValue}>PERSONA NATURAL</Text>
                </View>
              </View>
            </View>
          )}

          {/* ========== INFORME DE AGUA POTABLE ========== */}
          <View style={styles.banner}>
            <Text style={styles.bannerText}>INFORME DE AGUA POTABLE</Text>
          </View>
          <Text style={styles.sectionNote}>
            En caso afirmativo se tienen los siguientes costos y parámetros
            técnicos
          </Text>

          <View style={styles.row}>
            <View style={styles.checkbox} />
            <Text style={styles.label}>Costo estimado de materiales</Text>
            <View style={styles.inputBox}>
              <Text style={styles.inputBoxValue}>
                {isWater ? formatCurrency(inspectionReport.materialsCost) : '—'}
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.checkbox} />
            <Text style={styles.label}>Costo estimado de mano de obra</Text>
            <View style={styles.inputBox}>
              <Text style={styles.inputBoxValue}>
                {isWater ? formatCurrency(inspectionReport.laborCost) : '—'}
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.checkbox} />
            <Text style={styles.label}>COSTO TOTAL AGUA POTABLE</Text>
            <View style={styles.inputBox}>
              <Text style={styles.inputBoxValue}>
                {isWater ? formatCurrency(inspectionReport.totalCost) : '—'}
              </Text>
            </View>
          </View>

          <View style={[styles.row, { marginTop: 6 }]}>
            <Text style={styles.label}>
              (P) PRESIÓN ESTIMADA EN EL SECTOR (PSI):
            </Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 8 }}>
              {isWater && water?.estimatedPressurePsi != null
                ? `${water.estimatedPressurePsi} PSI`
                : '—'}
            </Text>
          </View>

          <View style={[styles.row, { marginTop: 4 }]}>
            <Text style={styles.label}>(ø) DIÁMETRO DE CONEXIÓN:</Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 6 }}>
              {isWater
                ? water?.connectionDiameter ||
                  inspectionReport.connectionDiameter ||
                  '—'
                : '—'}
            </Text>
            <Text style={[styles.label, { marginLeft: 14 }]}>
              MATERIAL RED MATRIZ:
            </Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 4 }}>
              {isWater && water?.waterMainMaterial
                ? WATER_MAIN_MATERIAL_LABELS[water.waterMainMaterial]
                : '—'}
            </Text>
          </View>

          <View style={[styles.row, { marginTop: 4 }]}>
            <Text style={styles.label}>RED MATRIZ A:</Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 4 }}>
              {isWater ? `${networkDistanceLabel} m` : '—'}
            </Text>
            <Text style={[styles.label, { marginLeft: 12 }]}>CALZADA:</Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 4 }}>
              {isWater ? roadSurfaceLabel : '—'}
            </Text>
            <Text style={[styles.label, { marginLeft: 12 }]}>
              CRUCE DE CALLE:
            </Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 4 }}>
              {isWater ? streetCrossingLabel : '—'}
            </Text>
          </View>

          {/* ========== INFORME DE ALCANTARILLADO ========== */}
          <View style={styles.banner}>
            <Text style={styles.bannerText}>INFORME DE ALCANTARILLADO</Text>
          </View>
          <Text style={styles.sectionNote}>
            En caso afirmativo se tienen los siguientes costos y parámetros
            técnicos
          </Text>

          <View style={styles.row}>
            <View style={styles.checkbox} />
            <Text style={styles.label}>Costo estimado de materiales</Text>
            <View style={styles.inputBox}>
              <Text style={styles.inputBoxValue}>
                {isSewer ? formatCurrency(inspectionReport.materialsCost) : '—'}
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.checkbox} />
            <Text style={styles.label}>Costo estimado de mano de obra</Text>
            <View style={styles.inputBox}>
              <Text style={styles.inputBoxValue}>
                {isSewer ? formatCurrency(inspectionReport.laborCost) : '—'}
              </Text>
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.checkbox} />
            <Text style={styles.label}>COSTO TOTAL ALCANTARILLADO</Text>
            <View style={styles.inputBox}>
              <Text style={styles.inputBoxValue}>
                {isSewer ? formatCurrency(inspectionReport.totalCost) : '—'}
              </Text>
            </View>
          </View>

          <View style={[styles.row, { marginTop: 6 }]}>
            <Text style={styles.label}>TIPO DE SISTEMA:</Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 6 }}>
              {isSewer && sewer
                ? SEWER_SYSTEM_TYPE_LABELS[sewer.systemType]
                : '—'}
            </Text>
            <Text style={[styles.label, { marginLeft: 14 }]}>
              (h) PROFUNDIDAD DEL COLECTOR:
            </Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 6 }}>
              {isSewer && sewer ? `${sewer.collectorDepthMeters} m` : '—'}
            </Text>
          </View>

          <View style={[styles.row, { marginTop: 4 }]}>
            <Text style={styles.label}>(ø) DIÁMETRO DE TUBERÍA:</Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 6 }}>
              {isSewer && sewer ? sewer.pipeDiameter : '—'}
            </Text>
            <Text style={[styles.label, { marginLeft: 14 }]}>
              MATERIAL COLECTOR:
            </Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 6 }}>
              {isSewer && sewer?.collectorMainMaterial
                ? SEWER_COLLECTOR_MATERIAL_LABELS[sewer.collectorMainMaterial]
                : '—'}
            </Text>
          </View>

          <View style={[styles.row, { marginTop: 4 }]}>
            <Text style={styles.label}>DESCARGA GRAVEDAD:</Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 4 }}>
              {isSewer && sewer ? (sewer.gravityDischarge ? 'Sí' : 'No') : '—'}
            </Text>
            <Text style={[styles.label, { marginLeft: 12 }]}>
              CAJA REVISIÓN:
            </Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 4 }}>
              {isSewer && sewer
                ? sewer.requiresInspectionBox
                  ? 'Sí'
                  : 'No'
                : '—'}
            </Text>
            <Text style={[styles.label, { marginLeft: 12 }]}>
              RED MATRIZ A:
            </Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 4 }}>
              {isSewer ? `${networkDistanceLabel} m` : '—'}
            </Text>
          </View>

          <View style={[styles.row, { marginTop: 4 }]}>
            <Text style={styles.label}>CALZADA:</Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 4 }}>
              {isSewer ? roadSurfaceLabel : '—'}
            </Text>
            <Text style={[styles.label, { marginLeft: 14 }]}>
              CRUCE DE CALLE:
            </Text>
            <Text style={{ fontFamily: 'Helvetica-Bold', marginLeft: 4 }}>
              {isSewer ? streetCrossingLabel : '—'}
            </Text>
          </View>

          {/* ========== OBSERVACIONES ========== */}
          <View style={styles.observationsBox} wrap={false}>
            <Text style={styles.obsTitle}>
              OBSERVACIONES EMITIDAS EN LA INSPECCIÓN
            </Text>
            {inspectionReport.observations ||
            inspectionReport.terrainConditions ? (
              <Text style={styles.obsContent}>
                {[
                  inspectionReport.terrainConditions
                    ? `Terreno: ${inspectionReport.terrainConditions}`
                    : null,
                  inspectionReport.observations
                    ? `Revisión: ${inspectionReport.observations}`
                    : null
                ]
                  .filter(Boolean)
                  .join(' | ')}
              </Text>
            ) : (
              <Text style={[styles.obsContent, { color: colors.muted }]}>
                —
              </Text>
            )}
          </View>

          {/* ========== SEGUNDA HOJA: TABLAS Y FIRMAS ========== */}
          <View break>
            {workers.length > 0 && (
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableHeaderText, styles.colName]}>
                    PERSONAL TÉCNICO
                  </Text>
                  <Text style={[styles.tableHeaderText, styles.colResp]}>
                    RESPONSABLE
                  </Text>
                </View>
                {workers.map((w, idx) => (
                  <View
                    key={w.assignmentId || idx}
                    style={[
                      styles.tableRow,
                      idx % 2 === 1 ? styles.tableRowAlt : {}
                    ]}
                    wrap={false}
                  >
                    <Text style={[styles.tableCell, styles.colName]}>
                      {w.fullName}
                    </Text>
                    <Text style={[styles.tableCell, styles.colResp]}>
                      {w.isResponsible ? 'Sí' : 'No'}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {materials.length > 0 && (
              <View style={styles.table}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.tableHeaderText, styles.colCode]}>
                    CÓDIGO
                  </Text>
                  <Text style={[styles.tableHeaderText, styles.colMaterial]}>
                    MATERIAL
                  </Text>
                  <Text style={[styles.tableHeaderText, styles.colQty]}>
                    CANT.
                  </Text>
                  <Text style={[styles.tableHeaderText, styles.colUnit]}>
                    V. UNITARIO
                  </Text>
                  <Text style={[styles.tableHeaderText, styles.colSub]}>
                    SUBTOTAL
                  </Text>
                </View>

                {materials.map((m, idx) => (
                  <View
                    key={`${m.id}-${idx}`}
                    style={[
                      styles.tableRow,
                      idx % 2 === 1 ? styles.tableRowAlt : {}
                    ]}
                    wrap={false}
                  >
                    <Text style={[styles.tableCell, styles.colCode]}>
                      {m.code}
                    </Text>
                    <Text style={[styles.tableCell, styles.colMaterial]}>
                      {m.name}
                    </Text>
                    <Text style={[styles.tableCell, styles.colQty]}>
                      {m.quantity}
                    </Text>
                    <Text style={[styles.tableCell, styles.colUnit]}>
                      $ {Number(m.unitCost).toFixed(2)}
                    </Text>
                    <Text style={[styles.tableCell, styles.colSub]}>
                      $ {Number(m.subtotal).toFixed(2)}
                    </Text>
                  </View>
                ))}

                <View style={styles.tableTotal} wrap={false}>
                  <Text style={[styles.tableTotalText, styles.colCode]} />
                  <Text style={[styles.tableTotalText, styles.colMaterial]} />
                  <Text style={[styles.tableTotalText, styles.colQty]} />
                  <Text style={[styles.tableTotalText, styles.colUnit]}>
                    TOTAL
                  </Text>
                  <Text style={[styles.tableTotalText, styles.colSub]}>
                    $ {totalMaterials.toFixed(2)}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.observationsAdditionalBox} wrap={false}>
              <Text style={styles.obsTitle}>OBSERVACIONES ADICIONALES</Text>
              {inspectionReport.observations ? (
                <Text style={styles.obsContent}>
                  Revisión: {inspectionReport.observations}
                </Text>
              ) : (
                <Text style={[styles.obsContent, { color: colors.muted }]}>
                  —
                </Text>
              )}
            </View>

            <View style={styles.signatures} wrap={false}>
              <View style={styles.sigBox}>
                <Text style={styles.sigTitle}>ELABORADO</Text>
                <Text style={styles.sigLine}>DPT. AGUA POTABLE</Text>
              </View>
              <View style={styles.sigBox}>
                <Text style={styles.sigTitle}>ELABORADO</Text>
                <Text style={styles.sigLine}>DPT. ALCANTARILLADO</Text>
              </View>
              <View style={styles.sigBox}>
                <Text style={styles.sigTitle}>REVISADO</Text>
                <Text style={styles.sigLine}>JEFE DE COMERCIALIZACIÓN</Text>
              </View>
              <View style={styles.sigBox}>
                <Text style={styles.sigTitle}>APROBADO</Text>
                <Text style={styles.sigLine}>DIRECTOR TÉCNICO</Text>
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
};
