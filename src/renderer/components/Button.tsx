import type { ButtonHTMLAttributes } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'default'; small?: boolean }

export function Button({ variant = 'default', small, className = '', ...rest }: Props) {
  return <button {...rest} className={`btn ${variant === 'primary' ? 'primary' : ''} ${small ? 'small' : ''} ${className}`.trim()} />
}
