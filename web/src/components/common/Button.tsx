import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'default' | 'danger' | 'success' | 'warning';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  icon?: string;
  loading?: boolean;
}

/**
 * Button component with consistent styling
 * Uses DaisyUI button component with Font Awesome icons
 */
export const Button: React.FC<ButtonProps> = ({
  variant = 'default',
  size = 'md',
  children,
  className = '',
  icon,
  loading = false,
  ...props
}) => {
  const getVariantClass = () => {
    switch (variant) {
      case 'primary':
        return 'btn-primary';
      case 'danger':
        return 'btn-error';
      case 'success':
        return 'btn-success';
      case 'warning':
        return 'btn-warning';
      default:
        return 'btn-ghost border border-base-300';
    }
  };

  const getSizeClass = () => {
    switch (size) {
      case 'xs':
        return 'btn-xs';
      case 'sm':
        return 'btn-sm';
      case 'lg':
        return 'btn-lg';
      default:
        return 'btn-md';
    }
  };

  return (
    <button
      className={`btn ${getVariantClass()} ${getSizeClass()} ${loading ? 'loading' : ''} ${className}`}
      {...props}
    >
      {!loading && icon && <i className={icon} />}
      {children}
    </button>
  );
};

export default Button;
