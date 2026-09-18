import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground [a]:hover:bg-primary/80',
        gradient:
          'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white border border-white/25 shadow-[0_4px_20px_rgba(37,99,235,0.3)] hover:scale-[1.02] hover:shadow-[0_0_28px_rgba(139,92,246,0.35)] active:scale-[0.98]',
        outline:
          'border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
        ghost:
          'hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50',
        destructive:
          'bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
        success:
          'bg-emerald-600 text-white hover:bg-emerald-500 focus-visible:ring-emerald-400 dark:bg-emerald-600 dark:hover:bg-emerald-500',
        link: 'text-primary underline-offset-4 hover:underline',

        /* ── 3D Tactile Buttons (Physics Depression & Shadow Offsets) ── */
        '3d-brand':
          'bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:via-indigo-500 hover:to-violet-500 text-white font-black border-2 border-[#1e1b4b] dark:border-[#a78bfa] shadow-[4px_4px_0px_0px_#1e1b4b] dark:shadow-[4px_4px_0px_0px_#312e81,0_0_20px_rgba(139,92,246,0.45)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#1e1b4b] dark:hover:shadow-[6px_6px_0px_0px_#312e81,0_0_28px_rgba(139,92,246,0.65)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#1e1b4b] dark:active:shadow-[1px_1px_0px_0px_#312e81] transition-all duration-150',
        '3d-primary':
          'bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-black border-2 border-[#1e3a8a] dark:border-[#38bdf8] shadow-[4px_4px_0px_0px_#172554] dark:shadow-[4px_4px_0px_0px_#0369a1,0_0_20px_rgba(6,182,212,0.45)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#172554] dark:hover:shadow-[6px_6px_0px_0px_#0369a1,0_0_28px_rgba(6,182,212,0.65)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#172554] dark:active:shadow-[1px_1px_0px_0px_#0369a1] transition-all duration-150',
        '3d-secondary':
          'bg-gradient-to-b from-background/95 to-muted/80 dark:from-[#110c22]/95 dark:to-[#090615]/85 backdrop-blur-md text-foreground font-extrabold border-2 border-slate-700 dark:border-indigo-400 shadow-[4px_4px_0px_0px_#0f172a] dark:shadow-[4px_4px_0px_0px_#3730a3,0_0_20px_rgba(99,102,241,0.45)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-blue-600 dark:hover:border-indigo-300 hover:shadow-[6px_6px_0px_0px_#1e3a8a] dark:hover:shadow-[6px_6px_0px_0px_#3730a3,0_0_28px_rgba(99,102,241,0.6)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#0f172a] dark:active:shadow-[1px_1px_0px_0px_#3730a3] transition-all duration-150',
        '3d-emerald':
          'bg-gradient-to-b from-emerald-400 via-emerald-500 to-teal-600 text-white font-black border-2 border-[#065f46] dark:border-[#34d399] shadow-[4px_4px_0px_0px_#064e3b] dark:shadow-[4px_4px_0px_0px_#047857,0_0_20px_rgba(16,185,129,0.45)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0px_0px_#064e3b] dark:hover:shadow-[6px_6px_0px_0px_#047857,0_0_28px_rgba(16,185,129,0.65)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_0px_#064e3b] dark:active:shadow-[1px_1px_0px_0px_#047857] transition-all duration-150',
      },
      size: {
        default:
          'h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        md: 'h-8 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 text-xs',
        lg: 'h-9 gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 text-sm rounded-xl',
        xl: 'h-12 gap-2.5 px-6 text-base rounded-xl font-bold',
        icon: 'size-8',
        'icon-xs':
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        'icon-sm':
          'size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg',
        'icon-lg': 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
