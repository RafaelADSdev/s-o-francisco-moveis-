import styles from './quote.module.css'

export default function QuoteNotFound() {
  return (
    <main className={`${styles.frame} ${styles.unavailable}`}>
      <p>São Francisco Móveis</p>
      <h1>Orçamento indisponível</h1>
      <p>Este link não está mais disponível. Peça um novo orçamento à loja.</p>
    </main>
  )
}
