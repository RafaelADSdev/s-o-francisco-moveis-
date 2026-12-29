import { SkeletonScreen } from '@/components/Skeleton'

export default function Loading(){
  return <SkeletonScreen label="Carregando a página…">
    <div className="container policy">
      <span className="skeleton skeleton-title"/>
      {[0,1,2,3,4].map(i=><span className="skeleton skeleton-line" style={{width:i===4?'45%':'100%'}} key={i}/>)}
    </div>
  </SkeletonScreen>
}
