import React from 'react';
import { ChevronDown } from 'lucide-react';

export interface AppleSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

/**
 * Apple Health / Fitness Dark 统一原生 <select> 封装：
 * 移除浏览器默认箭头，右侧内嵌统一 strokeWidth 的 Lucide ChevronDown。
 */
export const AppleSelect: React.FC<AppleSelectProps> = ({
  className = '',
  wrapperClassName = '',
  children,
  ...rest
}) => {
  const baseCls =
    'w-full appearance-none rounded-xl bg-[var(--bg-elevated)] py-2 pl-3.5 pr-10 text-sm text-[var(--text-primary)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <div className={`relative w-full ${wrapperClassName}`}>
      <select className={className ? `${baseCls} ${className}` : baseCls} {...rest}>
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </div>
  );
};
