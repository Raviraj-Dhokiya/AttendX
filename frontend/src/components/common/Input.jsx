import { forwardRef } from 'react';
import clsx from 'clsx';

export const Input = forwardRef(({ label, error, className, id, ...props }, ref) => (
  <div className="form-group">
    {label && <label htmlFor={id} className="label">{label}</label>}
    <input
      ref={ref}
      id={id}
      className={clsx('input', error && 'input-error', className)}
      {...props}
    />
    {error && <p className="text-xs text-danger-500 mt-1">{error}</p>}
  </div>
));

export const Select = forwardRef(({ label, error, className, id, children, ...props }, ref) => (
  <div className="form-group">
    {label && <label htmlFor={id} className="label">{label}</label>}
    <select
      ref={ref}
      id={id}
      className={clsx('input', error && 'input-error', className)}
      {...props}
    >
      {children}
    </select>
    {error && <p className="text-xs text-danger-500 mt-1">{error}</p>}
  </div>
));

export const Textarea = forwardRef(({ label, error, className, id, ...props }, ref) => (
  <div className="form-group">
    {label && <label htmlFor={id} className="label">{label}</label>}
    <textarea
      ref={ref}
      id={id}
      className={clsx('input resize-none', error && 'input-error', className)}
      {...props}
    />
    {error && <p className="text-xs text-danger-500 mt-1">{error}</p>}
  </div>
));
