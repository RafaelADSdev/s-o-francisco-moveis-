import { SkeletonScreen } from '@/components/Skeleton'
import styles from './product.module.css'

export default function Loading(){
  return <SkeletonScreen label="Carregando o móvel…">
    <div className={'container '+styles.page}>
      <div className={styles.crumbs}><span className="skeleton skeleton-line skeleton-short" style={{marginBlock:20}}/></div>
      <div className={styles.product}>
        <div className={styles.gallery}><div className={'skeleton '+styles.empty}/></div>
        <div className={styles.panel}>
          <span className="skeleton skeleton-line skeleton-short"/>
          <span className="skeleton skeleton-title"/>
          <span className="skeleton skeleton-line"/>
          <span className="skeleton skeleton-title skeleton-short"/>
          <span className="skeleton skeleton-line"/>
          <span className="skeleton skeleton-button"/>
        </div>
      </div>
    </div>
  </SkeletonScreen>
}
