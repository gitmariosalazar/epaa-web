/**
 * useNotificationBell — presentation hook (SRP)
 * Manages only the bell dropdown interaction state:
 *  - open/close with outside-click & Escape handling
 *  - active tab (all | unread)
 *
 * Clean Architecture: delegates pure date grouping to Domain (`NotificationQuery`).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  groupNotificationsByDate,
  type NotificationDateGroup
} from '../../domain/model/NotificationQuery';

export type BellTab = 'all' | 'unread';

/** Backwards-compatible exports */
export type NotificationGroup = NotificationDateGroup;
export const groupByDate = groupNotificationsByDate;

export interface UseNotificationBellReturn {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
  tab: BellTab;
  setTab: (t: BellTab) => void;
  panelRef: React.RefObject<HTMLDivElement | null>;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

export const useNotificationBell = (): UseNotificationBellReturn => {
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<BellTab>('all');
  const panelRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      const insidePanel = panelRef.current?.contains(target) ?? false;
      const insideTrigger = triggerRef.current?.contains(target) ?? false;
      if (!insidePanel && !insideTrigger) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const toggle = useCallback(() => setIsOpen((v) => !v), []);

  return { isOpen, open, close, toggle, tab, setTab, panelRef, triggerRef };
};
