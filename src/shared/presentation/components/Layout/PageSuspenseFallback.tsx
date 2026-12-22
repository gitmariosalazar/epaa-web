import React from 'react';
import { CircularProgress } from '@/shared/presentation/components/CircularProgress';

/**
 * Shared route-level Suspense fallback (SRP).
 * Used both at the shell outlet boundary (DashboardLayout) and top-level public routes
 * so lazy route transitions never unmount the Sidebar or Header.
 */
export const PageSuspenseFallback: React.FC = React.memo(() => (
  <div className="circular-progress">
    <CircularProgress />
  </div>
));

PageSuspenseFallback.displayName = 'PageSuspenseFallback';
