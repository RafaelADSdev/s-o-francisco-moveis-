'use client'

import Image from 'next/image'
import { useState } from 'react'

export function CatalogPhoto({src, sizes, alt='', eager=false}: {
  src:string; sizes:string; alt?:string; eager?:boolean
}) {
  const [ready, setReady] = useState('')
  const [failed, setFailed] = useState('')
  const photo = src && failed !== src ? src : '/sem-foto.svg'
  return <Image
    key={photo}
    fill
    src={photo}
    sizes={sizes}
    alt={alt}
    loading={eager ? 'eager' : 'lazy'}
    fetchPriority={eager ? 'high' : 'auto'}
    unoptimized={photo.endsWith('.svg')}
    data-loading={ready !== photo || undefined}
    onLoad={() => setReady(photo)}
    onError={() => {setFailed(src); setReady(photo)}}
  />
}
