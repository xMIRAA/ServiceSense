import React from 'react';

/** A friendly box for when there is nothing to show yet. */
export default function EmptyState({ title, message, actionLabel, onAction }) {
  return (
    <div className="p-10 text-center">
      <div className="font-bold text-ink mb-1">{title}</div>
      <p className="text-xs text-ink-muted">{message}</p>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
