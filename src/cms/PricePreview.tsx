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
    options = toProduct(
      {
        ...data,
        sku: data.sku || 'preview',
        slug: data.slug || 'preview',
        variants: (Array.isArray(data.variants) ? data.variants : []).map(
          (row: { sku?: string }, i: number) => ({
            ...row,
            sku: row.sku || 'preview-' + i,
          }),
        ),
        id: data.id || 1,
      },
      10,
    ).options
  } catch {
    return (
      <section className="sf-price-preview" aria-label="Prévia dos preços">
        <h3>Prévia dos preços</h3>
        <p>Preencha os dados do produto para ver os preços.</p>
      </section>
    )
  }
  return (
    <section className="sf-price-preview" aria-label="Prévia dos preços">
      <h3>Preços vigentes agora</h3>
      <ul>
        {options.map((option) => (
          <li key={option.sku}>
            <div className="sf-price-preview__option">
              <div>
                <strong>{option.label || 'Opção única'}</strong>
              </div>
              {option.promo ? <span className="sf-price-preview__promo">Promoção</span> : null}
            </div>
            <dl>
              <div>
                <dt>Pix</dt>
                <dd>{brl(option.pix)}</dd>
              </div>
              <div>
                <dt>Cartão</dt>
                <dd>{brl(option.card)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </section>
  )
}
