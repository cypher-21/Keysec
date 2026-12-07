import { cn } from '@/lib/utils';

interface AutoRunSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

export function AutoRunSwitch({ checked, onChange, label }: AutoRunSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'inline-flex min-h-9 shrink-0 items-center gap-2 border px-2 text-xs font-semibold transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        checked ? 'border-primary/60 bg-primary/10 hover:bg-primary/15' : 'border-input bg-muted hover:bg-accent',
      )}
    >
      <span aria-hidden="true">Auto</span>
      <span aria-hidden="true" className={cn(
        'relative h-5 w-9 shrink-0 rounded-full border',
        checked ? 'border-primary bg-primary' : 'border-input bg-background',
      )}>
        <span className={cn(
          'absolute left-0.5 top-0.5 size-3.5 rounded-full motion-safe:transition-transform',
          checked ? 'translate-x-4 bg-primary-foreground' : 'bg-muted-foreground',
        )} />
      </span>
      <span aria-hidden="true" className={cn('w-4 text-center', checked ? 'text-primary' : 'text-muted-foreground')}>
        {checked ? 'On' : 'Off'}
      </span>
    </button>
  );
}
