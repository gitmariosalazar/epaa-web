/**
 * INFRASTRUCTURE ADAPTER (DIP) — ReactPdfOfficialSolicitudAdapter
 *
 * Renders the official EPAA-SERV "SOLICITUD DE SERVICIOS VARIOS" PDF document
 * faithful to the institutional form layout using `@react-pdf/renderer`.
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
import type {
  OfficialSolicitudPdfPayload,
  SewerServiceOption,
  WaterServiceOption
} from '../../domain/models/OfficialSolicitudForm';
import type { OfficialSolicitudPdfPort } from '../../domain/ports/OfficialSolicitudPdfPort';

const EPAA_BLUE = '#0b3c7d';
const EPAA_LIGHT_BLUE = '#1d6fa5';
const BORDER_DARK = '#1e293b';
const TEXT_DARK = '#0f172a';
const TEXT_MUTED = '#475569';

const styles = StyleSheet.create({
  page: {
    paddingTop: 22,
    paddingBottom: 24,
    paddingHorizontal: 28,
    fontFamily: 'Helvetica',
    fontSize: 8.5,
    color: TEXT_DARK,
    backgroundColor: '#ffffff'
  },
  topAccentBar: {
    height: 10,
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
    width: '32%',
    flexDirection: 'column',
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
    paddingTop: 6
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
    width: '36%',
    alignItems: 'flex-end'
  },
  titlePill: {
    borderWidth: 1.2,
    borderColor: EPAA_BLUE,
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 10,
    marginBottom: 6,
    width: '100%',
    alignItems: 'center'
  },
  titlePillText: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_BLUE
  },
  dateLabelsRow: {
    flexDirection: 'row',
    width: 138,
    justifyContent: 'space-around',
    marginBottom: 2
  },
  dateLabel: {
    fontSize: 6.5,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_DARK
  },
  dateBoxesRow: {
    flexDirection: 'row',
    width: 138,
    borderWidth: 0.9,
    borderColor: EPAA_BLUE,
    marginBottom: 6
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
  cadastralWrapper: {
    width: '100%'
  },
  cadastralLabel: {
    fontSize: 7,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 2
  },
  cadastralBox: {
    borderWidth: 0.9,
    borderColor: EPAA_BLUE,
    paddingVertical: 3,
    paddingHorizontal: 6,
    minHeight: 16
  },
  salutationBlock: {
    marginBottom: 8
  },
  salutationLine: {
    fontSize: 8.5,
    lineHeight: 1.35
  },
  salutationBold: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    lineHeight: 1.35
  },
  applicantDeclarationRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 4,
    marginBottom: 3
  },
  applicantNameLine: {
    flex: 1,
    borderBottomWidth: 0.8,
    borderBottomColor: BORDER_DARK,
    marginLeft: 4,
    paddingBottom: 1,
    fontFamily: 'Helvetica-Bold',
    fontSize: 9
  },
  tableOuter: {
    borderWidth: 1,
    borderColor: EPAA_BLUE,
    marginBottom: 8
  },
  servicesHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: EPAA_BLUE,
    backgroundColor: '#eff6ff'
  },
  servicesHeaderCell: {
    flex: 1,
    paddingVertical: 4,
    alignItems: 'center'
  },
  servicesHeaderCellLeft: {
    flex: 1,
    paddingVertical: 4,
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: EPAA_BLUE
  },
  servicesHeaderText: {
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_BLUE
  },
  servicesBodyRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: EPAA_BLUE
  },
  servicesColLeft: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRightWidth: 1,
    borderRightColor: EPAA_BLUE
  },
  servicesColRight: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5
  },
  checkBox: {
    width: 10,
    height: 10,
    borderWidth: 0.9,
    borderColor: EPAA_BLUE,
    marginRight: 6,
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
  checkLabel: {
    fontSize: 7.8,
    color: TEXT_DARK,
    flex: 1
  },
  personGridSection: {
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: EPAA_BLUE
  },
  personRow: {
    flexDirection: 'row',
    marginBottom: 5
  },
  personField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginRight: 10
  },
  personFieldLast: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end'
  },
  fieldLabel: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_DARK,
    marginRight: 4
  },
  fieldUnderline: {
    flex: 1,
    borderBottomWidth: 0.7,
    borderBottomColor: BORDER_DARK,
    paddingBottom: 1,
    fontSize: 8.2
  },
  addressBanner: {
    backgroundColor: EPAA_BLUE,
    paddingVertical: 3,
    alignItems: 'center'
  },
  addressBannerText: {
    color: '#ffffff',
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    letterSpacing: 0.5
  },
  addressRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.8,
    borderBottomColor: EPAA_BLUE
  },
  addressRowLast: {
    flexDirection: 'row'
  },
  addressCell: {
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderRightWidth: 0.8,
    borderRightColor: EPAA_BLUE
  },
  addressCellLast: {
    paddingVertical: 4,
    paddingHorizontal: 6
  },
  addressMiniLabel: {
    fontSize: 6.8,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_BLUE,
    marginBottom: 2
  },
  addressValue: {
    fontSize: 8.2,
    color: TEXT_DARK
  },
  bottomSection: {
    flexDirection: 'row',
    flex: 1,
    minHeight: 245,
    gap: 10
  },
  croquisBox: {
    width: '68%',
    borderWidth: 1,
    borderColor: EPAA_BLUE,
    padding: 6,
    flexDirection: 'column',
    justifyContent: 'space-between'
  },
  croquisTitle: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: EPAA_BLUE,
    textAlign: 'center',
    marginBottom: 4
  },
  croquisImageWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden'
  },
  croquisImage: {
    width: '100%',
    height: 205,
    objectFit: 'contain'
  },
  croquisCoords: {
    fontSize: 6.8,
    color: TEXT_MUTED,
    textAlign: 'right',
    marginTop: 3
  },
  rightColumn: {
    width: '32%',
    flexDirection: 'column',
    justifyContent: 'space-between'
  },
  notesBox: {
    borderWidth: 0.8,
    borderColor: EPAA_LIGHT_BLUE,
    padding: 7,
    backgroundColor: '#f8fafc'
  },
  noteParagraph: {
    fontSize: 7.2,
    lineHeight: 1.4,
    color: TEXT_DARK,
    textAlign: 'justify',
    marginBottom: 5
  },
  signatureBlock: {
    alignItems: 'center',
    paddingTop: 10
  },
  signatureImage: {
    width: 120,
    height: 46,
    objectFit: 'contain',
    marginBottom: -4
  },
  signatureSpacer: {
    height: 44
  },
  signatureLine: {
    width: '92%',
    borderBottomWidth: 0.9,
    borderBottomColor: BORDER_DARK,
    marginBottom: 3
  },
  signatureTitle: {
    fontSize: 7.8,
    fontFamily: 'Helvetica-Bold',
    color: TEXT_DARK,
    marginBottom: 6
  },
  signatureCiRow: {
    flexDirection: 'row',
    width: '92%',
    alignItems: 'flex-end'
  },
  footerBar: {
    marginTop: 8,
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

interface CheckItemProps {
  checked: boolean;
  label: string;
}

const CheckItem: React.FC<CheckItemProps> = ({ checked, label }) => (
  <View style={styles.checkRow}>
    <View style={[styles.checkBox, checked ? styles.checkBoxChecked : {}]}>
      {checked && <Text style={styles.checkMark}>X</Text>}
    </View>
    <Text style={styles.checkLabel}>{label}</Text>
  </View>
);

const OfficialSolicitudDocument: React.FC<{
  payload: OfficialSolicitudPdfPayload;
}> = ({ payload }) => {
  const day = String(payload.issueDate.getDate()).padStart(2, '0');
  const month = String(payload.issueDate.getMonth() + 1).padStart(2, '0');
  const year = String(payload.issueDate.getFullYear());

  const hasWater = (code: WaterServiceOption): boolean =>
    payload.waterServices.includes(code);
  const hasSewer = (code: SewerServiceOption): boolean =>
    payload.sewerServices.includes(code);

  return (
    <Document title={`Solicitud EPAA-SERV - ${payload.applicantIdNumber}`}>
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

            <View style={styles.cadastralWrapper}>
              <Text style={styles.cadastralLabel}>CLAVE CATASTRAL</Text>
              <View style={styles.cadastralBox}>
                <Text>{payload.cadastralKey || 'SIN ASIGNAR'}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Salutation */}
        <View style={styles.salutationBlock}>
          <Text style={styles.salutationLine}>Señores:</Text>
          <Text style={styles.salutationBold}>DIRECCIÓN TÉCNICA EPAA</Text>
          <Text style={styles.salutationLine}>presente.-</Text>

          <View style={styles.applicantDeclarationRow}>
            <Text style={styles.salutationLine}>Yo,</Text>
            <Text style={styles.applicantNameLine}>
              {payload.applicantFullName}
            </Text>
          </View>
          <Text style={styles.salutationBold}>
            SOLICITO A USTED LO SIGUIENTE:
          </Text>
        </View>

        {/* Main Official Table */}
        <View style={styles.tableOuter}>
          <View style={styles.servicesHeaderRow}>
            <View style={styles.servicesHeaderCellLeft}>
              <Text style={styles.servicesHeaderText}>AGUA POTABLE</Text>
            </View>
            <View style={styles.servicesHeaderCell}>
              <Text style={styles.servicesHeaderText}>ALCANTARILLADO</Text>
            </View>
          </View>

          <View style={styles.servicesBodyRow}>
            <View style={styles.servicesColLeft}>
              <CheckItem
                checked={hasWater('AMPLIACION_RED')}
                label="AMPLIACIÓN DE LA RED"
              />
              <CheckItem
                checked={hasWater('EMPATES_REDES')}
                label="EMPATES DE REDES"
              />
              <CheckItem
                checked={hasWater('DERIVACION_COLUMNA')}
                label="DERIVACIÓN DE COLUMNA DE AGUA"
              />
              <CheckItem
                checked={hasWater('CONEXION_AGUA_POTABLE')}
                label="CONEXIÓN DE AGUA POTABLE"
              />
              <CheckItem
                checked={hasWater('CONEXION_ADICIONAL_AGUA_POTABLE')}
                label="CONEXIÓN ADICIONAL DE AGUA POTABLE"
              />
              <CheckItem
                checked={hasWater('OTROS')}
                label={`OTROS: ${payload.waterOtherDetail || '__________________________'}`}
              />
            </View>

            <View style={styles.servicesColRight}>
              <CheckItem
                checked={hasSewer('CONEXION_VIVIENDAS')}
                label={`CONEXIÓN: ${payload.sewerHousingCount || '______'} VIVIENDAS`}
              />
              <CheckItem
                checked={hasSewer('CAJA_POZOS')}
                label={`CAJA DE ${payload.sewerPitCount || '______'} POZOS`}
              />
              <CheckItem
                checked={hasSewer('POZO_SEPTICO')}
                label="POZO SÉPTICO"
              />
              <CheckItem
                checked={hasSewer('CONEXION_ALCANTARILLADO')}
                label="CONEXIÓN DE ALCANTARILLADO"
              />
              <CheckItem
                checked={hasSewer('CONEXION_ADICIONAL_ALCANTARILLADO')}
                label="CONEXIÓN ADICIONAL DE ALCANTARILLADO"
              />
              <CheckItem
                checked={hasSewer('OTROS')}
                label={`OTROS: ${payload.sewerOtherDetail || '__________________________'}`}
              />
            </View>
          </View>

          {/* Applicant Data */}
          <View style={styles.personGridSection}>
            <View style={styles.personRow}>
              <View style={styles.personField}>
                <Text style={styles.fieldLabel}>APELLIDOS:</Text>
                <Text style={styles.fieldUnderline}>
                  {payload.applicantLastNames || '-'}
                </Text>
              </View>
              <View style={styles.personFieldLast}>
                <Text style={styles.fieldLabel}>NOMBRES:</Text>
                <Text style={styles.fieldUnderline}>
                  {payload.applicantFirstNames || '-'}
                </Text>
              </View>
            </View>

            <View style={styles.personRow}>
              <View style={styles.personField}>
                <Text style={styles.fieldLabel}>CÉDULA:</Text>
                <Text style={styles.fieldUnderline}>
                  {payload.applicantIdNumber}
                </Text>
              </View>
              <View style={styles.personFieldLast}>
                <Text style={styles.fieldLabel}>TLF. DOMICILIO:</Text>
                <Text style={styles.fieldUnderline}>
                  {payload.applicantHomePhone || '-'}
                </Text>
              </View>
            </View>

            <View style={[styles.personRow, { marginBottom: 0 }]}>
              <View style={styles.personField}>
                <Text style={styles.fieldLabel}>E-MAIL:</Text>
                <Text style={styles.fieldUnderline}>
                  {payload.applicantEmail || '-'}
                </Text>
              </View>
              <View style={styles.personFieldLast}>
                <Text style={styles.fieldLabel}>CELULAR:</Text>
                <Text style={styles.fieldUnderline}>
                  {payload.applicantCellPhone || '-'}
                </Text>
              </View>
            </View>
          </View>

          {/* Property Address */}
          <View style={styles.addressBanner}>
            <Text style={styles.addressBannerText}>DIRECCIÓN DEL PREDIO</Text>
          </View>

          <View style={styles.addressRow}>
            <View style={[styles.addressCell, { width: '52%' }]}>
              <Text style={styles.addressMiniLabel}>CALLE PRINCIPAL:</Text>
              <Text style={styles.addressValue}>
                {payload.mainStreet || '-'}
              </Text>
            </View>
            <View style={[styles.addressCell, { width: '16%' }]}>
              <Text style={styles.addressMiniLabel}>N°:</Text>
              <Text style={styles.addressValue}>
                {payload.houseNumber || 'S/N'}
              </Text>
            </View>
            <View style={[styles.addressCellLast, { width: '32%' }]}>
              <Text style={styles.addressMiniLabel}>INTERSECCIÓN:</Text>
              <Text style={styles.addressValue}>
                {payload.intersectionStreet || '-'}
              </Text>
            </View>
          </View>

          <View style={styles.addressRow}>
            <View style={[styles.addressCell, { width: '50%' }]}>
              <Text style={styles.addressMiniLabel}>PARROQUIA:</Text>
              <Text style={styles.addressValue}>{payload.parish || '-'}</Text>
            </View>
            <View style={[styles.addressCellLast, { width: '50%' }]}>
              <Text style={styles.addressMiniLabel}>BARRIO / SECTOR:</Text>
              <Text style={styles.addressValue}>
                {payload.neighborhood || '-'}
              </Text>
            </View>
          </View>

          <View style={styles.addressRowLast}>
            <View style={[styles.addressCellLast, { width: '100%' }]}>
              <Text style={styles.addressMiniLabel}>REFERENCIAS:</Text>
              <Text style={styles.addressValue}>
                {payload.reference || '-'}
              </Text>
            </View>
          </View>
        </View>

        {/* Bottom Section: Croquis + Notes & Signature */}
        <View style={styles.bottomSection}>
          <View style={styles.croquisBox}>
            <Text style={styles.croquisTitle}>CROQUIS DE UBICACIÓN</Text>
            <View style={styles.croquisImageWrap}>
              {payload.croquisImageDataUrl ? (
                <Image
                  src={payload.croquisImageDataUrl}
                  style={styles.croquisImage}
                />
              ) : payload.isPrintableBlankCroquis ? (
                <View style={{ width: '100%', height: 205 }} />
              ) : (
                <Text style={{ fontSize: 8, color: TEXT_MUTED }}>
                  (Sin imagen de croquis)
                </Text>
              )}
            </View>
            {payload.coordinates ? (
              <Text style={styles.croquisCoords}>
                Coord. GPS (WGS84): Lat {payload.coordinates.lat.toFixed(6)}, Lng{' '}
                {payload.coordinates.lng.toFixed(6)}
              </Text>
            ) : payload.isPrintableBlankCroquis ? (
              <Text style={styles.croquisCoords}>
                Espacio reservado para dibujar el croquis a mano alzada
              </Text>
            ) : (
              <Text style={styles.croquisCoords}>
                {payload.croquisOrigin === 'UPLOADED_IMAGE'
                  ? 'Croquis de ubicación adjuntado por el solicitante'
                  : 'Croquis elaborado a mano alzada'}
              </Text>
            )}
          </View>

          <View style={styles.rightColumn}>
            <View style={styles.notesBox}>
              <Text style={styles.noteParagraph}>
                En el croquis se hará constar las calles, manzanas, parques,
                edificios, instituciones o algún elemento que considere pueda
                servir de referencia. El croquis puede ser realizado a mano
                alzada.
              </Text>
              <Text style={[styles.noteParagraph, { marginBottom: 0 }]}>
                Para los lotes superiores a 5000m2 se deberá adjuntar copia
                actualizada del informe de municipio de Antonio Ante.
              </Text>
            </View>

            <View style={styles.signatureBlock}>
              {payload.signatureImageDataUrl ? (
                <Image
                  src={payload.signatureImageDataUrl}
                  style={styles.signatureImage}
                />
              ) : (
                <View style={styles.signatureSpacer} />
              )}
              <View style={styles.signatureLine} />
              <Text style={styles.signatureTitle}>EL PROPIETARIO</Text>
              <View style={styles.signatureCiRow}>
                <Text style={styles.fieldLabel}>C.I.:</Text>
                <Text style={styles.fieldUnderline}>
                  {payload.applicantIdNumber}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Institutional Footer */}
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

export class ReactPdfOfficialSolicitudAdapter
  implements OfficialSolicitudPdfPort
{
  async generatePdfBlob(payload: OfficialSolicitudPdfPayload): Promise<Blob> {
    return pdf(<OfficialSolicitudDocument payload={payload} />).toBlob();
  }
}
