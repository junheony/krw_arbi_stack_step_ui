import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'default' | 'danger';
  children: React.ReactNode;
}

/**
 * Button component with consistent styling
 */
export const Button: React.FC<ButtonProps> = ({
  variant = 'default',
  children,
  style,
  ...props
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'primary':
        return {
          background: '#111827',
          color: '#fff',
        };
      case 'danger':
        return {
          background: '#ef4444',
          color: '#fff',
        };
      default:
        return {
          background: '#fff',
          color: '#111',
        };
    }
  };

  const variantStyles = getVariantStyles();

  return (
    <button
      style={{
        padding: '10px 14px',
        borderRadius: 12,
        border: '1px solid #e5e7eb',
        cursor: props.disabled ? 'not-allowed' : 'pointer',
        opacity: props.disabled ? 0.6 : 1,
        ...variantStyles,
        ...style,
      }}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
