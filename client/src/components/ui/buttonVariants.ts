import { cva } from 'class-variance-authority'

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] text-sm font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[var(--ease-editorial)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground shadow-[var(--shadow-xs)] hover:bg-[var(--brand-primary-hover)]',
        ink: 'bg-foreground text-background shadow-[var(--shadow-xs)] hover:opacity-90',
        destructive:
          'bg-destructive text-destructive-foreground shadow-[var(--shadow-xs)] hover:opacity-90',
        outline:
          'border border-border bg-card text-foreground shadow-[var(--shadow-xs)] hover:bg-secondary hover:border-[var(--border-strong)]',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-muted',
        ghost:
          'text-muted-foreground hover:bg-secondary hover:text-foreground',
        soft: 'border border-border/70 bg-accent text-accent-foreground hover:border-[var(--border-strong)]',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-[calc(var(--radius-control)-2px)] px-3 text-xs',
        lg: 'h-11 rounded-[var(--radius-control)] px-6 text-sm',
        icon: 'h-9 w-9 rounded-[var(--radius-control)]',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)
