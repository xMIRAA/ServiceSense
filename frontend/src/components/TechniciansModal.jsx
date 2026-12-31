import React, { useState } from 'react';
import Modal from './Modal';
import { useApp } from '../context/AppContext';
import { SERVICE_BAYS } from '../data/seedData';

const EMPTY_FORM = { name: '', email: '', password: '', bay: '' };
const INPUT_CLASS =
  'mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-600';

/** Lets the admin see the technicians, choose their branch, and make a login for a new one. */
export default function TechniciansModal({ open, onClose }) {
  const { data, addTechnician, moveTechnician } = useApp();
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const change = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const close = () => {
    setForm(EMPTY_FORM);
    setErrorMsg('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    const { error } = await addTechnician(form);
    setSaving(false);
    if (error) setErrorMsg(error);
    else setForm(EMPTY_FORM);
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Technicians"
      subtitle="Only the admin can add a technician. Customers register themselves."
    >
      <ul className="mb-5 max-h-44 overflow-y-auto rounded-xl border border-neutral-200 divide-y divide-neutral-100">
        {data.technicians.length === 0 && (
          <li className="px-4 py-3 text-sm text-ink-muted">No technicians yet. Add the first one below.</li>
        )}
        {data.technicians.map((t) => (
          <li key={t.id} className="px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink">{t.name}</div>
              <div className="text-xs text-ink-muted break-all">{t.email}</div>
            </div>
            <select
              aria-label={`Branch of ${t.name}`}
              value={t.bay || ''}
              onChange={(e) => moveTechnician(t, e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-neutral-200 bg-white text-xs font-semibold text-ink focus:outline-none focus:border-brand-600"
            >
              <option value="" disabled>
                Choose a branch
              </option>
              {SERVICE_BAYS.map((bay) => (
                <option key={bay} value={bay}>
                  {bay}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>

      <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
        <h4 className="text-sm font-bold text-ink">Add a technician</h4>
        <label className="block text-xs font-semibold text-ink">
          Full name
          <input required maxLength={100} value={form.name} onChange={change('name')} className={INPUT_CLASS} />
        </label>
        <label className="block text-xs font-semibold text-ink">
          Email
          <input required type="email" autoComplete="off" value={form.email} onChange={change('email')} className={INPUT_CLASS} />
        </label>
        <label className="block text-xs font-semibold text-ink">
          Branch
          <select required value={form.bay} onChange={change('bay')} className={`${INPUT_CLASS} bg-white`}>
            <option value="" disabled>
              Choose a branch
            </option>
            {SERVICE_BAYS.map((bay) => (
              <option key={bay} value={bay}>
                {bay}
              </option>
            ))}
          </select>
          <span className="block mt-1.5 font-normal text-ink-muted">
            A technician gets jobs only at this branch.
          </span>
        </label>
        <label className="block text-xs font-semibold text-ink">
          Password for the technician
          <input
            required
            type="text"
            minLength={8}
            autoComplete="off"
            spellCheck={false}
            value={form.password}
            onChange={change('password')}
            className={INPUT_CLASS}
          />
          <span className="block mt-1.5 font-normal text-ink-muted">
            At least 8 characters. Give the email and password to the technician. It is not shown again.
          </span>
        </label>

        {errorMsg && (
          <p role="alert" className="text-sm font-semibold text-red-600">
            {errorMsg}
          </p>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={close}
            className="px-4 py-2 rounded-xl border border-neutral-200 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            Close
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-brand disabled:opacity-60"
          >
            Add Technician
          </button>
        </div>
      </form>
    </Modal>
  );
}
