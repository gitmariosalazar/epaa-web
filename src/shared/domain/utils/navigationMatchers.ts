import type { NavItem } from '@/shared/domain/models/Navigation';

/**
 * Pure domain helper (SRP + OCP): recursively checks whether any descendant
 * of a navigation item matches the current pathname (supports arbitrary depth).
 */
export function hasActiveDescendant(
  item: NavItem,
  pathname: string
): boolean {
  if (!item.subItems?.length) return false;

  return item.subItems.some(
    (child) =>
      child.to === pathname || hasActiveDescendant(child, pathname)
  );
}

/**
 * Produces a stable React key for navigation items instead of fragile array indices.
 */
export function getNavItemKey(item: NavItem, fallbackIndex: number): string {
  return item.to ?? `${item.label}-${fallbackIndex}`;
}
