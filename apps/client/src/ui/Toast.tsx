import type { ReactNode } from 'react';
import Card from './Card.tsx';
import Icon, { type IconName } from './Icon.tsx';

// one short message; the caller decides when it goes away and puts the list in a role="status" region
export default function Toast({
  icon,
  footer,
  children,
}: {
  icon?: IconName;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="flex min-w-56 flex-col gap-2 px-4 py-2 text-body text-snow">
      <p className="flex items-center gap-3">
        {icon && <Icon name={icon} className="size-4 text-snow/60" />}
        {children}
      </p>
      {footer}
    </Card>
  );
}
