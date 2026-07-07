import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  icon: LucideIcon;
  children: ReactNode;
}

function Tooltip({ icon: Icon, children }: Props) {
  return (
    <div className="relative flex w-full flex-col items-end">
      <Icon className="text-text peer invisible h-6 w-6 md:pointer-fine:visible" />
      <div className="text-text-muted bg-surface border-border absolute right-0 bottom-full z-50 mb-1 hidden flex-col items-center rounded-md border p-4 text-left text-xs shadow-md peer-hover:flex">
        {children}
      </div>
    </div>
  );
}

export default Tooltip;
