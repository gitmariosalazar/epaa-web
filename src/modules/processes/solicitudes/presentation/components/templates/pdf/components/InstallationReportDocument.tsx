import type {
  GeoPointResponse,
  InstallationReportResponse
} from '@/modules/processes/solicitudes/domain/dto/WorkOrderReportResponse';
import {
  BOX_COVER_MATERIAL_LABELS,
  JUNCTION_TYPE_LABELS,
  METER_LOCATION_LABELS,
  normalizeReportServiceType,
  PIPE_MATERIAL_LABELS,
  ROAD_SURFACE_TYPE_LABELS,
  SEWER_SYSTEM_TYPE_LABELS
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
  installationReport: InstallationReportResponse;
  requestByClient: RequestDetailByClientResponse;
}

const formatCoordinates = (point?: GeoPointResponse | null): string => {
  if (!point || point.latitude == null || point.longitude == null) {
    return 'N/A';
  }
  return `${point.latitude}, ${point.longitude}`;
};

export const InstallationReportDocument: React.FC<Props> = ({
  installationReport,
  requestByClient
}) => {
  const dateStr = new Date().toLocaleDateString('es-EC', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const reqDate = installationReport.createdAt
    ? new Date(installationReport.createdAt)
    : new Date();
  const day = reqDate.getDate().toString().padStart(2, '0');
  const month = (reqDate.getMonth() + 1).toString().padStart(2, '0');
  const year = reqDate.getFullYear().toString();

  const reqNumber = installationReport.request?.requestNumber || 'S/N';
  const materials = installationReport.workOrder?.materials || [];
  const workers = installationReport.workOrder?.workers || [];
  const totalMaterials = materials.reduce(
    (acc, m) => acc + Number(m.subtotal || 0),
    0
  );

  const serviceType =
    installationReport.serviceType ??
    normalizeReportServiceType(installationReport.request?.connectionType) ??
    'AGUA_POTABLE';
  const isWater = serviceType === 'AGUA_POTABLE';
  const water = installationReport.waterDetail ?? null;
  const sewer = installationReport.sewerDetail ?? null;

  const meterNumber = water?.meterNumber ?? installationReport.meterNumber;
  const initialReading =
    water?.initialReading ?? installationReport.initialReading;
  const securitySeal = water?.securitySeal ?? installationReport.securitySeal;
  const waterDiameter =
    water?.connectionDiameter ?? installationReport.connectionDiameter;
  const primaryLocation =
    water?.location ??
    sewer?.inspectionBoxLocation ??
    installationReport.location;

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
              $ 0,00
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
              TIPO DE CONEXIÓN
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
            {isWater
              ? 'INFORME DE INSTALACIÓN — AGUA POTABLE'
              : 'INFORME DE INSTALACIÓN — ALCANTARILLADO'}
          </Text>
        </View>

        {/* ========== CONTENIDO ========== */}
        <View>
          {/* ========== DATOS DEL SOLICITANTE ========== */}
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

          {/* ========== INFORMACIÓN GENERAL DE LA ACOMETIDA ========== */}
          <View style={styles.clientInfoContainer} wrap={false}>
            <Text style={styles.clientTitle}>INFORMACIÓN DE LA ACOMETIDA</Text>

            <View style={styles.clientInfoRow}>
              <View
                style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
              >
                <Text style={styles.clientInfoLabel}>CLAVE CATASTRAL:</Text>
                <Text style={styles.clientInfoValue}>
                  {requestByClient.claveCatastral || 'N/A'}
                </Text>
              </View>
              <View style={{ flex: 1.2, flexDirection: 'row' }}>
                <Text style={styles.clientInfoLabel}>RESULTADO:</Text>
                <Text style={styles.clientInfoValue}>
                  {installationReport.result || 'N/A'}
                </Text>
              </View>
            </View>

            <View style={styles.clientInfoRow}>
              <View
                style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
              >
                <Text style={styles.clientInfoLabel}>USO PREDIO:</Text>
                <Text style={styles.clientInfoValue}>
                  {requestByClient.usoPredio || 'N/A'}
                </Text>
              </View>
              <View style={{ flex: 1.2, flexDirection: 'row' }}>
                <Text style={styles.clientInfoLabel}>FECHA INST.:</Text>
                <Text style={styles.clientInfoValue}>
                  {installationReport.installationDate
                    ? new Date(
                        installationReport.installationDate
                      ).toLocaleDateString('es-EC')
                    : 'N/A'}
                </Text>
              </View>
            </View>

            <View style={styles.clientInfoRow}>
              <View style={{ flex: 1, flexDirection: 'row' }}>
                <Text style={styles.clientInfoLabel}>DIRECCIÓN:</Text>
                <Text style={styles.clientInfoValue}>
                  {installationReport.request?.address || 'N/A'}
                </Text>
              </View>
            </View>

            <View style={[styles.clientInfoRow, { marginBottom: 0 }]}>
              <View style={{ flex: 1, flexDirection: 'row' }}>
                <Text style={styles.clientInfoLabel}>COORDENADAS:</Text>
                <Text style={styles.clientInfoValue}>
                  {formatCoordinates(primaryLocation)}
                </Text>
              </View>
            </View>
          </View>

          {/* ========== SECCIÓN ESPECÍFICA POR TIPO DE SERVICIO ========== */}
          {isWater ? (
            <>
              <View style={styles.banner}>
                <Text style={styles.bannerText}>
                  DETALLE DE INSTALACIÓN — AGUA POTABLE
                </Text>
              </View>

              <View style={styles.clientInfoContainer} wrap={false}>
                <View style={styles.clientInfoRow}>
                  <View
                    style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                  >
                    <Text style={styles.clientInfoLabel}>N° MEDIDOR:</Text>
                    <Text style={styles.clientInfoValue}>
                      {meterNumber || 'N/A'}
                    </Text>
                  </View>
                  <View style={{ flex: 1.2, flexDirection: 'row' }}>
                    <Text style={styles.clientInfoLabel}>LECTURA INICIAL:</Text>
                    <Text style={styles.clientInfoValue}>
                      {initialReading != null ? `${initialReading} m³` : 'N/A'}
                    </Text>
                  </View>
                </View>

                <View style={styles.clientInfoRow}>
                  <View
                    style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                  >
                    <Text style={styles.clientInfoLabel}>MARCA / MODELO:</Text>
                    <Text style={styles.clientInfoValue}>
                      {[water?.meterBrand, water?.meterModel]
                        .filter(Boolean)
                        .join(' / ') || 'N/A'}
                    </Text>
                  </View>
                  <View style={{ flex: 1.2, flexDirection: 'row' }}>
                    <Text style={styles.clientInfoLabel}>SELLO SEGURIDAD:</Text>
                    <Text style={styles.clientInfoValue}>
                      {securitySeal || 'N/A'}
                    </Text>
                  </View>
                </View>

                <View style={styles.clientInfoRow}>
                  <View
                    style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                  >
                    <Text style={styles.clientInfoLabel}>DIÁMETRO:</Text>
                    <Text style={styles.clientInfoValue}>
                      {waterDiameter || 'N/A'}
                    </Text>
                  </View>
                  <View style={{ flex: 1.2, flexDirection: 'row' }}>
                    <Text style={styles.clientInfoLabel}>PRESIÓN RED:</Text>
                    <Text style={styles.clientInfoValue}>
                      {water?.networkPressurePsi != null
                        ? `${water.networkPressurePsi} PSI`
                        : 'N/A'}
                    </Text>
                  </View>
                </View>

                <View style={[styles.clientInfoRow, { marginBottom: 0 }]}>
                  <View
                    style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                  >
                    <Text style={styles.clientInfoLabel}>UBICACIÓN:</Text>
                    <Text style={styles.clientInfoValue}>
                      {water?.meterLocation
                        ? METER_LOCATION_LABELS[water.meterLocation]
                        : 'N/A'}
                    </Text>
                  </View>
                  <View style={{ flex: 1.2, flexDirection: 'row' }}>
                    <Text style={styles.clientInfoLabel}>VALOR CONTRATO:</Text>
                    <Text style={styles.clientInfoValue}>
                      $ {Number(requestByClient.valorTotal ?? 0).toFixed(2)}
                    </Text>
                  </View>
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={styles.banner}>
                <Text style={styles.bannerText}>
                  DETALLE DE INSTALACIÓN — ALCANTARILLADO
                </Text>
              </View>

              <View style={styles.clientInfoContainer} wrap={false}>
                <View style={styles.clientInfoRow}>
                  <View
                    style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                  >
                    <Text style={styles.clientInfoLabel}>TIPO SISTEMA:</Text>
                    <Text style={styles.clientInfoValue}>
                      {sewer
                        ? SEWER_SYSTEM_TYPE_LABELS[sewer.systemType]
                        : 'N/A'}
                    </Text>
                  </View>
                  <View style={{ flex: 1.2, flexDirection: 'row' }}>
                    <Text style={styles.clientInfoLabel}>DIÁMETRO:</Text>
                    <Text style={styles.clientInfoValue}>
                      {sewer?.pipeDiameter || 'N/A'}
                    </Text>
                  </View>
                </View>

                <View style={styles.clientInfoRow}>
                  <View
                    style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                  >
                    <Text style={styles.clientInfoLabel}>MATERIAL:</Text>
                    <Text style={styles.clientInfoValue}>
                      {sewer ? PIPE_MATERIAL_LABELS[sewer.pipeMaterial] : 'N/A'}
                    </Text>
                  </View>
                  <View style={{ flex: 1.2, flexDirection: 'row' }}>
                    <Text style={styles.clientInfoLabel}>LONGITUD:</Text>
                    <Text style={styles.clientInfoValue}>
                      {sewer ? `${sewer.connectionLengthMeters} m` : 'N/A'}
                    </Text>
                  </View>
                </View>

                <View style={styles.clientInfoRow}>
                  <View
                    style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                  >
                    <Text style={styles.clientInfoLabel}>TIPO EMPALME:</Text>
                    <Text style={styles.clientInfoValue}>
                      {sewer?.junctionType
                        ? JUNCTION_TYPE_LABELS[sewer.junctionType]
                        : 'N/A'}
                    </Text>
                  </View>
                  <View style={{ flex: 1.2, flexDirection: 'row' }}>
                    <Text style={styles.clientInfoLabel}>PROF. EMPALME:</Text>
                    <Text style={styles.clientInfoValue}>
                      {sewer?.junctionDepthMeters != null
                        ? `${sewer.junctionDepthMeters} m`
                        : 'N/A'}
                    </Text>
                  </View>
                </View>

                <View style={styles.clientInfoRow}>
                  <View
                    style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                  >
                    <Text style={styles.clientInfoLabel}>CAJA REVISIÓN:</Text>
                    <Text style={styles.clientInfoValue}>
                      {sewer
                        ? sewer.hasInspectionBox
                          ? sewer.inspectionBoxDimension
                            ? `Sí (${sewer.inspectionBoxDimension})`
                            : 'Sí'
                          : 'No'
                        : 'N/A'}
                    </Text>
                  </View>
                  <View style={{ flex: 1.2, flexDirection: 'row' }}>
                    <Text style={styles.clientInfoLabel}>TAPA CAJA:</Text>
                    <Text style={styles.clientInfoValue}>
                      {sewer?.boxCoverMaterial
                        ? BOX_COVER_MATERIAL_LABELS[sewer.boxCoverMaterial]
                        : 'N/A'}
                    </Text>
                  </View>
                </View>

                <View style={styles.clientInfoRow}>
                  <View
                    style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                  >
                    <Text style={styles.clientInfoLabel}>CALZADA:</Text>
                    <Text style={styles.clientInfoValue}>
                      {sewer
                        ? ROAD_SURFACE_TYPE_LABELS[sewer.intervenedSurfaceType]
                        : 'N/A'}
                    </Text>
                  </View>
                  <View style={{ flex: 1.2, flexDirection: 'row' }}>
                    <Text style={styles.clientInfoLabel}>REPOSICIÓN:</Text>
                    <Text style={styles.clientInfoValue}>
                      {sewer
                        ? sewer.requiresSurfaceRestoration
                          ? 'Sí'
                          : 'No'
                        : 'N/A'}
                    </Text>
                  </View>
                </View>

                <View style={[styles.clientInfoRow, { marginBottom: 0 }]}>
                  <View
                    style={{ flex: 2, flexDirection: 'row', paddingRight: 10 }}
                  >
                    <Text style={styles.clientInfoLabel}>GPS EMPALME:</Text>
                    <Text style={styles.clientInfoValue}>
                      {formatCoordinates(sewer?.junctionPointLocation)}
                    </Text>
                  </View>
                  <View style={{ flex: 1.2, flexDirection: 'row' }}>
                    <Text style={styles.clientInfoLabel}>VALOR CONTRATO:</Text>
                    <Text style={styles.clientInfoValue}>
                      $ {Number(requestByClient.valorTotal ?? 0).toFixed(2)}
                    </Text>
                  </View>
                </View>
              </View>
            </>
          )}

          {/* ========== OBSERVACIONES ========== */}
          <View style={styles.observationsBox} wrap={false}>
            <Text style={styles.obsTitle}>
              CONDICIONES FINALES Y OBSERVACIONES DE LA INSTALACIÓN
            </Text>
            {installationReport.finalConditions ||
            installationReport.observations ? (
              <Text style={styles.obsContent}>
                {[
                  installationReport.finalConditions
                    ? `Condiciones finales: ${installationReport.finalConditions}`
                    : null,
                  installationReport.observations
                    ? `Observaciones: ${installationReport.observations}`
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
              {installationReport.observations ? (
                <Text style={styles.obsContent}>
                  Revisión: {installationReport.observations}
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
