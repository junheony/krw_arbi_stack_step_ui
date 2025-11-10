import React from 'react';
import { getToneColors, type ToneType } from '../../utils/colors';

export interface BadgeProps {
  text: string;
  tone?: ToneType;
}

/**
 * Badge component for displaying status, labels, and tags
 */
export const Badge: React.FC<BadgeProps> = ({ text, tone = 'default' }) => {
  const { bg, fg } = getToneColors(tone);

  return (
    <span
      style={{
        background: bg,
        color: fg,
        borderRadius: 999,
        padding: '4px 10px',
        fontSize: 12,
        fontWeight: 600,
        display: 'inline-block',
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </span>
  );
};

export default Badge;
