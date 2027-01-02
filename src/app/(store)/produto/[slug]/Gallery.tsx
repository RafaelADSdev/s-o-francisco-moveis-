'use client'

import { useRef, useState, type KeyboardEvent } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Expand, X, ZoomIn, ZoomOut } from 'lucide-react'
import { CatalogPhoto } from '@/components/CatalogPhoto'
import styles from './product.module.css'

export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [index, setIndex] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const total = images.length

  if (!total) return <div className={`${styles.gallery} ${styles.empty}`}>Foto em breve</div>

  const src = images[index] ?? images[0]
  const caption = `${alt}, foto ${index + 1} de ${total}`

  function step(by: number) {
    setIndex((i) => (i + by + total) % total)
    setZoomed(false)
  }

  function onKey(event: KeyboardEvent) {
    if (zoomed || total < 2) return // com zoom, as setas rolam a foto
    if (event.key === 'ArrowLeft') step(-1)
    if (event.key === 'ArrowRight') step(1)
  }

  const arrows = total > 1 && (
    <>
      <button type="button" className={`${styles.arrow} ${styles.prev}`} onClick={() => step(-1)} aria-label="Foto anterior"><ChevronLeft size={20} /></button>
      <button type="button" className={`${styles.arrow} ${styles.next}`} onClick={() => step(1)} aria-label="Próxima foto"><ChevronRight size={20} /></button>
    </>
  )

  return (
    <div className={styles.gallery}>
      <div className={styles.stage}>
        <button type="button" className={`${styles.open} gallery-photo`} onClick={() => dialog.current?.showModal()} aria-label={`Ampliar: ${caption}`}>
          <CatalogPhoto src={src} alt={caption} eager sizes="(max-width: 900px) 100vw, (max-width: 1500px) 55vw, 800px" />
          <span className={styles.expand} aria-hidden="true"><Expand size={18} /></span>
        </button>
        {arrows}
      </div>

      {total > 1 && (
        <div className={styles.thumbs} role="group" aria-label="Fotos do móvel">
          {images.map((image, i) => (
            <button key={`${image}-${i}`} type="button" onClick={() => setIndex(i)} aria-pressed={i === index} aria-label={`Ver foto ${i + 1}`}>
              <Image src={image} alt="" width={96} height={72} sizes="96px" unoptimized={image.endsWith('.svg')} />
            </button>
          ))}
        </div>
      )}

      <dialog ref={dialog} className={styles.zoom} aria-label={`Fotos ampliadas: ${alt}`} onKeyDown={onKey} onClose={() => setZoomed(false)}>
        <div className={styles.zoomBar}>
          <span aria-live="polite">{index + 1} / {total}</span>
          <button type="button" onClick={() => setZoomed((z) => !z)} aria-pressed={zoomed}>
            {zoomed ? <ZoomOut size={18} aria-hidden="true" /> : <ZoomIn size={18} aria-hidden="true" />} Zoom
          </button>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Fechar"><X size={20} /></button>
        </div>
        <div className={styles.zoomView} data-zoomed={zoomed} tabIndex={0}>
          <img src={src} alt={caption} loading="lazy" onClick={() => setZoomed((z) => !z)} />
        </div>
        {arrows}
      </dialog>
    </div>
  )
}
