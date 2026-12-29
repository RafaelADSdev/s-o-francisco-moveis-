import { SkeletonScreen } from '@/components/Skeleton'
import styles from './carrinho.module.css'

export default function Loading(){
  return <SkeletonScreen label="Carregando o carrinho…">
    <div className={'container '+styles.page}>
      <h1 className={styles.title}>Seu carrinho</h1>
      <div className={styles.layout}>
        <div>{[0,1].map(i=><div className={styles.item} key={i}>
          <div className={'skeleton '+styles.photo}/>
          <div><span className="skeleton skeleton-line"/><span className="skeleton skeleton-line skeleton-short"/></div>
        </div>)}</div>
        <div className={styles.summary}>
          <span className="skeleton skeleton-line"/>
          <span className="skeleton skeleton-line skeleton-short"/>
          <span className="skeleton skeleton-button"/>
        </div>
      </div>
    </div>
  </SkeletonScreen>
}
