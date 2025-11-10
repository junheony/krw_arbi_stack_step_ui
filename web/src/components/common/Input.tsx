import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

/**
 * Input component with consistent styling and label support
 */
export const Input: React.FC<InputProps> = ({ label, error, style, ...props }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {label && (
        <label style={{ fontSize: 12, color: '#555' }}>
          {label}
        </label>
      )}
      <input
        style={{
          padding: 8,
          border: `1px solid ${error ? '#ef4444' : '#ddd'}`,
          borderRadius: 10,
          width: '100%',
          fontSize: 14,
          outline: 'none',
          ...style,
        }}
        {...props}
      />
      {error && (
        <span style={{ fontSize: 11, color: '#ef4444' }}>
          {error}
        </span>
      )}
    </div>
  );
};

export default Input;
