'use client'

import { useState } from 'react'

// Odaklanılmamışken sayıyı Türk formatında (1.000,50) gösterir; odaklanılınca rahat düzenleme için ham değere geçer.
export default function FormattedNumInput({
  value,
  onChange,
  className = '',
  placeholder,
}: {
  value: number
  onChange: (val: number) => void
  className?: string
  placeholder?: string
}) {
  const [focused, setFocused] = useState(false)
  const [raw, setRaw] = useState('')

  const display = focused
    ? raw
    : Number.isFinite(value)
    ? value.toLocaleString('tr-TR', { maximumFractionDigits: 4 })
    : '0'

  return (
    <input
      type="text"
      inputMode="decimal"
      placeholder={placeholder}
      value={display}
      onFocus={() => {
        setFocused(true)
        setRaw(Number.isFinite(value) ? String(value).replace('.', ',') : '')
      }}
      onChange={(e) => {
        const next = e.target.value
        setRaw(next)
        // Virgülü ondalık kabul et (1,35 -> 1.35); binlik noktaları temizle
        const cleaned = next.replace(/\./g, '').replace(',', '.')
        const parsed = parseFloat(cleaned)
        if (!Number.isNaN(parsed)) onChange(parsed)
        else if (cleaned === '' || cleaned === '-') onChange(0)
      }}
      onBlur={() => setFocused(false)}
      className={className}
    />
  )
}
