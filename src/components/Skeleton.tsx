import type { ReactNode } from 'react'

export function SkeletonScreen({label,children}:{label:string;children:ReactNode}){
  return <div className="skeleton-screen" aria-busy="true">
    <div className="skeleton-delay" role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  </div>
}
export function SkeletonCards({count=4}:{count?:number}){
  return Array.from({length:count},(_,i)=><div className="skeleton-card" key={i}>
    <div className="card-image skeleton"/>
    <span className="skeleton skeleton-line"/>
    <span className="skeleton skeleton-line skeleton-short"/>
  </div>)
}
