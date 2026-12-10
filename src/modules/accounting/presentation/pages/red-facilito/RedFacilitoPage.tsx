import React from 'react';
import '../../styles/entry-data/EntryDataPage.css';
import { Tabs } from '@/shared/presentation/components/Tabs';
import { PageLayout } from '@/shared/presentation/components/Layout/PageLayout';
import {
  CircularProgress,
  useSimulatedProgress
} from '@/shared/presentation/components/CircularProgress';
import { useRedFacilitoViewModel } from '../../hooks/red-facilito/useRedFacilitoViewModel';
import { RedFacilitoFilters } from '../../components/red-facilito/RedFacilitoFilters';
import { RedFacilitoDashboard } from '../../components/red-facilito/RedFacilitoDashboard';
import { RedFacilitoDetailTable } from '../../components/red-facilito/RedFacilitoDetailTable';

export const RedFacilitoPage: React.FC = () => {
  const {
    t,
    tabs,
    activeTab,
    setActiveTab,
    date,
    setDate,
    isLoading,
    error,
    searchQuery,
    setSearchQuery,
    selectedTitleCode,
    setSelectedTitleCode,
    titleCodeList,
    selectedPaymentMethod,
    setSelectedPaymentMethod,
    paymentMethodList,
    selectedValidation,
    setSelectedValidation,
    sortConfig,
    filteredGrouped,
    filteredDetail,
    handleFetch,
    handleSort,
    setShowDetailPdfPreview,
    DetailPdfPreviewModal
  } = useRedFacilitoViewModel();

  const loadingProgress = useSimulatedProgress(isLoading);

  return (
    <PageLayout
      className="reading-images-page"
      header={
        <Tabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
      }
      filters={
        <RedFacilitoFilters
          activeTab={activeTab}
          date={date}
          onDateChange={setDate}
          onFetch={handleFetch}
          isLoading={isLoading}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          selectedTitleCode={selectedTitleCode}
          onTitleCodeChange={setSelectedTitleCode}
          titleCodeList={titleCodeList}
          selectedPaymentMethod={selectedPaymentMethod}
          onPaymentMethodChange={setSelectedPaymentMethod}
          paymentMethodList={paymentMethodList}
          selectedValidation={selectedValidation}
          onValidationChange={setSelectedValidation}
        />
      }
    >
      {error ? (
        <div className="entry-data-error">
          <div className="entry-data-error-dot" />
          <span className="entry-data-error-text">{error}</span>
        </div>
      ) : isLoading ? (
        <div className="entry-data-loading">
          <CircularProgress
            progress={loadingProgress}
            size={112}
            strokeWidth={9}
            label={t('common.loading', 'Cargando...')}
          />
        </div>
      ) : activeTab === 'dashboard' ? (
        <RedFacilitoDashboard
          data={filteredGrouped}
          selectedDate={date}
          isLoading={false}
          onSort={handleSort}
          sortConfig={sortConfig}
        />
      ) : (
        <RedFacilitoDetailTable
          data={filteredDetail}
          isLoading={false}
          onSort={handleSort}
          sortConfig={sortConfig}
          onExportPdf={() => setShowDetailPdfPreview(true)}
        />
      )}

      {DetailPdfPreviewModal}
    </PageLayout>
  );
};
