/**
 * INFRASTRUCTURE — Shared Institutional Header, Watermark & Footers
 *
 * Reusable `@react-pdf/renderer` primitives shared across all EPAA-AA service
 * contract templates (`EPAA-AA-FCO-07` & `EPAA-AA-FCO-08`).
 * Strict TypeScript: zero `any`.
 */

import React from 'react';
import { Image, Path, Svg, Text, View } from '@react-pdf/renderer';
import type { ContractTemplateDescriptor } from '../../../../domain/models/ServiceContractDocument';
import { CONTRACT_COLORS, contractSharedStyles } from './contractSharedStyles';

export interface ContractInstitutionalHeaderProps {
  readonly descriptor: ContractTemplateDescriptor;
  readonly logoUrl: string;
}

export const ContractTopWave: React.FC = () => (
  <View style={contractSharedStyles.topWaveContainer} fixed>
    <Svg viewBox="0 0 600 40" width="100%" height="36">
      <Path
        d="M 0 0 L 600 0 L 600 32 C 460 12 220 2 0 10 Z"
        fill={CONTRACT_COLORS.epaaNavy}
      />
      <Path
        d="M 0 4 C 210 -2 430 6 600 22 L 600 34 C 425 14 210 6 0 12 Z"
        fill={CONTRACT_COLORS.epaaCyan}
        opacity={0.75}
      />
    </Svg>
  </View>
);

export const ContractInstitutionalHeader: React.FC<
  ContractInstitutionalHeaderProps
> = ({ descriptor, logoUrl }) => (
  <View style={contractSharedStyles.headerWrapper} fixed>
    <View style={contractSharedStyles.headerTable}>
      <View style={contractSharedStyles.headerLogoCell}>
        {logoUrl ? (
          <Image src={logoUrl} style={contractSharedStyles.headerLogoImg} />
        ) : (
          <Text style={contractSharedStyles.bold}>EPAA-AA</Text>
        )}
      </View>

      <View style={contractSharedStyles.headerCenterCol}>
        <View style={contractSharedStyles.headerInstitutionRow}>
          <Text style={contractSharedStyles.headerInstitutionText}>
            EMPRESA PUBLICA DE AGUA POTABLE Y{'\n'}ALCANTARILLADO DE ANTONIO
            ANTE
          </Text>
        </View>
        <View style={contractSharedStyles.headerSubRow}>
          <Text style={contractSharedStyles.headerSubText}>
            JEFATURA DE COMERCIALIZACIÓN
          </Text>
        </View>
        <View style={contractSharedStyles.headerTitleRow}>
          <Text style={contractSharedStyles.headerSubText}>
            {descriptor.headerTitle}
          </Text>
        </View>
      </View>

      <View style={contractSharedStyles.headerMetaCol}>
        <View style={contractSharedStyles.headerMetaRow}>
          <Text style={contractSharedStyles.headerMetaLabel}>CÓDIGO:</Text>
          <Text style={contractSharedStyles.headerMetaValue}>
            {descriptor.code}
          </Text>
        </View>
        <View style={contractSharedStyles.headerMetaRow}>
          <Text style={contractSharedStyles.headerMetaLabel}>FECHA:</Text>
          <Text style={contractSharedStyles.headerMetaValue}>
            {descriptor.documentDate}
          </Text>
        </View>
        <View style={contractSharedStyles.headerMetaRow}>
          <Text style={contractSharedStyles.headerMetaLabel}>VERSIÓN:</Text>
          <Text style={contractSharedStyles.headerMetaValue}>
            {descriptor.version}
          </Text>
        </View>
        <View style={contractSharedStyles.headerMetaRowLast}>
          <Text style={contractSharedStyles.headerMetaLabel}>PÁGINA:</Text>
          <Text
            style={contractSharedStyles.headerMetaValue}
            render={({ pageNumber, totalPages }) =>
              `${pageNumber} DE ${totalPages}`
            }
          />
        </View>
      </View>
    </View>
  </View>
);

export const ContractWatermark: React.FC = () => (
  <View style={contractSharedStyles.watermarkContainer} fixed>
    <Svg viewBox="0 0 420 200" width="380" height="180">
      <Path
        d="M 55 170 L 128 22 L 154 22 L 222 170 L 190 170 L 173 130 L 104 130 L 86 170 Z M 115 104 L 162 104 L 139 50 Z"
        fill={CONTRACT_COLORS.watermarkFill}
      />
      <Path
        d="M 218 170 L 291 22 L 317 22 L 385 170 L 353 170 L 336 130 L 267 130 L 249 170 Z M 278 104 L 325 104 L 302 50 Z"
        fill={CONTRACT_COLORS.watermarkFill}
      />
      <Path
        d="M 25 135 C 145 102 275 112 398 92 C 282 126 150 118 25 144 Z"
        fill={CONTRACT_COLORS.white}
      />
    </Svg>
  </View>
);

export const WaterContractFooter: React.FC = () => (
  <View style={contractSharedStyles.waterFooterWrapper} fixed>
    <View style={contractSharedStyles.waterFooterRedRule} />
    <View style={contractSharedStyles.waterFooterRow}>
      <View style={contractSharedStyles.waterFooterBrandBox}>
        <Text style={contractSharedStyles.waterFooterBrandTitle}>
          ANTONIO ANTE
        </Text>
        <Text style={contractSharedStyles.waterFooterBrandSub}>
          Tierra de emprendedores
        </Text>
      </View>
      <View style={contractSharedStyles.waterFooterContactBox}>
        <Text style={contractSharedStyles.waterFooterContactLine}>
          Atuntaqui-Ecuador
        </Text>
        <Text style={contractSharedStyles.waterFooterContactLine}>
          Calle Bolívar y González Suárez esq.
        </Text>
        <Text style={contractSharedStyles.waterFooterContactLine}>
          Telf.: (+593) 062 906 823
        </Text>
        <Text style={contractSharedStyles.waterFooterContactLine}>
          www.epaa.gob.ec
        </Text>
        <Text style={contractSharedStyles.waterFooterContactLine}>
          email: epaaaa@epaa.gob.ec.
        </Text>
      </View>
    </View>
  </View>
);

export const SewerContractFooter: React.FC = () => (
  <View style={contractSharedStyles.sewerFooterWrapper} fixed>
    <Svg viewBox="0 0 600 54" width="100%" height="54">
      <Path
        d="M 0 2 C 130 34 320 44 600 42 L 600 54 L 0 54 Z"
        fill={CONTRACT_COLORS.epaaNavy}
      />
      <Path
        d="M 0 10 C 145 38 335 46 600 44 L 600 54 L 0 54 Z"
        fill={CONTRACT_COLORS.epaaCyan}
        opacity={0.55}
      />
    </Svg>
    <View style={contractSharedStyles.sewerFooterContactOverlay}>
      <Text style={contractSharedStyles.sewerFooterContactText}>
        Calle Bolívar y González Suárez esq. / Telf: (06)290-6823 Ext. 101.
      </Text>
      <Text style={contractSharedStyles.sewerFooterContactText}>
        www.epaa.gob.ec / Atuntaqui - Ecuador
      </Text>
    </View>
  </View>
);
