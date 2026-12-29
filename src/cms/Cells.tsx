import { brl, type QuoteData } from '@/lib/model'
import { paymentTotals } from '@/lib/quote'

export function PriceCell({ cellData }: { cellData?: number }) {
  return cellData == null ? '—' : brl(Math.round(cellData * 100))
}

export function TotalsCell({ cellData }: { cellData?: QuoteData }) {
  return cellData ? paymentTotals(cellData.pixTotal, cellData.cardTotal) : '—'
}

const statusLabels = {
  generated: 'Gerado',
  contact: 'Em atendimento',
  sold: 'Vendido',
  lost: 'Perdido',
}

export function StatusCell({ cellData }: { cellData: keyof typeof statusLabels }) {
  return (
    <span className="sf-status" data-status={cellData}>
      {statusLabels[cellData] ?? '—'}
    </span>
  )
}
