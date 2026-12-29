'use client'

import { useAllFormFields } from '@payloadcms/ui'
import { reduceFieldsToValues } from 'payload/shared'
import { brl } from '@/lib/model'
import { toProduct } from '@/lib/product'

export function PricePreview() {
  const [fields] = useAllFormFields()
  const data = reduceFieldsToValues(fields, true)
  let options
  try {
    // A prévia usa o cálculo da vitrine. O produto ainda pode não ter ID.
    options = toProduct({ ...data, id: data.id || 1 }, 10).options
  } catch {
    return <p>Preencha o nome, o endereço, o código, o ambiente e os preços para ver os valores finais.</p>
  }
  return (
    <section className="sf-prices" aria-label="Prévia dos preços">
      <strong>Preços vigentes agora</strong>
      {options.map((option) => (
        <div key={option.sku}>
          <strong>
            {option.sku}
            {option.promo ? ' · Promoção' : ''}
          </strong>
          <p>
            Pix <b>{brl(option.pix)}</b>
          </p>
          <p>
            Cartão <b>{brl(option.card)}</b>
          </p>
        </div>
      ))}
    </section>
  )
}
