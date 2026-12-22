/**
 * INFRASTRUCTURE ADAPTER (DIP) — ReactPdfTechnicalFeasibilityAdapter
 *
 * Renders the official EPAA-SERV institutional technical feasibility report
 * ("SOLICITUD DE SERVICIOS VARIOS — INFORME DE AGUA POTABLE / INFORME DE ALCANTARILLADO")
 * with the 4 departmental signature blocks using `@react-pdf/renderer`.
 */

import React from 'react';
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  pdf
} from '@react-pdf/renderer';
import type { TechnicalFeasibilitySheetPayload } from '../../domain/models/TechnicalFeasibilitySheet';
import type { TechnicalFeasibilitySheetPdfPort } from '../../domain/ports/TechnicalFeasibilitySheetPdfPort';

const EPAA_BLUE = '#0b3c7d';
const EPAA_RED = '#b91c1c';
const TEXT_DARK = '#0f172a';
const TEXT_MUTED = '#475569';
const BORDER_DARK = '#1e293b';

const styles = StyleSheet.create({
  page: {
    paddingTop: 22,
    paddingBottom: 22,
    paddingHorizontal: 28,
    fontFamily: 'Helvetica',
    fontSize: 8.5,
    color: TEXT_DARK,
    backgroundColor: '#ffffff'
  },
  topAccentBar: {
    height: 11,
    backgroundColor: EPAA_BLUE,
    marginBottom: 10,
    borderRadius: 2
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8
  },
  brandColumn: {
    width: '30%',
    alignItems: 'flex-start'
  },
  logo: {
    width: 112,
    height: 44,
    objectFit: 'contain'
  },
  brandSubtext: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_BLUE,
    marginTop: 2
  },
  centerMetaColumn: {
    width: '30%',
    alignItems: 'center',
    paddingTop: 8
  },
  codificacionText: {
    fontSize: 7,
    color: TEXT_DARK,
    marginBottom: 2
  },
  especieLabel: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_DARK,
    marginBottom: 3
  },
  especieBadge: {
    borderWidth: 1.2,
    borderColor: EPAA_BLUE,
    borderRadius: 10,
    paddingVertical: 3,
    paddingHorizontal: 18
  },
  especieAmount: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_BLUE
  },
  rightHeaderColumn: {
    width: '38%',
    alignItems: 'flex-end'
  },
  titlePill: {
    borderWidth: 1.2,
    borderColor: EPAA_BLUE,
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 10,
    marginBottom: 4,
    width: '100%',
    alignItems: 'center'
  },
  titlePillText: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_BLUE
  },
  sequentialNumber: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_RED,
    marginBottom: 3,
    textAlign: 'center',
    width: '100%'
  },
  dateLabelsRow: {
    flexDirection: 'row',
    width: 150,
    justifyContent: 'space-around',
    marginBottom: 2
  },
  dateLabel: {
    fontSize: 6.8,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_DARK
  },
  dateBoxesRow: {
    flexDirection: 'row',
    width: 150,
    borderWidth: 0.9,
    borderColor: EPAA_BLUE
  },
  dateBoxCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
    borderRightWidth: 0.8,
    borderRightColor: EPAA_BLUE
  },
  dateBoxCellLast: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3
  },
  metaStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderWidth: 0.7,
    borderColor: '#cbd5e1',
    paddingVertical: 3,
    paddingHorizontal: 8,
    marginBottom: 6,
    fontSize: 7.4
  },
  sectionBanner: {
    backgroundColor: EPAA_BLUE,
    paddingVertical: 3.5,
    alignItems: 'center',
    marginBottom: 5
  },
  sectionBannerText: {
    color: '#ffffff',
    fontSize: 8.8,
    fontFamily: 'Helvetica-Bold',
    letterSpacing: 0.6
  },
  sectionSubheading: {
    fontSize: 7.8,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_BLUE,
    marginBottom: 4,
    paddingLeft: 4
  },
  costsRowWrap: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: 6
  },
  costsLabelsCol: {
    width: '50%',
    paddingLeft: 4,
    justifyContent: 'space-between'
  },
  costCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 19
  },
  checkBox: {
    width: 10,
    height: 10,
    borderWidth: 0.9,
    borderColor: EPAA_BLUE,
    marginRight: 7,
    alignItems: 'center',
    justifyContent: 'center'
  },
  checkBoxChecked: {
    backgroundColor: EPAA_BLUE
  },
  checkMark: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    color: '#ffffff'
  },
  costLabelText: {
    fontSize: 8,
    color: TEXT_DARK
  },
  costLabelBold: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_DARK
  },
  costsValuesBox: {
    width: '32%',
    borderWidth: 0.9,
    borderColor: EPAA_BLUE
  },
  costValueCell: {
    height: 19,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    borderBottomWidth: 0.8,
    borderBottomColor: EPAA_BLUE
  },
  costValueCellLast: {
    height: 19,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 8
  },
  costValueText: {
    fontSize: 8.5,
    color: TEXT_DARK
  },
  costValueBold: {
    fontSize: 8.8,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_BLUE
  },
  techFieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    paddingLeft: 24
  },
  techLabel: {
    fontSize: 7.8,
    color: TEXT_DARK,
    marginRight: 6
  },
  techLabelBold: {
    fontSize: 7.8,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_DARK,
    marginRight: 6
  },
  pressureBox: {
    borderWidth: 0.9,
    borderColor: EPAA_BLUE,
    minWidth: 52,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginRight: 5
  },
  underlineValue: {
    borderBottomWidth: 0.7,
    borderBottomColor: BORDER_DARK,
    paddingHorizontal: 5,
    paddingBottom: 1,
    minWidth: 46,
    fontSize: 8,
    color: TEXT_DARK,
    marginRight: 8
  },
  underlineValueWide: {
    flex: 1,
    borderBottomWidth: 0.7,
    borderBottomColor: BORDER_DARK,
    paddingHorizontal: 5,
    paddingBottom: 1,
    fontSize: 8,
    color: TEXT_DARK
  },
  observationsBox: {
    borderWidth: 1,
    borderColor: EPAA_BLUE,
    minHeight: 112,
    padding: 7,
    marginTop: 4,
    marginBottom: 8
  },
  observationsTitle: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_BLUE,
    marginBottom: 4
  },
  observationsBody: {
    fontSize: 8.2,
    lineHeight: 1.45,
    color: TEXT_DARK,
    textAlign: 'justify'
  },
  signaturesTable: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: EPAA_BLUE,
    minHeight: 82
  },
  signatureCell: {
    flex: 1,
    borderRightWidth: 0.9,
    borderRightColor: EPAA_BLUE,
    paddingVertical: 5,
    paddingHorizontal: 5,
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  signatureCellLast: {
    flex: 1,
    paddingVertical: 5,
    paddingHorizontal: 5,
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  signatureActionHeader: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_BLUE,
    textAlign: 'center'
  },
  signatureBottomWrap: {
    width: '100%',
    alignItems: 'center',
    marginTop: 28
  },
  signatureLine: {
    width: '88%',
    borderBottomWidth: 0.8,
    borderBottomColor: BORDER_DARK,
    marginBottom: 3
  },
  signatureDepartment: {
    fontSize: 6.8,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_DARK,
    textAlign: 'center'
  },
  signatureName: {
    fontSize: 6.4,
    color: TEXT_MUTED,
    textAlign: 'center',
    marginTop: 1
  },
  footerBar: {
    marginTop: 10,
    paddingTop: 5,
    borderTopWidth: 1.5,
    borderTopColor: EPAA_BLUE,
    alignItems: 'flex-end'
  },
  footerText: {
    fontSize: 7,
    color: EPAA_BLUE
  }
});

