/**
 * INFRASTRUCTURE — Shared Contract PDF Styles (EPAA-AA Institutional Design System)
 *
 * Shared typography, colors, header/footer layout, borders, and table primitives
 * for official EPAA-AA legal service contracts (`EPAA-AA-FCO-07` & `EPAA-AA-FCO-08`).
 * Strict TypeScript: zero `any`.
 */

import { StyleSheet } from '@react-pdf/renderer';

export const CONTRACT_COLORS = Object.freeze({
  epaaNavy: '#0f4c81',
  epaaCyan: '#009fe3',
  antonioAnteRed: '#c81e1e',
  antonioAnteGreen: '#1f7a4c',
  borderDark: '#262626',
  textDark: '#111827',
  textMuted: '#4b5563',
  watermarkFill: '#e8f3fa',
  white: '#ffffff'
});

export const contractSharedStyles = StyleSheet.create({
  page: {
    paddingTop: 102,
    paddingBottom: 64,
    paddingHorizontal: 38,
    fontFamily: 'Helvetica',
    fontSize: 8.2,
    lineHeight: 1.32,
    color: CONTRACT_COLORS.textDark,
    backgroundColor: CONTRACT_COLORS.white
  },
  // ── Fixed Top Decorative Wave ──
  topWaveContainer: {
    position: 'absolute',
    top: 0,
    left: 28,
    right: 28,
    height: 36
  },
  // ── Fixed Institutional Header Table ──
  headerWrapper: {
    position: 'absolute',
    top: 24,
    left: 38,
    right: 38
  },
  headerTable: {
    flexDirection: 'row',
    borderWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    backgroundColor: CONTRACT_COLORS.white
  },
  headerLogoCell: {
    width: '18%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4
  },
  headerLogoImg: {
    width: 74,
    height: 34,
    objectFit: 'contain'
  },
  headerCenterCol: {
    width: '56%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark
  },
  headerInstitutionRow: {
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 34
  },
  headerInstitutionText: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 10.2,
    textAlign: 'center',
    lineHeight: 1.2,
    color: CONTRACT_COLORS.textDark
  },
  headerSubRow: {
    paddingVertical: 2.5,
    paddingHorizontal: 6,
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    alignItems: 'center'
  },
  headerTitleRow: {
    paddingVertical: 2.5,
    paddingHorizontal: 6,
    alignItems: 'center'
  },
  headerSubText: {
    fontSize: 8.8,
    textAlign: 'center',
    color: CONTRACT_COLORS.textDark
  },
  headerMetaCol: {
    width: '26%'
  },
  headerMetaRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark
  },
  headerMetaRowLast: {
    flexDirection: 'row'
  },
  headerMetaLabel: {
    width: '44%',
    borderRightWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 2,
    paddingHorizontal: 3,
    fontSize: 6.8,
    textAlign: 'center',
    justifyContent: 'center'
  },
  headerMetaValue: {
    width: '56%',
    paddingVertical: 2,
    paddingHorizontal: 3,
    fontSize: 6.8,
    textAlign: 'center',
    justifyContent: 'center'
  },
  // ── Fixed Watermark ──
  watermarkContainer: {
    position: 'absolute',
    top: 235,
    left: 65,
    right: 65,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.5
  },
  // ── Main Outer Frame ──
  bodyFrame: {
    borderWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark
  },
  sectionBlock: {
    borderBottomWidth: 0.8,
    borderColor: CONTRACT_COLORS.borderDark,
    paddingVertical: 4,
    paddingHorizontal: 7
  },
  sectionBlockLast: {
    paddingVertical: 4,
    paddingHorizontal: 7
  },
  // ── Typography Helpers ──
  bold: {
    fontFamily: 'Helvetica-Bold'
  },
  italic: {
    fontFamily: 'Helvetica-Oblique'
  },
  paragraph: {
    textAlign: 'justify',
    marginBottom: 4
  },
  paragraphTight: {
    textAlign: 'justify',
    marginBottom: 2.5
  },
  clauseHeading: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8.2,
    marginBottom: 2
  },
  numberedItemRow: {
    flexDirection: 'row',
    marginBottom: 2.5,
    paddingLeft: 8
  },
  numberedItemNum: {
    width: 15,
    fontSize: 8.1
  },
  numberedItemText: {
    flex: 1,
    textAlign: 'justify',
    fontSize: 8.1
  },
  bulletRow: {
    flexDirection: 'row',
    marginBottom: 1.5,
    paddingLeft: 26
  },
  bulletDot: {
    width: 10,
    fontSize: 8.1
  },
  bulletText: {
    flex: 1,
    textAlign: 'justify',
    fontSize: 8.1
  },
  // ── Fixed Footers ──
  waterFooterWrapper: {
    position: 'absolute',
    bottom: 14,
    left: 38,
    right: 38
  },
  waterFooterRedRule: {
    height: 1.4,
    backgroundColor: CONTRACT_COLORS.antonioAnteRed,
    marginBottom: 6
  },
  waterFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  waterFooterBrandBox: {
    width: '54%'
  },
  waterFooterBrandTitle: {
    fontFamily: 'Helvetica-BoldOblique',
    fontSize: 13.5,
    color: CONTRACT_COLORS.antonioAnteRed,
    letterSpacing: 0.4
  },
  waterFooterBrandSub: {
    fontFamily: 'Helvetica-BoldOblique',
    fontSize: 8.5,
    color: CONTRACT_COLORS.antonioAnteGreen,
    marginTop: -1
  },
  waterFooterContactBox: {
    width: '44%',
    alignItems: 'flex-start'
  },
  waterFooterContactLine: {
    fontSize: 6.8,
    color: CONTRACT_COLORS.textMuted,
    lineHeight: 1.25
  },
  sewerFooterWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 28,
    right: 28,
    height: 54
  },
  sewerFooterContactOverlay: {
    position: 'absolute',
    right: 12,
    top: 4,
    alignItems: 'flex-end'
  },
  sewerFooterContactText: {
    fontSize: 7.2,
    color: CONTRACT_COLORS.epaaNavy,
    lineHeight: 1.25
  }
});
