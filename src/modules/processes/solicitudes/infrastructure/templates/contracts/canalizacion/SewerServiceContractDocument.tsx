/**
 * INFRASTRUCTURE TEMPLATE STRATEGY — SewerServiceContractTemplate (EPAA-AA-FCO-08)
 *
 * Faithful 2-page PDF rendering of `docs/contracts/ContratoCanalizacion.doc`
 * ("FORMATO DE CONTRATO DE CANALIZACIÓN", Código EPAA-AA-FCO-08, Versión 00),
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
  formatSewerContractSigningDate,
  formatUsdAmount,
  formatUsdAmountToSpanishWords
} from '../../../../domain/formatters/SpanishCurrencyWordsFormatter';
import {
  ContractInstitutionalHeader,
  ContractTopWave,
  ContractWatermark,
  SewerContractFooter
} from '../shared/contractInstitutionalHeader';
import { CONTRACT_COLORS, contractSharedStyles } from '../shared/contractSharedStyles';
import { SEWER_CONTRACT_CLAUSES } from '../shared/contractVerbatimTexts';

const styles = StyleSheet.create({
  bannerRow: {
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 3.5,
    paddingHorizontal: 6,
    alignItems: 'center'
  },
  bannerText: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.6,
    textAlign: 'center'
  },
  contractNumberRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark
  },
  contractNumberLeft: {
    width: '61%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 3,
    paddingHorizontal: 6,
    alignItems: 'center'
  },
  contractNumberRight: {
    width: '39%',
    paddingVertical: 3,
    paddingHorizontal: 8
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
    width: '40%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 3,
    paddingHorizontal: 6
  },
  userColId: {
    width: '21%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 3,
    paddingHorizontal: 6
  },
  userColPhone: {
    width: '39%',
    paddingVertical: 3,
    paddingHorizontal: 6
  },
  personTypeLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 1.5,
    fontSize: 7.8
  },
  locationTable: {
    width: '72%',
    alignSelf: 'center',
    borderWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    marginVertical: 5
  },
  locationRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark
  },
  locationRowLast: {
    flexDirection: 'row'
  },
  locationLabelCell: {
    width: '28%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 2.5,
    paddingHorizontal: 5,
    fontFamily: 'Helvetica-Bold',
    fontSize: 8
  },
  locationValueCell: {
    width: '72%',
    paddingVertical: 2.5,
    paddingHorizontal: 6,
    fontSize: 8
  },
  paymentTable: {
    width: '78%',
    alignSelf: 'center',
    borderWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    marginVertical: 5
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
    width: '46%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 2.5,
    paddingHorizontal: 6,
    fontSize: 8.4
  },
  paymentValueCell: {
    width: '54%',
    paddingVertical: 2.5,
    paddingHorizontal: 8,
    fontSize: 8.4,
    textAlign: 'right'
  },
  sonLine: {
    marginTop: 4,
    fontSize: 8.5
  },
  signatureBlock: {
    paddingTop: 12,
    paddingBottom: 8,
    paddingHorizontal: 10
  },
  dateRightLine: {
    textAlign: 'right',
    fontSize: 8.4,
    marginBottom: 42
  },
  signatureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end'
  },
  signatureColLeft: {
    width: '48%',
    alignItems: 'center'
  },
  signatureColRight: {
    width: '48%',
    alignItems: 'center'
  },
  signatureNameText: {
    fontSize: 8.2,
    marginBottom: 2,
    textAlign: 'center'
  },
  signatureRoleText: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.2,
    textAlign: 'center'
  }
});

export function createSewerServiceContractDocument(
  payload: ServiceContractDocumentPayload
): React.ReactElement<DocumentProps> {
  const descriptor = SERVICE_CONTRACT_DESCRIPTORS.CANALIZACION;
  const rightsAmount =
    payload.financial.connectionFee + payload.financial.installationCost;
  const totalAmount = payload.financial.sewerGrandTotal;
  const totalWords = formatUsdAmountToSpanishWords(totalAmount);
  const formattedTotal = formatUsdAmount(totalAmount);
  const signingDateLine = formatSewerContractSigningDate(payload.issueDate);

  const isNatural = payload.applicant.personType === 'NATURAL';

  return (
    <Document
      title={`${descriptor.headerTitle} Nro. ${payload.contractNumber}`}
      author="EPAA-AA Jefatura de Comercialización"
      subject={`Solicitud ${payload.solicitudNumero}`}
    >
      {/* ═══════════════════════ PÁGINA 1 DE 2 ═══════════════════════ */}
      <Page size="A4" style={contractSharedStyles.page}>
        <ContractTopWave />
        <ContractInstitutionalHeader
          descriptor={descriptor}
          logoUrl={payload.logoUrl}
        />
        <ContractWatermark />

        <View style={contractSharedStyles.bodyFrame}>
          {/* Título Empresa */}
          <View style={styles.bannerRow}>
            <Text style={styles.bannerText}>
              EMPRESA PÚBLICA DE AGUA POTABLE Y ALCANTARILLADO{'\n'}DE ANTONIO
              ANTE
            </Text>
          </View>

          {/* Contrato de Canalización / Nro */}
          <View style={styles.contractNumberRow}>
            <View style={styles.contractNumberLeft}>
              <Text style={contractSharedStyles.bold}>
                CONTRATO DE CANALIZACIÓN
              </Text>
            </View>
            <View style={styles.contractNumberRight}>
              <Text style={contractSharedStyles.bold}>
                Nro. {payload.contractNumber}
              </Text>
            </View>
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
              <Text style={{ marginTop: 2 }}>NOMBRE DEL USUARIO:</Text>
            </View>
            <View style={styles.userColId}>
              <Text>CÉDULA / PASAPORTE/</Text>
            </View>
            <View style={styles.userColPhone}>
              <Text>NRO CELULAR/ TELF.</Text>
              <Text>DOMICILIO:</Text>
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
          </View>

          {/* Cláusulas Primera, Segunda y Tercera */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.paragraph}>
              Los comparecientes en forma libre y voluntaria convienen en
              suscribir el presente{' '}
              <Text style={contractSharedStyles.bold}>
                CONTRATO DE SERVICIO DE CANALIZACIÓN
              </Text>
              , al tenor de las siguientes cláusulas:
            </Text>

            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA PRIMERA. -
            </Text>
            {SEWER_CONTRACT_CLAUSES.clause1Paragraphs.map((paragraph, idx) => (
              <Text key={idx} style={contractSharedStyles.paragraph}>
                {paragraph}
              </Text>
            ))}

            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA SEGUNDA. –
            </Text>
            <Text style={contractSharedStyles.paragraphTight}>
              {SEWER_CONTRACT_CLAUSES.clause2Intro}
            </Text>

            <View style={styles.locationTable}>
              <View style={styles.locationRow}>
                <Text style={styles.locationLabelCell}>PARROQUIA</Text>
                <Text style={styles.locationValueCell}>
                  {payload.location.parish || '—'}
                </Text>
              </View>
              <View style={styles.locationRow}>
                <Text style={styles.locationLabelCell}>SECTOR</Text>
                <Text style={styles.locationValueCell}>
                  {payload.location.sector || '—'}
                </Text>
              </View>
              <View style={styles.locationRow}>
                <Text style={styles.locationLabelCell}>CALLE</Text>
                <Text style={styles.locationValueCell}>
                  {payload.location.street || '—'}
                </Text>
              </View>
              <View style={styles.locationRow}>
                <Text style={styles.locationLabelCell}>REFERENCIA</Text>
                <Text style={styles.locationValueCell}>
                  {payload.location.reference || '—'}
                </Text>
              </View>
              <View style={styles.locationRowLast}>
                <Text style={styles.locationLabelCell}>DIMENSIÓN</Text>
                <Text style={styles.locationValueCell}>
                  {payload.technical.sewerDimension || '—'}
                </Text>
              </View>
            </View>

            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA TERCERA. – FORMA DE PAGO:
            </Text>
            <Text style={contractSharedStyles.paragraphTight}>
              {SEWER_CONTRACT_CLAUSES.clause3Intro}
            </Text>

            <View style={styles.paymentTable}>
              <View style={styles.paymentRow}>
                <Text style={styles.paymentLabelCell}>DERECHOS</Text>
                <Text style={styles.paymentValueCell}>
                  $ {formatUsdAmount(rightsAmount)} USD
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

            <Text style={styles.sonLine}>
              SON{' '}
              <Text style={contractSharedStyles.bold}>
                {totalWords} ($ {formattedTotal})
              </Text>{' '}
              DÓLARES
            </Text>
          </View>

          {/* Cláusula Cuarta */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA CUARTA. –
            </Text>
            <Text style={contractSharedStyles.paragraphTight}>
              {SEWER_CONTRACT_CLAUSES.clause4Text}
            </Text>
          </View>

          {/* Cláusula Quinta */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA QUINTA. – COMPROMISOS DEL USUARIO (A):
            </Text>
            {SEWER_CONTRACT_CLAUSES.clause5Items.map((item, idx) => (
              <View key={idx} style={contractSharedStyles.numberedItemRow}>
                <Text style={contractSharedStyles.numberedItemNum}>
                  {idx + 1}.
                </Text>
                <Text style={contractSharedStyles.numberedItemText}>{item}</Text>
              </View>
            ))}
          </View>

          {/* Cláusula Sexta */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA SEXTA. – PROHIBICIONES PARA EL USUARIO (A):
            </Text>
            <Text style={contractSharedStyles.paragraphTight}>
              {SEWER_CONTRACT_CLAUSES.clause6Text}
            </Text>
          </View>

          {/* Cláusula Séptima */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA SÉPTIMA. – SANCIONES PARA EL USUARIO (A):
            </Text>
            {SEWER_CONTRACT_CLAUSES.clause7Paragraphs.map((paragraph, idx) => (
              <Text key={idx} style={contractSharedStyles.paragraphTight}>
                {paragraph}
              </Text>
            ))}
          </View>

          {/* Cláusula Octava (inicio) */}
          <View style={contractSharedStyles.sectionBlockLast}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA OCTAVA. – TRASPASO DE DOMINIO:
            </Text>
            <Text style={contractSharedStyles.paragraphTight}>
              {SEWER_CONTRACT_CLAUSES.clause8Page1Lead}
            </Text>
          </View>
        </View>

        <SewerContractFooter />
      </Page>

      {/* ═══════════════════════ PÁGINA 2 DE 2 ═══════════════════════ */}
      <Page size="A4" style={contractSharedStyles.page}>
        <ContractTopWave />
        <ContractInstitutionalHeader
          descriptor={descriptor}
          logoUrl={payload.logoUrl}
        />
        <ContractWatermark />

        <View style={contractSharedStyles.bodyFrame}>
          {/* Cláusula Octava (continuación) */}
          <View style={contractSharedStyles.sectionBlock}>
            {SEWER_CONTRACT_CLAUSES.clause8Page2Paragraphs.map(
              (paragraph, idx) => (
                <Text key={idx} style={contractSharedStyles.paragraph}>
                  {paragraph}
                </Text>
              )
            )}
          </View>

          {/* Cláusula Novena */}
          <View style={contractSharedStyles.sectionBlock}>
            <Text style={contractSharedStyles.clauseHeading}>
              CLÁUSULA NOVENA. – DECLARACIONES:
            </Text>
            {SEWER_CONTRACT_CLAUSES.clause9Paragraphs.map((paragraph, idx) => (
              <Text key={idx} style={contractSharedStyles.paragraph}>
                {paragraph}
              </Text>
            ))}
          </View>

          {/* Fecha y Firmas */}
          <View style={styles.signatureBlock}>
            <Text style={styles.dateRightLine}>{signingDateLine}</Text>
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

        <SewerContractFooter />
      </Page>
    </Document>
  );
}
