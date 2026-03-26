import React from 'react';
import { type ToneType } from '../../utils/colors';

export interface BadgeProps {
  text: string;
  tone?: ToneType;
  icon?: string;
}

/**
 * Badge component for displaying status, labels, and tags
 * Uses DaisyUI badge component with Font Awesome icons
 */
export const Badge: React.FC<BadgeProps> = ({ text, tone = 'default', icon }) => {
  const getToneClass = (tone: ToneType): string => {
    switch (tone) {
      case 'info':
        return 'badge-info';
      case 'ok':
        return 'badge-success';
      case 'warn':
        return 'badge-warning';
      case 'danger':
        return 'badge-error';
      default:
        return 'badge-ghost';
    }
  };

  return (
    <span className={`badge ${getToneClass(tone)} badge-sm font-semibold gap-1 whitespace-nowrap`}>
      {icon && <i className={`${icon} text-xs`} />}
      {text}
    </span>
  );
};

export default Badge;
