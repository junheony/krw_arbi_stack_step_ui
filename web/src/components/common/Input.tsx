import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: string;
}

/**
 * Input component with consistent styling and label support
 * Uses DaisyUI input component with Font Awesome icons
 */
export const Input: React.FC<InputProps> = ({ label, error, icon, className = '', ...props }) => {
  return (
    <div className="form-control w-full">
      {label && (
        <label className="label pb-1">
          <span className="label-text text-xs font-medium">{label}</span>
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <i className={`${icon} text-base-content/50`} />
          </div>
        )}
        <input
          className={`input input-bordered w-full ${error ? 'input-error' : ''} ${icon ? 'pl-10' : ''} ${className}`}
          {...props}
        />
      </div>
      {error && (
        <label className="label pt-1">
          <span className="label-text-alt text-error">{error}</span>
        </label>
      )}
    </div>
  );
};

export default Input;
