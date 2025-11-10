import React from 'react';

export interface CardProps {
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Card component for organizing content into sections
 */
export const Card: React.FC<CardProps> = ({ title, right, children, className = '' }) => {
  return (
    <div
      className={className}
      style={{
        background: '#fff',
        border: '1px solid #eee',
        borderRadius: 16,
        padding: 16,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10,
        }}
      >
        <div style={{ fontWeight: 700 }}>{title}</div>
        {right}
      </div>
      {children}
    </div>
  );
};

export default Card;
