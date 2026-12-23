/**
 * INFRASTRUCTURE TEMPLATE STRATEGY — WaterServiceContractTemplate (EPAA-AA-FCO-07)
 *
 * Faithful 3-page PDF rendering of `docs/contracts/ContratoAguaPotable.doc`
 * ("CONTRATO DE AGUA POTABLE", Código EPAA-AA-FCO-07, Versión 00),
 * preserving every clause, table, institutional header, watermark, and footer
 * verbatim while dynamically filling only the contract/applicant basic data.
 *
 * Strict TypeScript: zero `any`.
 */

import React from 'react';
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  type DocumentProps
} from '@react-pdf/renderer';
import {
  SERVICE_CONTRACT_DESCRIPTORS,
  type ServiceContractDocumentPayload
} from '../../../../domain/models/ServiceContractDocument';
import {
  formatUsdAmount,
  formatUsdAmountToSpanishWords,
  formatWaterContractSigningDate
} from '../../../../domain/formatters/SpanishCurrencyWordsFormatter';
import {
  ContractInstitutionalHeader,
  ContractTopWave,
  ContractWatermark,
  WaterContractFooter
} from '../shared/contractInstitutionalHeader';
import { CONTRACT_COLORS, contractSharedStyles } from '../shared/contractSharedStyles';
import { WATER_CONTRACT_CLAUSES } from '../shared/contractVerbatimTexts';

const styles = StyleSheet.create({
  topInfoRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark
  },
  contractTitleCell: {
    width: '58%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 4,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center'
  },
  contractTypeCell: {
    width: '42%',
    paddingVertical: 3,
    paddingHorizontal: 6
  },
  contractTypeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 7.8
  },
  locationHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark
  },
  locationValueRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    minHeight: 17
  },
  locAddrCol: {
    width: '38%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 2.5,
    paddingHorizontal: 5
  },
  locParishCol: {
    width: '21%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 2.5,
    paddingHorizontal: 5
  },
  locAccountCol: {
    width: '19%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 2.5,
    paddingHorizontal: 5
  },
  locTariffCol: {
    width: '22%',
    paddingVertical: 2.5,
    paddingHorizontal: 5
  },
  userHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark
  },
  userValueRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    minHeight: 16
  },
  userColName: {
    width: '38%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 3,
    paddingHorizontal: 5
  },
  userColId: {
    width: '23%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 3,
    paddingHorizontal: 5
  },
  userColPhone: {
    width: '19.5%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 3,
    paddingHorizontal: 5
  },
  userColLoads: {
    width: '19.5%',
    paddingVertical: 3,
    paddingHorizontal: 5
  },
  personTypeLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 1.5,
    fontSize: 7.8
  },
  separatorBand: {
    height: 11,
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark
  },
  diameterTable: {
    flexDirection: 'row',
    borderWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    marginVertical: 5
  },
  diameterCell: {
    flex: 1,
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 2.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  diameterCellLast: {
    flex: 1,
    paddingVertical: 2.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  paymentTable: {
    width: '66%',
    alignSelf: 'center',
    borderWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    marginVertical: 6
  },
  paymentRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark
  },
  paymentRowLast: {
    flexDirection: 'row'
  },
  paymentLabelCell: {
    width: '64%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 2.5,
    paddingHorizontal: 6,
    fontSize: 8.6
  },
  paymentValueCell: {
    width: '36%',
    paddingVertical: 2.5,
    paddingHorizontal: 6,
    fontSize: 8.6,
    textAlign: 'right'
  },
  signatureBlock: {
    paddingTop: 4,
    paddingBottom: 6,
    paddingHorizontal: 7
  },
  signatureSpacer: {
    height: 38
  },
  signatureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end'
  },
  signatureColLeft: {
    width: '48%'
  },
  signatureColRight: {
    width: '48%',
    alignItems: 'center'
  },
  signatureNameText: {
    fontSize: 8.2,
    marginBottom: 2
  },
  signatureRoleText: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.2
  }
});

