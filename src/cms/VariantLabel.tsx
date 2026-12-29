'use client'

import { useRowLabel } from '@payloadcms/ui'

type Variant = { sku?: string; color?: string; fabric?: string; size?: string; material?: string }

export function VariantLabel() {
  const { data, rowNumber } = useRowLabel<Variant>()
  const label = [data.sku, data.color, data.fabric, data.size, data.material].filter(Boolean).join(' · ')
  return <span>{label || 'Variação ' + ((rowNumber ?? 0) + 1)}</span>
}
