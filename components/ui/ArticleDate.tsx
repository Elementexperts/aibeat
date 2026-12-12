import { formatEditorialDate } from '@/lib/editorial-date'

export function ArticleDate({ value, className }: { value: string; className?: string }) {
  const label = formatEditorialDate(value)
  return label ? <time dateTime={value} className={className}>{label}</time> : null
}

export function ArticleDateLine({ value, readTime }: { value: string; readTime: number }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
      <ArticleDate value={value} />
      <span>· {readTime} min read</span>
    </span>
  )
}
