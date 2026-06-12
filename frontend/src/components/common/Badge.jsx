import clsx from 'clsx';

const variantMap = {
  present: 'badge-green',
  absent: 'badge-red',
  late: 'badge-yellow',
  approved: 'badge-green',
  rejected: 'badge-red',
  pending: 'badge-yellow',
  active: 'badge-green',
  inactive: 'badge-gray',
  safe: 'badge-green',
  warning: 'badge-yellow',
  critical: 'badge-red',
  admin: 'badge-blue',
  faculty: 'badge-blue',
  student: 'badge-gray',
};

export default function Badge({ label, variant, className }) {
  const resolvedVariant = variant || variantMap[label?.toLowerCase()] || 'badge-gray';
  return (
    <span className={clsx(resolvedVariant, className)}>
      {label}
    </span>
  );
}
