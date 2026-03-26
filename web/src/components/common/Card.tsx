import React from 'react';

export interface CardProps {
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  icon?: string;
}

/**
 * Card component for organizing content into sections
 * Uses DaisyUI card styling with optional Font Awesome icons
 */
export const Card: React.FC<CardProps> = ({ title, right, children, className = '', icon }) => {
  return (
    <div className={`card bg-base-100 border border-base-300 shadow-sm ${className}`}>
      <div className="card-body p-4">
        <div className="flex justify-between items-center mb-3">
          <h2 className="card-title text-base font-bold flex items-center gap-2">
            {icon && <i className={`${icon} text-primary`} />}
            {title}
          </h2>
          {right}
        </div>
        {children}
      </div>
    </div>
  );
};

export default Card;
