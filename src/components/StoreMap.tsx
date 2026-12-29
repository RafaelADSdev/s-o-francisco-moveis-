import { MapPin, Navigation, ArrowUpRight } from 'lucide-react'
import { address, brand, directions } from '@/lib/loja'

const embedUrl =
  'https://www.google.com/maps?q=' +
  encodeURIComponent(`${address}, Brasil`) +
  '&hl=pt-BR&output=embed'

export function StoreMap() {
  return (
    <div className="store-map">
      <div className="store-map-frame">
        <iframe
          className="store-map-iframe"
          src={embedUrl}
          title={`Mapa da ${brand} — ${address}`}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>

      <div className="store-map-bar">
        <div className="store-map-caption">
          <MapPin size={16} aria-hidden="true" />
          <span>Caixa d’Água, Olinda · PE</span>
        </div>
        <a
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
          className="store-map-route"
        >
          <Navigation size={15} aria-hidden="true" />
          <span>Abrir rota no Google Maps</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      </div>
    </div>
  )
}
