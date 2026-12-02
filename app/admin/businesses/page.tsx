'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Vendor = {
  id: number
  name: string
  slug: string
  mobile: string | null
  fees: number | null
  status: string
  description: string | null
  categories: { name: string } | null
  cities: { name: string } | null
}

const badge: Record<string, string> = {
  approved: 'bg-green-100 text-green-700',
  pending: 'bg-amber-100 text-amber-700',
  rejected: 'bg-red-100 text-red-700',
}
const tabs = ['all', 'pending', 'approved', 'rejected']

export default function AdminBusinessesPage() {
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [loaded, setLoaded] = useState(false)
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    const s = p.get('status') ?? 'all'
    setFilter(tabs.includes(s) ? s : 'all')
    setQ(p.get('q') ?? '')
  }, [])

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('vendors')
      .select('*, categories(name), cities(name)')
      .order('id', { ascending: false })
    setVendors((data ?? []) as unknown as Vendor[])
    setLoaded(true)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function setStatus(id: number, status: string) {
    await supabase.from('vendors').update({ status }).eq('id', id)
    await load()
  }

  const count = (s: string) => (s === 'all' ? vendors.length : vendors.filter((v) => v.status === s).length)
  const text = q.trim().toLowerCase()
  const shown = vendors.filter(
    (v) =>
      (filter === 'all' || v.status === filter) &&
      (!text ||
        `${v.name} ${v.categories?.name ?? ''} ${v.cities?.name ?? ''} ${v.mobile ?? ''}`
          .toLowerCase()
          .includes(text))
  )

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Businesses</h1>
          <p className="text-sm text-gray-500">Review, approve and search every listing</p>
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name, category, city or mobile"
          className="w-full rounded-full border bg-white px-5 py-2.5 text-sm outline-none focus:border-blue-600 md:w-80"
        />
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold capitalize ${
              filter === t ? 'border-blue-600 bg-blue-600 text-white' : 'bg-white hover:border-blue-600'
            }`}
          >
            {t} ({count(t)})
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {shown.map((v) => (
          <div key={v.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold text-navy">{v.name}</h3>
                <span className={`rounded-full px-3 py-0.5 text-xs font-semibold capitalize ${badge[v.status] ?? ''}`}>
                  {v.status}
                </span>
              </div>
              <p className="text-sm text-gray-500">
                {v.categories?.name} · {v.cities?.name}
                {v.fees ? ` · ₹${v.fees}` : ''}
                {v.mobile ? ` · ${v.mobile}` : ''}
              </p>
              {v.description && <p className="mt-1 line-clamp-2 text-sm text-gray-600">{v.description}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              {v.status === 'approved' && (
                <a href={`/vendor/${v.slug}`} target="_blank" rel="noopener noreferrer" className="rounded-full border px-4 py-2 text-sm font-semibold hover:bg-gray-50">
                  View page
                </a>
              )}
              {v.status !== 'approved' && (
                <button onClick={() => setStatus(v.id, 'approved')} className="rounded-full bg-green-600 px-5 py-2 text-sm font-semibold text-white hover:bg-green-700">
                  Approve
                </button>
              )}
              {v.status !== 'rejected' && (
                <button onClick={() => setStatus(v.id, 'rejected')} className="rounded-full border border-red-300 px-5 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">
                  Reject
                </button>
              )}
            </div>
          </div>
        ))}
        {loaded && shown.length === 0 && (
          <p className="rounded-2xl bg-white p-6 text-gray-500 shadow-sm">Nothing here.</p>
        )}
      </div>
    </div>
  )
}