'use client'
import { useRef, type ReactNode } from 'react'

export default function HScroll({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const scroll = (dir: number) =>
    ref.current?.scrollBy({ left: dir * 420, behavior: 'smooth' })

  const btn =
    'flex h-10 w-10 items-center justify-center rounded-full border bg-white text-lg hover:bg-gray-50'

  return (
    <section>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-navy">{title}</h2>
          {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => scroll(-1)} className={btn} aria-label="Previous">
            ‹
          </button>
          <button type="button" onClick={() => scroll(1)} className={btn} aria-label="Next">
            ›
          </button>
        </div>
      </div>
      <div ref={ref} className="no-scrollbar flex gap-5 overflow-x-auto pb-2">
        {children}
      </div>
    </section>
  )
}