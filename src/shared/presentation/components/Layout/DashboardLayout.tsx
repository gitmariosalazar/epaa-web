import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from '../Sidebar/Sidebar';
import { Header } from '../Header/Header';
import { PageSuspenseFallback } from './PageSuspenseFallback';
import { useReadingsAnalyticsPrefetch } from '@/modules/readings/presentation/hooks/useReadingsAnalyticsPrefetch';
import '@/shared/presentation/styles/Layout.css';

export const DashboardLayout: React.FC = () => {
  useReadingsAnalyticsPrefetch();
  const [isCollapsed, setIsCollapsed] = useState(
    () => window.innerWidth < 768
  );

  const toggleSidebar = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setIsCollapsed(true);
      }
    };

    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div
      className={`dashboard-layout ${isCollapsed ? 'dashboard-layout--collapsed' : ''}`}
    >
      <Sidebar isCollapsed={isCollapsed} toggleSidebar={toggleSidebar} />
      <div className="dashboard-content-wrapper">
        <Header />
        <main className="dashboard-main">
          {/* Route-scoped Suspense keeps Sidebar and Header mounted and responsive during lazy chunk loads */}
          <Suspense fallback={<PageSuspenseFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
};
