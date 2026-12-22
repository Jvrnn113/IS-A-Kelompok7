import mangoMark from '../assets/mango-mark.png'

export function MangoLogo({ variant = 'full', size = 'md', className = '' }) {
  const sizes = {
    sm: { img: 'h-7 w-7', text: 'text-[17px]' },
    md: { img: 'h-8 w-8', text: 'text-[20px]' },
    lg: { img: 'h-11 w-11', text: 'text-[26px]' },
    xl: { img: 'h-14 w-14', text: 'text-[30px]' },
  }
  const s = sizes[size] || sizes.md

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <img
        src={mangoMark}
        alt="Logo Mango Scan"
        className={`${s.img} shrink-0 object-contain`}
        draggable={false}
      />
      {variant === 'full' && (
        <span
          className={`${s.text} font-display font-bold tracking-[-0.03em] leading-none text-ink`}
        >
          Mango Scan
        </span>
      )}
    </span>
  )
}
