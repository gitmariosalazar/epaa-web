// ──────────────────────────────────────────────────────────────────────────────
// SidebarItem — Presentation Layer
//
// SOLID:
//  S — Distinct responsibilities: NavIcon, FlyoutMenuHeader, FlyoutMenuItem,
//      SidebarLeafItem (no location subscription), and SidebarBranchItem.
//  O — Uses recursive domain matcher `hasActiveDescendant` for arbitrary depth.
//  L — FlyoutMenuItem substitutes SidebarItem cleanly in flyout contexts.
//  I — Minimal, purpose-specific props interfaces.
//  D — Depends on NavItem domain abstraction and pure navigation matchers.
//
// Performance:
//  - Leaf items do NOT subscribe to `useLocation()` or `useMuiTheme()`.
//  - Portal `<Menu>` and `<Popover>` trees are mounted only while open.
//  - All sub-components are memoized with `React.memo`.
// ──────────────────────────────────────────────────────────────────────────────

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
  List,
  Tooltip,
  Menu,
  MenuItem,
  Typography,
  Box,
  Divider,
  Popover
} from '@mui/material';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { NavItem } from '@/shared/domain/models/Navigation';
import {
  getNavItemKey,
  hasActiveDescendant
} from '@/shared/domain/utils/navigationMatchers';

// ── Constants ─────────────────────────────────────────────────────────────────

const FLYOUT_CLOSE_DELAY_MS = 120;
const NAV_LINK_STYLE: React.CSSProperties = {
  textDecoration: 'none',
  color: 'inherit',
  display: 'block'
};

// ── Interfaces ────────────────────────────────────────────────────────────────

interface SidebarItemProps {
  item: NavItem;
  isCollapsed: boolean;
  level?: number;
}

interface FlyoutMenuItemProps {
  item: NavItem;
  onClose: () => void;
  pathname: string;
}

// ── NavIcon — Single Responsibility: renders any icon type ───────────────────

const NavIcon: React.FC<{ icon: NavItem['icon']; size?: number }> = React.memo(
  ({ icon, size = 16 }) => {
    if (!icon) return null;
    if (
      typeof icon === 'function' ||
      (typeof icon === 'object' && !React.isValidElement(icon))
    ) {
      const IconComp = icon as React.ElementType;
      return <IconComp size={size} />;
    }
    return <>{icon}</>;
  }
);

NavIcon.displayName = 'NavIcon';

// ── FlyoutMenuHeader — Section label inside a Portal flyout ──────────────────

const FlyoutMenuHeader: React.FC<{ title: string }> = React.memo(
  ({ title }) => (
    <>
      <Typography
        variant="caption"
        sx={{
          px: 1.5,
          pt: 0.75,
          pb: 0.5,
          display: 'block',
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.09em',
          color: 'text.secondary',
          opacity: 0.75,
          userSelect: 'none'
        }}
      >
        {title}
      </Typography>
      <Divider sx={{ mb: 0.5 }} />
    </>
  )
);

FlyoutMenuHeader.displayName = 'FlyoutMenuHeader';

// ── FlyoutMenuItem — Recursive item inside a Portal flyout menu ───────────────

const FlyoutMenuItem: React.FC<FlyoutMenuItemProps> = React.memo(
  ({ item, onClose, pathname }) => {
    const [nestedAnchor, setNestedAnchor] = useState<HTMLElement | null>(null);
    const nestedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const openNested = useCallback((e: React.MouseEvent<HTMLElement>) => {
      if (nestedTimerRef.current) clearTimeout(nestedTimerRef.current);
      setNestedAnchor(e.currentTarget);
    }, []);

    const startCloseNested = useCallback(() => {
      nestedTimerRef.current = setTimeout(
        () => setNestedAnchor(null),
        FLYOUT_CLOSE_DELAY_MS
      );
    }, []);

    const cancelCloseNested = useCallback(() => {
      if (nestedTimerRef.current) clearTimeout(nestedTimerRef.current);
    }, []);

    const closeNested = useCallback(() => setNestedAnchor(null), []);

    useEffect(
      () => () => {
        if (nestedTimerRef.current) clearTimeout(nestedTimerRef.current);
      },
      []
    );

    if (item.subItems?.length) {
      const hasActiveChild = hasActiveDescendant(item, pathname);

      return (
        <>
          <MenuItem
            onMouseEnter={openNested}
            onMouseLeave={startCloseNested}
            selected={hasActiveChild}
            sx={{ justifyContent: 'space-between', pr: 1 }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <NavIcon icon={item.icon} />
              {item.label}
            </Box>
            <ChevronRight size={14} style={{ opacity: 0.5, flexShrink: 0 }} />
          </MenuItem>

          {/* Portal-based cascade mounted only when active */}
          {nestedAnchor && (
            <Popover
              open
              anchorEl={nestedAnchor}
              anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'left' }}
              onClose={closeNested}
              disablePortal={false}
              disableRestoreFocus
              transitionDuration={100}
              slotProps={{
                paper: {
                  elevation: 6,
                  sx: {
                    borderRadius: 2,
                    minWidth: 210,
                    backgroundImage: 'none'
                  }
                },
                root: { sx: { pointerEvents: 'none' } }
              }}
              sx={{ pointerEvents: 'none' }}
            >
              <Box
                onMouseEnter={cancelCloseNested}
                onMouseLeave={startCloseNested}
                sx={{ p: 0.5, pointerEvents: 'auto' }}
              >
                <FlyoutMenuHeader title={item.label} />
                {item.subItems.map((subItem, idx) => (
                  <FlyoutMenuItem
                    key={getNavItemKey(subItem, idx)}
                    item={subItem}
                    onClose={onClose}
                    pathname={pathname}
                  />
                ))}
              </Box>
            </Popover>
          )}
        </>
      );
    }

    // Leaf item: navigates directly
    return (
      <NavLink to={item.to!} end onClick={onClose} style={NAV_LINK_STYLE}>
        {({ isActive }) => (
          <MenuItem selected={isActive} sx={{ gap: 1 }}>
            <NavIcon icon={item.icon} />
            {item.label}
          </MenuItem>
        )}
      </NavLink>
    );
  }
);

