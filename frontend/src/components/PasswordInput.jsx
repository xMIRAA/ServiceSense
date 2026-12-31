import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** A password box with an eye button, so people can check what they typed. */
export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        required
        autoCapitalize="none"
        spellCheck={false}
        // Microsoft Edge adds its own eye, so hide that one.
        className="w-full pl-3.5 pr-11 py-2.5 rounded-xl border border-neutral-300 text-sm text-ink placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600 transition [&::-ms-reveal]:hidden"
      />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 w-11 flex items-center justify-center rounded-r-xl text-neutral-500 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
      >
        <Icon className="w-4 h-4" />
      </button>
    </div>
  );
}