function formatCurrency(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '';
  return `$ ${value.toFixed(2)}`;
}

const CheckSquare: React.FC<{ checked: boolean }> = ({ checked }) => (
  <View style={[styles.checkBox, checked ? styles.checkBoxChecked : {}]}>
    {checked && <Text style={styles.checkMark}>X</Text>}
  </View>
);

const TechnicalFeasibilityDocument: React.FC<{
  payload: TechnicalFeasibilitySheetPayload;
}> = ({ payload }) => {
  const day = String(payload.issueDate.getDate()).padStart(2, '0');
  const month = String(payload.issueDate.getMonth() + 1).padStart(2, '0');
  const year = String(payload.issueDate.getFullYear());

  return (
    <Document
      title={`Informe EPAA-SERV - ${payload.solicitudNumero || payload.applicantId}`}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.topAccentBar} />

        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.brandColumn}>
            {payload.logoUrl ? (
              <Image src={payload.logoUrl} style={styles.logo} />
            ) : null}
            <Text style={styles.brandSubtext}>EPAA - ANTONIO ANTE</Text>
          </View>

          <View style={styles.centerMetaColumn}>
            <Text style={styles.codificacionText}>
              CODIFICACIÓN N° EPAA-SERV.
            </Text>
            <Text style={styles.especieLabel}>ESPECIE VALORADA</Text>
            <View style={styles.especieBadge}>
              <Text style={styles.especieAmount}>$3,00</Text>
            </View>
          </View>

          <View style={styles.rightHeaderColumn}>
            <View style={styles.titlePill}>
              <Text style={styles.titlePillText}>
                SOLICITUD DE SERVICIOS VARIOS
              </Text>
            </View>
            <Text style={styles.sequentialNumber}>
              {payload.formSequentialNumber || payload.solicitudNumero || ' '}
            </Text>

            <View style={styles.dateLabelsRow}>
              <Text style={styles.dateLabel}>DÍA</Text>
              <Text style={styles.dateLabel}>MES</Text>
              <Text style={styles.dateLabel}>AÑO</Text>
            </View>
            <View style={styles.dateBoxesRow}>
              <View style={styles.dateBoxCell}>
                <Text>{day}</Text>
              </View>
              <View style={styles.dateBoxCell}>
                <Text>{month}</Text>
              </View>
              <View style={styles.dateBoxCellLast}>
                <Text>{year}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Compact traceability strip */}
        <View style={styles.metaStrip}>
          <Text>
            <Text style={{ fontFamily: 'Helvetica-Bold' }}>Solicitante: </Text>
            {payload.applicantName || '-'} ({payload.applicantId || '-'})
          </Text>
          <Text>
            <Text style={{ fontFamily: 'Helvetica-Bold' }}>Clave Catastral: </Text>
            {payload.cadastralKey || 'Sin asignar'}
          </Text>
          <Text>
            <Text style={{ fontFamily: 'Helvetica-Bold' }}>Dictamen: </Text>
            {payload.inspectionResult}
          </Text>
        </View>

        {/* ══ SECTION 1: INFORME DE AGUA POTABLE ══ */}
        <View style={styles.sectionBanner}>
          <Text style={styles.sectionBannerText}>INFORME DE AGUA POTABLE</Text>
        </View>
        <Text style={styles.sectionSubheading}>
          EN CASO AFIRMATIVO SE TIENE LOS SIGUIENTES COSTOS
        </Text>

        <View style={styles.costsRowWrap}>
          <View style={styles.costsLabelsCol}>
            <View style={styles.costCheckRow}>
              <CheckSquare checked={payload.water.constructionBudgetChecked} />
              <Text style={styles.costLabelText}>
                Presupuestos de construcción
              </Text>
            </View>
            <View style={styles.costCheckRow}>
              <CheckSquare checked={payload.water.supervisionCostChecked} />
              <Text style={styles.costLabelText}>
                Costo supervisión y/o Fiscalización
              </Text>
            </View>
            <View style={styles.costCheckRow}>
              <CheckSquare checked={payload.water.waterTotalChecked} />
              <Text style={styles.costLabelBold}>COSTO DE AGUA POTABLE</Text>
            </View>
          </View>

          <View style={styles.costsValuesBox}>
            <View style={styles.costValueCell}>
              <Text style={styles.costValueText}>
                {payload.water.enabled
                  ? formatCurrency(payload.water.constructionBudgetCost)
                  : ''}
              </Text>
            </View>
            <View style={styles.costValueCell}>
              <Text style={styles.costValueText}>
                {payload.water.enabled && payload.water.supervisionCostChecked
                  ? formatCurrency(payload.water.supervisionCost)
                  : ''}
              </Text>
            </View>
            <View style={styles.costValueCellLast}>
              <Text style={styles.costValueBold}>
                {payload.water.enabled
                  ? formatCurrency(payload.water.waterTotalCost)
                  : ''}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.techFieldRow}>
          <Text style={styles.techLabelBold}>INFORMES ADICIONALES:</Text>
          <Text style={styles.techLabel}>
            {payload.water.additionalReportsNote ||
              'Se anexa Presupuestos y costos'}
          </Text>
        </View>

        <View style={styles.techFieldRow}>
          <Text style={styles.techLabel}>
            (P) PRESIÓN PROMEDIO EN EL SECTOR (Psi)
          </Text>
          <View style={styles.pressureBox}>
            <Text style={{ fontSize: 8.2, fontFamily: 'Helvetica-Bold' }}>
              {payload.water.enabled && payload.water.averagePressurePsi !== null
                ? String(payload.water.averagePressurePsi)
                : ''}
            </Text>
          </View>
          <Text style={styles.techLabelBold}>PSI</Text>
        </View>

        <View style={styles.techFieldRow}>
          <Text style={styles.techLabel}>
            (ø) DIÁMETRO DE LA TUBERÍA EXISTENTE (mm):
          </Text>
          <Text style={styles.underlineValue}>
            {payload.water.enabled ? payload.water.existingPipeDiameterMm : ''}
          </Text>
          <Text style={styles.techLabel}>mm</Text>
        </View>

        <View style={[styles.techFieldRow, { marginBottom: 8 }]}>
          <Text style={styles.techLabel}>RED MATRIZ A</Text>
          <Text style={styles.underlineValue}>
            {payload.water.enabled &&
            payload.water.mainNetworkDistanceMeters !== null
              ? `${payload.water.mainNetworkDistanceMeters} m`
              : ''}
          </Text>
          <Text style={styles.techLabel}>MATERIAL:</Text>
          <Text style={[styles.underlineValue, { minWidth: 85 }]}>
            {payload.water.enabled ? payload.water.mainNetworkMaterial : ''}
          </Text>
          <Text style={styles.techLabel}>EN LA CALLE:</Text>
          <Text style={styles.underlineValueWide}>
            {payload.water.enabled ? payload.water.mainNetworkStreet : ''}
          </Text>
        </View>

        {/* ══ SECTION 2: INFORME DE ALCANTARILLADO ══ */}
        <View style={styles.sectionBanner}>
          <Text style={styles.sectionBannerText}>INFORME DE ALCANTARILLADO</Text>
        </View>
        <Text style={styles.sectionSubheading}>
          EN CASO AFIRMATIVO SE TIENE LOS SIGUIENTES COSTOS
        </Text>

        <View style={styles.costsRowWrap}>
          <View style={styles.costsLabelsCol}>
            <View style={styles.costCheckRow}>
              <CheckSquare checked={payload.sewer.constructionBudgetChecked} />
              <Text style={styles.costLabelText}>
                Presupuestos de construcción
              </Text>
            </View>
            <View style={styles.costCheckRow}>
              <CheckSquare
                checked={payload.sewer.technicalSupervision2PercentChecked}
              />
              <Text style={styles.costLabelText}>
                Costo Dirección Técnica y Fiscalización 2%
              </Text>
            </View>
            <View style={styles.costCheckRow}>
              <CheckSquare checked={payload.sewer.sewerTotalChecked} />
              <Text style={styles.costLabelBold}>COSTO ALCANTARILLADO</Text>
            </View>
          </View>

          <View style={styles.costsValuesBox}>
            <View style={styles.costValueCell}>
              <Text style={styles.costValueText}>
                {payload.sewer.enabled
                  ? formatCurrency(payload.sewer.constructionBudgetCost)
                  : ''}
              </Text>
            </View>
            <View style={styles.costValueCell}>
              <Text style={styles.costValueText}>
                {payload.sewer.enabled &&
                payload.sewer.technicalSupervision2PercentChecked
                  ? formatCurrency(
                      payload.sewer.technicalSupervision2PercentCost
                    )
                  : ''}
              </Text>
            </View>
            <View style={styles.costValueCellLast}>
              <Text style={styles.costValueBold}>
                {payload.sewer.enabled
                  ? formatCurrency(payload.sewer.sewerTotalCost)
                  : ''}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.techFieldRow}>
          <Text style={styles.techLabelBold}>INFORMES ADICIONALES:</Text>
          <Text style={styles.techLabel}>
            {payload.sewer.additionalReportsNote ||
              'Se anexa Presupuestos y costos'}
          </Text>
        </View>

        <View style={styles.techFieldRow}>
          <Text style={styles.techLabelBold}>INFORMES ADICIONALES:</Text>
          <Text style={styles.underlineValueWide}>
            {payload.sewer.enabled ? payload.sewer.additionalReportsExtra : ''}
          </Text>
        </View>

        <View style={styles.techFieldRow}>
          <Text style={styles.techLabel}>
            (h) ALTURA DE POZOS EXISTENTES (m):
          </Text>
          <Text style={styles.underlineValue}>
            {payload.sewer.enabled &&
            payload.sewer.existingManholeHeightMeters !== null
              ? `${payload.sewer.existingManholeHeightMeters} m`
              : ''}
          </Text>
        </View>

        <View style={styles.techFieldRow}>
          <Text style={styles.techLabel}>
            (ø) DIÁMETRO DE LA TUBERÍA EXISTENTE (mm):
          </Text>
          <Text style={styles.underlineValue}>
            {payload.sewer.enabled ? payload.sewer.existingPipeDiameterMm : ''}
          </Text>
        </View>

        <View style={[styles.techFieldRow, { marginBottom: 6 }]}>
          <Text style={styles.techLabel}>RED MATRIZ A</Text>
          <Text style={[styles.underlineValue, { minWidth: 95 }]}>
            {payload.sewer.enabled &&
            payload.sewer.mainNetworkDistanceMeters !== null
              ? `${payload.sewer.mainNetworkDistanceMeters} m`
              : ''}
          </Text>
          <Text style={styles.techLabel}>EN LA CALLE:</Text>
          <Text style={styles.underlineValueWide}>
            {payload.sewer.enabled ? payload.sewer.mainNetworkStreet : ''}
          </Text>
        </View>

        {/* ══ SECTION 3: OBSERVACIONES ══ */}
        <View style={styles.observationsBox}>
          <Text style={styles.observationsTitle}>OBSERVACIONES</Text>
          <Text style={styles.observationsBody}>
            {payload.observations || ' '}
          </Text>
        </View>

        {/* ══ SECTION 4: 4 FIRMAS DEPARTAMENTALES ══ */}
        <View style={styles.signaturesTable}>
          {payload.signatures.map((slot, index) => {
            const isLast = index === payload.signatures.length - 1;
            return (
              <View
                key={slot.key}
                style={isLast ? styles.signatureCellLast : styles.signatureCell}
              >
                <Text style={styles.signatureActionHeader}>
                  {slot.actionHeader}
                </Text>
                <View style={styles.signatureBottomWrap}>
                  <View style={styles.signatureLine} />
                  <Text style={styles.signatureDepartment}>
                    {slot.departmentLabel}
                  </Text>
                  {slot.signerName.trim() ? (
                    <Text style={styles.signatureName}>
                      {slot.signerName.trim()}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        {/* Footer */}
        <View style={styles.footerBar}>
          <Text style={styles.footerText}>
            Calle Bolívar y González Suárez esq. Telf.: (06) 2906 823 ext 101 ·
            www.epaa.gob.ec · Atuntaqui - Ecuador
          </Text>
        </View>
      </Page>
    </Document>
  );
};

export class ReactPdfTechnicalFeasibilityAdapter
  implements TechnicalFeasibilitySheetPdfPort
{
  async generatePdfBlob(
    payload: TechnicalFeasibilitySheetPayload
  ): Promise<Blob> {
    return pdf(<TechnicalFeasibilityDocument payload={payload} />).toBlob();
  }
}