FlyoutMenuItem.displayName = 'FlyoutMenuItem';

// ── SidebarLeafItem — Leaf navigation item (no useLocation subscription) ─────

const SidebarLeafItem: React.FC<SidebarItemProps> = React.memo(
  ({ item, isCollapsed, level = 0 }) => {
    if (isCollapsed && level === 0) {
      return (
        <Tooltip title={item.label} placement="right" arrow>
          <NavLink to={item.to!} end style={NAV_LINK_STYLE}>
            {({ isActive }) => (
              <ListItemButton
                selected={isActive}
                sx={{
                  justifyContent: 'center',
                  px: 1,
                  py: 1,
                  '&.Mui-selected': {
                    color: 'primary.main',
                    bgcolor: 'action.selected',
                    borderLeft: '3px solid',
                    borderLeftColor: 'primary.main'
                  }
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 0,
                    color: 'inherit',
                    justifyContent: 'center'
                  }}
                >
                  <NavIcon icon={item.icon} />
                </ListItemIcon>
              </ListItemButton>
            )}
          </NavLink>
        </Tooltip>
      );
    }

    const paddingLeftRem = level > 0 ? 1 + level * 0.75 : 1;

    return (
      <NavLink to={item.to!} end style={NAV_LINK_STYLE}>
        {({ isActive }) => (
          <ListItemButton
            selected={isActive}
            sx={{
              minHeight: 28,
              mx: 1,
              my: 0.25,
              borderRadius: 1.5,
              px: 1,
              py: 0.25,
              pl: paddingLeftRem,
              color: 'text.secondary',
              '&:hover': { color: 'text.primary' },
              '&.Mui-selected': {
                color: 'primary.main',
                bgcolor: 'action.selected',
                borderLeft: '3px solid',
                borderLeftColor: 'primary.main',
                pl: `calc(${paddingLeftRem}rem - 3px)`
              },
              '&.Mui-selected:hover': { bgcolor: 'action.selected' }
            }}
          >
            <ListItemIcon sx={{ minWidth: 28, color: 'inherit' }}>
              <NavIcon icon={item.icon} size={level > 0 ? 14 : 16} />
            </ListItemIcon>
            <ListItemText
              primary={item.label}
              slotProps={{
                primary: {
                  sx: {
                    fontSize: level > 0 ? '0.8125rem' : '0.875rem',
                    fontWeight: 500,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }
                }
              }}
            />
          </ListItemButton>
        )}
      </NavLink>
    );
  }
);

SidebarLeafItem.displayName = 'SidebarLeafItem';

// ── SidebarBranchItem — Parent item with expandable/flyout sub-items ─────────

