import React, { forwardRef, type ButtonHTMLAttributes } from 'react';
import '@/shared/presentation/styles/Button.css';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'dashed'
  | 'danger'
  | 'success'
  | 'warning'
  | 'info'
  | 'subtle'
  | 'link'
  | 'action';

export type ButtonColor =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'success'
  | 'error'
  | 'warning'
  | 'info'
  | 'slate'
  | 'gray'
  | 'zinc'
  | 'neutral'
  | 'stone'
  | 'red'
  | 'orange'
  | 'amber'
  | 'yellow'
  | 'lime'
  | 'green'
  | 'emerald'
  | 'teal'
  | 'cyan'
  | 'sky'
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'purple'
  | 'fuchsia'
  | 'pink'
  | 'rose';

export type ButtonRounded = 'none' | 'sm' | 'md' | 'lg' | 'full';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  color?: ButtonColor;
  size?: 'xs' | 'sm' | 'small' | 'md' | 'lg' | 'xl';
  rounded?: ButtonRounded;
  fullWidth?: boolean;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  circle?: boolean;
  iconOnly?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>((
  {
    children,
    variant = 'primary',
    color,
    size = 'md',
    rounded = 'md',
    fullWidth = false,
    isLoading = false,
    leftIcon,
    rightIcon,
    className = '',
    disabled,
    circle = false,
    iconOnly = false,
    ...props
  },
  ref
) => {
  const baseClass = 'btn-pro';
  const roundedClass = `${baseClass}--rounded-${rounded}`;

  // Use explicit color if provided, otherwise derive from variant
  const nonSolidVariants = ['outline', 'ghost', 'dashed', 'link', 'subtle'];

  const finalColor =
    color ||
    (nonSolidVariants.includes(variant)
      ? 'primary'
      : (variant as ButtonColor));
  const finalVariant = nonSolidVariants.includes(variant)
    ? variant
    : 'solid';

  const classes = [
    baseClass,
    `${baseClass}--${finalVariant}`,
    `${baseClass}--${finalColor}`,
    `${baseClass}--${size}`,
    circle ? '' : roundedClass,
    fullWidth ? `${baseClass}--full-width` : '',
    iconOnly ? `${baseClass}--icon-only` : '',
    circle ? `${baseClass}--circle` : '',
    isLoading ? `${baseClass}--loading` : '',
    className
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button ref={ref} className={classes} disabled={disabled || isLoading} {...props}>
      <span className={`${baseClass}__content`}>
        {/* Left Slot: Icon or Loading */}
        {(isLoading || leftIcon) && (
          <span className={`${baseClass}__slot ${baseClass}__slot--left`}>
            {isLoading ? (
              <span className={`${baseClass}__loader`} />
            ) : (
              leftIcon && (
                <span className={`${baseClass}__icon ${baseClass}__icon--left`}>
                  {leftIcon}
                </span>
              )
            )}
          </span>
        )}

        {/* Text Content (hidden in circle loading state so only the circular spinner renders) */}
        {!iconOnly && !(circle && isLoading) && (
          <span className={`${baseClass}__text`}>{children}</span>
        )}

        {/* Right Slot: Icon (only shown if not loading to maintain space if needed, or hidden) */}
        {/* Right Slot: Icon */}
        {!isLoading && rightIcon && (
          <span className={`${baseClass}__slot ${baseClass}__slot--right`}>
            <span className={`${baseClass}__icon ${baseClass}__icon--right`}>
              {rightIcon}
            </span>
          </span>
        )}
      </span>
    </button>
  );
});
