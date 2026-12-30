import React from 'react';

const STATUS_STYLES = {
  'QA Review': 'bg-[#F3E8FF] text-[#7C3AED] border-[#E9D5FF]',
  'In Progress': 'bg-[#EFF6FF] text-[#0284C7] border-[#DBEAFE]',
  Completed: 'bg-[#EAF7F0] text-[#147048] border-[#C6EBD7]',
  Healthy: 'bg-[#EAF7F0] text-[#147048] border-[#C6EBD7]',
  Assigned: 'bg-[#FFF5EB] text-[#C2410C] border-[#FED7AA]',
  Pending: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  'Service Due': 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  Urgent: 'bg-[#FFF0E7] text-brand-600 border-brand-200',
  Recommended: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]',
  Cancelled: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
};

export default function StatusBadge({ status, showDot = true, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-neutral-100 text-neutral-700 border-neutral-200';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${style} ${className}`}
    >
      {showDot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {status}
    </span>
  );
}