export function createWaterServiceContractDocument(
  payload: ServiceContractDocumentPayload
): React.ReactElement<DocumentProps> {
  const descriptor = SERVICE_CONTRACT_DESCRIPTORS.AGUA_POTABLE;
  const totalAmount = payload.financial.waterGrandTotal;
  const totalWords = formatUsdAmountToSpanishWords(totalAmount);
  const formattedTotal = formatUsdAmount(totalAmount);
  const signingDateLine = formatWaterContractSigningDate(payload.issueDate);

  const isNatural = payload.applicant.personType === 'NATURAL';
  const isInitial = payload.modality === 'INICIAL';

  return (
    <Document
      title={`${descriptor.headerTitle} N° ${payload.contractNumber}`}
      author="EPAA-AA Jefatura de Comercialización"
      subject={`Solicitud ${payload.solicitudNumero}`}
    >
      {/* ═══════════════════════ PÁGINA 1 DE 3 ═══════════════════════ */}
      <Page size="A4" style={contractSharedStyles.page}>
        <ContractTopWave />
        <ContractInstitutionalHeader
          descriptor={descriptor}
          logoUrl={payload.logoUrl}
        />
        <ContractWatermark />

        <View style={contractSharedStyles.bodyFrame}>
          {/* Encabezado N° Contrato y Tipo */}
          <View style={styles.topInfoRow}>
            <View style={styles.contractTitleCell}>
              <Text style={contractSharedStyles.bold}>
                CONTRATO DE AGUA POTABLE N° {payload.contractNumber}
              </Text>
            </View>
            <View style={styles.contractTypeCell}>
              <View style={styles.contractTypeRow}>
                <Text style={contractSharedStyles.bold}>TIPO DE CONTRATO:</Text>
                <Text>INICIAL {isInitial ? '   X' : '    '}</Text>
              </View>
              <View style={styles.contractTypeRow}>
                <Text> </Text>
                <Text>RENOVACIÓN {!isInitial ? '   X' : '    '}</Text>
              </View>
            </View>
          </View>

          {/* Dirección / Parroquia / Cuenta / Tarifa */}
          <View style={styles.locationHeaderRow}>
            <Text style={styles.locAddrCol}>DIRECCIÓN</Text>
            <Text style={styles.locParishCol}>PARROQUIA</Text>
            <Text style={styles.locAccountCol}>CUENTA</Text>
            <Text style={styles.locTariffCol}>TARIFA</Text>
          </View>
          <View style={styles.locationValueRow}>
            <Text style={[styles.locAddrCol, contractSharedStyles.bold]}>
              {payload.location.address || '—'}
            </Text>
            <Text style={[styles.locParishCol, contractSharedStyles.bold]}>
              {payload.location.parish || '—'}
            </Text>
            <Text style={[styles.locAccountCol, contractSharedStyles.bold]}>
              {payload.location.accountNumber || '—'}
            </Text>
            <Text style={[styles.locTariffCol, contractSharedStyles.bold]}>
              {payload.location.tariffName || '—'}
            </Text>
          </View>

          {/* Comparecientes */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.paragraphTight}>
              Interviene en la suscripción del presente Contrato de Prestación
              del Servicio de Agua Potable; por una parte, la Empresa Pública de
              Agua Potable y Alcantarillado de Antonio Ante, representado
              legalmente por el {payload.legalRepresentative} en su calidad de
              Gerente General de la EPAA-AA; y por otra, el señor(a) en los
              términos que se detallan a continuación:
            </Text>
          </View>

          {/* Datos del Usuario */}
          <View style={styles.userHeaderRow}>
            <View style={styles.userColName}>
              <View style={styles.personTypeLine}>
                <Text>PERSONA NATURAL</Text>
                <Text>{isNatural ? '…X…' : '……'}</Text>
              </View>
              <View style={styles.personTypeLine}>
                <Text>PERSONA JURÍDICA</Text>
                <Text>{!isNatural ? '…X…' : '……'}</Text>
              </View>
              <Text style={{ marginTop: 4 }}>NOMBRE DEL USUARIO:</Text>
            </View>
            <View style={styles.userColId}>
              <Text>N° CÉDULA:</Text>
              <Text>PASAPORTE:</Text>
            </View>
            <View style={styles.userColPhone}>
              <Text>N° CELULAR:</Text>
              <Text style={{ marginTop: 6 }}>TELF. DOMICILIO:</Text>
            </View>
            <View style={styles.userColLoads}>
              <Text>CARGAS FAMILIARES:</Text>
            </View>
          </View>
          <View style={styles.userValueRow}>
            <Text style={[styles.userColName, contractSharedStyles.bold]}>
              {payload.applicant.fullName || '—'}
            </Text>
            <Text style={[styles.userColId, contractSharedStyles.bold]}>
              {payload.applicant.identification || '—'}
            </Text>
            <Text style={[styles.userColPhone, contractSharedStyles.bold]}>
              {payload.applicant.phone || '—'}
            </Text>
            <Text style={[styles.userColLoads, contractSharedStyles.bold]}>
              {payload.applicant.familyLoads || '0.00'}
            </Text>
          </View>

          <View style={styles.separatorBand} />

          {/* Cláusulas Primera, Segunda y Tercera */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={[contractSharedStyles.paragraph, contractSharedStyles.bold]}>
              {WATER_CONTRACT_CLAUSES.preambleAgreement}
            </Text>

            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA PRIMERA. –
            </Text>
            <Text style={[contractSharedStyles.paragraphTight, contractSharedStyles.bold]}>
              {WATER_CONTRACT_CLAUSES.clause1Text}
            </Text>

            <View style={styles.diameterTable}>
              <View style={styles.diameterCell}>
                <Text>½”</Text>
              </View>
              <View style={styles.diameterCell}>
                <Text style={contractSharedStyles.bold}>
                  {payload.technical.waterDiameter === '1/2"' ? 'X' : ''}
                </Text>
              </View>
              <View style={styles.diameterCell}>
                <Text>¾”</Text>
              </View>
              <View style={styles.diameterCell}>
                <Text style={contractSharedStyles.bold}>
                  {payload.technical.waterDiameter === '3/4"' ? 'X' : ''}
                </Text>
              </View>
              <View style={styles.diameterCell}>
                <Text>1”</Text>
              </View>
              <View style={styles.diameterCellLast}>
                <Text style={contractSharedStyles.bold}>
                  {payload.technical.waterDiameter === '1"' ? 'X' : ''}
                </Text>
              </View>
            </View>

            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA SEGUNDA. –
            </Text>
            <Text style={contractSharedStyles.paragraph}>
              <Text style={contractSharedStyles.bold}>
                El Usuario se compromete a pagar la suma de
              </Text>{' '}
              {totalWords} DÓLARES DE LOS ESTADOS UNIDOS DE AMÉRICA (${' '}
              {formattedTotal}), correspondiente a los costos de inscripción por
              los servicios técnicos, administrativos y operativos del servicio
              de agua potable que se detalla a continuación:
            </Text>

            <Text style={contractSharedStyles.paragraph}>
              NOTA: Los costos de las acometidas son para calzadas de:{' '}
              {payload.location.roadSurfaceNote}
            </Text>

            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA TERCER. – FORMA DE PAGO:
            </Text>
            <Text style={contractSharedStyles.paragraphTight}>
              El usuario se compromete a realizar el pago de contado con los
              siguientes rubros:
            </Text>

            <View style={styles.paymentTable}>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabelCell}>DERECHO DE CONEXIÓN</Text>
                <Text style={styles.paymentValueCell}>
                  $ {formatUsdAmount(payload.financial.connectionFee)} USD
                </Text>
              </View>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabelCell}>INSTALACIÓN</Text>
                <Text style={styles.paymentValueCell}>
                  $ {formatUsdAmount(payload.financial.installationCost)} USD
                </Text>
              </View>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabelCell}>SUBTOTAL</Text>
                <Text style={styles.paymentValueCell}>
                  $ {formatUsdAmount(payload.financial.subtotal)} USD
                </Text>
              </View>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabelCell}>IVA</Text>
                <Text style={styles.paymentValueCell}>
                  $ {formatUsdAmount(payload.financial.ivaAmount)} USD
                </Text>
              </View>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabelCell}>COMERCIALIZACIÓN</Text>
                <Text style={styles.paymentValueCell}>
                  $ {formatUsdAmount(payload.financial.commercializationFee)} USD
                </Text>
              </View>
              <View style={styles.paymentRowLast}>
                <Text style={[styles.paymentLabelCell, contractSharedStyles.bold]}>
                  TOTAL
                </Text>
                <Text style={[styles.paymentValueCell, contractSharedStyles.bold]}>
                  $ {formattedTotal} USD
                </Text>
              </View>
            </View>

            <Text style={contractSharedStyles.paragraphTight}>
              Siendo la cantidad total de: {totalWords} DÓLARES DE LOS ESTADOS
              UNIDOS DE AMÉRICA ($ {formattedTotal}).
            </Text>
          </View>

          {/* Cláusula Cuarta */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA CUARTA. –
            </Text>
            <Text style={contractSharedStyles.paragraph}>
              {WATER_CONTRACT_CLAUSES.clause4Paragraph1}
            </Text>
            <Text style={contractSharedStyles.paragraphTight}>
              {WATER_CONTRACT_CLAUSES.clause4Paragraph2}
            </Text>
          </View>

          {/* Cláusula Quinta */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA QUINTA. – COMPROMISOS DE LA EPAA-AA:
            </Text>
            <Text style={contractSharedStyles.paragraphTight}>
              {WATER_CONTRACT_CLAUSES.clause5Text}
            </Text>
          </View>

          {/* Cláusula Sexta (ítems 1–3) */}
          <View style={contractSharedStyles.sectionBlockLast}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA SEXTA. – COMPROMISOS DEL USUARIO:
            </Text>
            <Text style={contractSharedStyles.paragraphTight}>
              {WATER_CONTRACT_CLAUSES.clause6Intro}
            </Text>
            {WATER_CONTRACT_CLAUSES.clause6ItemsPage1.map((text, index) => (
              <View key={index} style={contractSharedStyles.numberedItemRow}>
                <Text style={contractSharedStyles.numberedItemNum}>
                  {index + 1}.
                </Text>
                <Text style={contractSharedStyles.numberedItemText}>{text}</Text>
              </View>
            ))}
          </View>
        </View>

        <WaterContractFooter />
      </Page>

      {/* ═══════════════════════ PÁGINA 2 DE 3 ═══════════════════════ */}
      <Page size="A4" style={contractSharedStyles.page}>
        <ContractTopWave />
        <ContractInstitutionalHeader
          descriptor={descriptor}
          logoUrl={payload.logoUrl}
        />
        <ContractWatermark />

        <View style={contractSharedStyles.bodyFrame}>
          {/* Cláusula Sexta (ítems 4–9) */}
          <View style={contractSharedStyles.sectionBlock}>
            {WATER_CONTRACT_CLAUSES.clause6ItemsPage2.map((item) => (
              <View key={item.num} style={contractSharedStyles.numberedItemRow}>
                <Text style={contractSharedStyles.numberedItemNum}>
                  {item.num}
                </Text>
                <Text style={contractSharedStyles.numberedItemText}>
                  {item.text}
                </Text>
              </View>
            ))}
          </View>

          {/* Cláusula Séptima */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA SÉPTIMA. – PROHIBICIONES PARA EL USUARIO:
            </Text>
            <Text style={contractSharedStyles.paragraphTight}>
              {WATER_CONTRACT_CLAUSES.clause7Intro}
            </Text>
            {WATER_CONTRACT_CLAUSES.clause7Items.map((text, index) => (
              <View key={index} style={contractSharedStyles.numberedItemRow}>
                <Text style={contractSharedStyles.numberedItemNum}>
                  {index + 1}.
                </Text>
                <Text style={contractSharedStyles.numberedItemText}>{text}</Text>
              </View>
            ))}
          </View>

          {/* Cláusula Octava (ítems 1–4) */}
          <View style={contractSharedStyles.sectionBlockLast}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA OCTAVA. – SANCIONES PARA EL USUARIO:
            </Text>
            <Text style={contractSharedStyles.paragraphTight}>
              {WATER_CONTRACT_CLAUSES.clause8Intro}
            </Text>

            <View style={contractSharedStyles.numberedItemRow}>
              <Text style={contractSharedStyles.numberedItemNum}>1.</Text>
              <Text style={contractSharedStyles.numberedItemText}>
                {WATER_CONTRACT_CLAUSES.clause8Item1}
              </Text>
            </View>

            <View style={contractSharedStyles.numberedItemRow}>
              <Text style={contractSharedStyles.numberedItemNum}>2.</Text>
              <Text style={contractSharedStyles.numberedItemText}>
                {WATER_CONTRACT_CLAUSES.clause8Item2Part1}
              </Text>
            </View>

            {WATER_CONTRACT_CLAUSES.clause8Item2Bullets.map((bullet, idx) => (
              <View key={idx} style={contractSharedStyles.bulletRow}>
                <Text style={contractSharedStyles.bulletDot}>•</Text>
                <Text style={contractSharedStyles.bulletText}>{bullet}</Text>
              </View>
            ))}

            <View style={[contractSharedStyles.numberedItemRow, { marginTop: 2 }]}>
              <Text style={contractSharedStyles.numberedItemNum}> </Text>
              <Text style={contractSharedStyles.numberedItemText}>
                {WATER_CONTRACT_CLAUSES.clause8Item2Part2}
              </Text>
            </View>

            <View style={contractSharedStyles.numberedItemRow}>
              <Text style={contractSharedStyles.numberedItemNum}>3.</Text>
              <View style={{ flex: 1 }}>
                <Text style={contractSharedStyles.paragraphTight}>
                  {WATER_CONTRACT_CLAUSES.clause8Item3Intro}
                </Text>
                <Text
                  style={[
                    contractSharedStyles.paragraphTight,
                    contractSharedStyles.italic
                  ]}
                >
                  {WATER_CONTRACT_CLAUSES.clause8Item3Quote1}
                </Text>
                <Text
                  style={[
                    contractSharedStyles.paragraphTight,
                    contractSharedStyles.italic
                  ]}
                >
                  {WATER_CONTRACT_CLAUSES.clause8Item3Quote2}
                </Text>
              </View>
            </View>

            <View style={contractSharedStyles.numberedItemRow}>
              <Text style={contractSharedStyles.numberedItemNum}>4.</Text>
              <Text style={contractSharedStyles.numberedItemText}>
                {WATER_CONTRACT_CLAUSES.clause8Item4}
              </Text>
            </View>
          </View>
        </View>

        <WaterContractFooter />
      </Page>

      {/* ═══════════════════════ PÁGINA 3 DE 3 ═══════════════════════ */}
      <Page size="A4" style={contractSharedStyles.page}>
        <ContractTopWave />
        <ContractInstitutionalHeader
          descriptor={descriptor}
          logoUrl={payload.logoUrl}
        />
        <ContractWatermark />

        <View style={contractSharedStyles.bodyFrame}>
          {/* Cláusula Octava (ítems 5–9) */}
          <View style={contractSharedStyles.sectionBlock}>
            {WATER_CONTRACT_CLAUSES.clause8ItemsPage3.map((item) => (
              <View key={item.num} style={contractSharedStyles.numberedItemRow}>
                <Text style={contractSharedStyles.numberedItemNum}>
                  {item.num}
                </Text>
                <Text style={contractSharedStyles.numberedItemText}>
                  {item.text}
                </Text>
              </View>
            ))}
          </View>

          {/* Cláusula Novena */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA NOVENA. – TRASPASO DE DOMINIO:
            </Text>
            {WATER_CONTRACT_CLAUSES.clause9Paragraphs.map((paragraph, idx) => (
              <Text key={idx} style={contractSharedStyles.paragraph}>
                {paragraph}
              </Text>
            ))}
          </View>

          {/* Cláusula Décima */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA DÉCIMA. – DECLARACIONES:
            </Text>
            {WATER_CONTRACT_CLAUSES.clause10Paragraphs.map((paragraph, idx) => (
              <Text key={idx} style={contractSharedStyles.paragraph}>
                {paragraph}
              </Text>
            ))}
          </View>

          {/* Fecha y Firmas */}
          <View style={styles.signatureBlock}>
            <Text style={contractSharedStyles.paragraph}>{signingDateLine}</Text>
            <View style={styles.signatureSpacer} />
            <View style={styles.signatureRow}>
              <View style={styles.signatureColLeft}>
                <Text style={styles.signatureNameText}>
                  {payload.delegateName}
                </Text>
                <Text style={styles.signatureRoleText}>
                  DELEGADO(A) DE LA MÁXIMA AUTORIDAD
                </Text>
              </View>
              <View style={styles.signatureColRight}>
                <Text style={styles.signatureNameText}>
                  {payload.applicant.fullName ||
                    '________________________________________'}
                </Text>
                <Text style={styles.signatureRoleText}>USUARIO (A)</Text>
              </View>
            </View>
          </View>
        </View>

        <WaterContractFooter />
      </Page>
    </Document>
  );
}