const SidebarBranchItem: React.FC<SidebarItemProps> = React.memo(
  ({ item, isCollapsed, level = 0 }) => {
    const { pathname } = useLocation();
    const isActiveParent = hasActiveDescendant(item, pathname);

    const [isExpanded, setIsExpanded] = useState(
      () => isActiveParent && !isCollapsed
    );
    const [flyoutAnchor, setFlyoutAnchor] = useState<HTMLElement | null>(null);
    const flyoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
      if (isActiveParent && !isCollapsed) {
        setIsExpanded(true);
      }
    }, [isActiveParent, isCollapsed]);

    const toggleExpanded = useCallback(() => {
      setIsExpanded((prev) => !prev);
    }, []);

    const openFlyout = useCallback((e: React.MouseEvent<HTMLElement>) => {
      if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
      setFlyoutAnchor(e.currentTarget);
    }, []);

    const startCloseFlyout = useCallback(() => {
      flyoutTimerRef.current = setTimeout(
        () => setFlyoutAnchor(null),
        FLYOUT_CLOSE_DELAY_MS
      );
    }, []);

    const cancelCloseFlyout = useCallback(() => {
      if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
    }, []);

    const closeFlyout = useCallback(() => setFlyoutAnchor(null), []);

    useEffect(
      () => () => {
        if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
      },
      []
    );

    // Collapsed root: icon only, Portal flyout mounted on demand
    if (isCollapsed && level === 0) {
      return (
        <>
          <Tooltip
            title={flyoutAnchor ? '' : item.label}
            placement="right"
            arrow
          >
            <ListItemButton
              onMouseEnter={openFlyout}
              onMouseLeave={startCloseFlyout}
              sx={{
                justifyContent: 'center',
                px: 1,
                py: 1,
                color: isActiveParent ? 'primary.main' : 'text.secondary',
                bgcolor: isActiveParent ? 'action.selected' : 'transparent',
                '&:hover': { color: 'text.primary' }
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 0,
                  color: 'inherit',
                  justifyContent: 'center'
                }}
              >
                <NavIcon icon={item.icon} />
              </ListItemIcon>
            </ListItemButton>
          </Tooltip>

          {flyoutAnchor && (
            <Menu
              anchorEl={flyoutAnchor}
              open
              onClose={closeFlyout}
              anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
              transformOrigin={{ vertical: 'top', horizontal: 'left' }}
              autoFocus={false}
              disablePortal={false}
              disableRestoreFocus
              disableScrollLock
              transitionDuration={100}
              sx={{ pointerEvents: 'none' }}
              slotProps={{
                paper: {
                  elevation: 4,
                  sx: {
                    borderRadius: 2,
                    minWidth: 224,
                    backgroundImage: 'none'
                  }
                },
                root: { sx: { pointerEvents: 'none' } }
              }}
            >
              <Box
                onMouseEnter={cancelCloseFlyout}
                onMouseLeave={startCloseFlyout}
                sx={{ p: 0.5, pointerEvents: 'auto' }}
              >
                <FlyoutMenuHeader title={item.label} />
                {item.subItems!.map((subItem, idx) => (
                  <FlyoutMenuItem
                    key={getNavItemKey(subItem, idx)}
                    item={subItem}
                    onClose={closeFlyout}
                    pathname={pathname}
                  />
                ))}
              </Box>
            </Menu>
          )}
        </>
      );
    }

    // Expanded / nested branch
    return (
      <>
        <ListItemButton
          onClick={toggleExpanded}
          sx={{
            minHeight: 28,
            mx: 1,
            my: 0.25,
            borderRadius: 1.5,
            px: 0,
            py: 0,
            pl: level > 0 ? 1 + level * 0.1 : 1,
            color: isActiveParent ? 'primary.main' : 'text.secondary',
            bgcolor:
              isActiveParent && !isExpanded ? 'action.selected' : 'transparent',
            '&:hover': { color: 'text.primary' }
          }}
        >
          <ListItemIcon sx={{ minWidth: 28, color: 'inherit' }}>
            <NavIcon icon={item.icon} size={level > 0 ? 14 : 16} />
          </ListItemIcon>
          <ListItemText
            primary={item.label}
            slotProps={{
              primary: {
                sx: {
                  fontSize: level > 0 ? '0.8125rem' : '0.875rem',
                  fontWeight: 500,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }
              }
            }}
          />
          <Box
            component="span"
            sx={{
              display: 'flex',
              color: 'text.disabled',
              ml: 0.5,
              flexShrink: 0
            }}
          >
            {isExpanded ? (
              <ChevronDown size={16} />
            ) : (
              <ChevronRight size={16} />
            )}
          </Box>
        </ListItemButton>

        <Collapse in={isExpanded} timeout={150} unmountOnExit>
          <List
            disablePadding
            sx={{
              ml: level === 0 ? 2.25 : 1.5,
              pl: 0.5,
              borderLeft: 1,
              borderColor: 'divider'
            }}
          >
            {item.subItems!.map((subItem, idx) => (
              <SidebarItem
                key={getNavItemKey(subItem, idx)}
                item={subItem}
                isCollapsed={false}
                level={level + 1}
              />
            ))}
          </List>
        </Collapse>
      </>
    );
  }
);

SidebarBranchItem.displayName = 'SidebarBranchItem';

// ── SidebarItem — Thin dispatcher (SRP) ──────────────────────────────────────

export const SidebarItem: React.FC<SidebarItemProps> = React.memo((props) => {
  if (props.item.subItems?.length) {
    return <SidebarBranchItem {...props} />;
  }
  return <SidebarLeafItem {...props} />;
});

SidebarItem.displayName = 'SidebarItem';
