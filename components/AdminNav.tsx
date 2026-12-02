'use client'
import { usePathname } from 'next/navigation'

const tabs = [
  { href: '/admin', label: 'Businesses' },
  { href: '/admin/cities', label: 'Cities' },
  { href: '/admin/categories', label: 'Categories' },
]

export default function AdminNav() {
  const pathname = usePathname()
  return (
    <div className="mx-auto flex max-w-5xl gap-2 px-6 pt-6">
      {tabs.map((t) => (
        <a
          key={t.href}
          href={t.href}
          className={`rounded-full border px-5 py-1.5 text-sm font-medium ${
            pathname === t.href ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'
          }`}
        >
          {t.label}
        </a>
      ))}
    </div>
  )
}