import styles from './ClemtaWordmark.module.css'

/** Decorative beside the existing accessible Clemta heading; theme comes from the site root. */
export function ClemtaWordmark() {
  return (
    <div className={styles.wordmark} aria-hidden="true" data-clemta-wordmark>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.light} src="/images/partners/clemta/logo-light.png" width="960" height="212" alt="" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.dark} src="/images/partners/clemta/logo-dark.png" width="960" height="215" alt="" />
    </div>
  )
}
