'use client'

import { useRowLabel } from '@payloadcms/ui'

type Variant = {
  color?: string
  fabric?: string
  size?: string
  material?: string
}

export function VariantLabel() {
  const { data, rowNumber } = useRowLabel<Variant>()
  const details = [data.color, data.fabric, data.size, data.material].filter(Boolean).join(' · ')
  return (
    <span className="sf-variant-label">
      <span className="sf-variant-label__name">{details || 'Variação ' + ((rowNumber ?? 0) + 1)}</span>
    </span>
  )
}
