'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import {
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  PinIcon,
  GridIcon,
  BuildingIcon,
  TagIcon,
} from '@/components/Icons'

type Vendor = {
  id: number
  name: string
  status: string
  categories: { name: string } | null
  cities: { name: string } | null
}

const badge: Record<string, string> = {
  approved: 'bg-green-100 text-green-700',
  pending: 'bg-amber-100 text-amber-700',
  rejected: 'bg-red-100 text-red-700',
}

const head = { count: 'exact', head: true } as const

export default function AdminDashboard() {
  const [name, setName] = useState('')
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [n, setN] = useState({ cities: 0, categories: 0, users: 0, today: 0, month: 0 })

  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser()
    const full = (u.user?.user_metadata?.full_name as string | undefined) ?? 'Admin'
    setName(full.split(' ')[0])

    const { data } = await supabase
      .from('vendors')
      .select('id, name, status, categories(name), cities(name)')
      .order('id', { ascending: false })
    setVendors((data ?? []) as unknown as Vendor[])

    const startToday = new Date()
    startToday.setHours(0, 0, 0, 0)
    const startMonth = new Date(startToday.getFullYear(), startToday.getMonth(), 1)
    const since = (table: string, d: Date) =>
      supabase.from(table).select('*', head).eq('status', 'booked').gte('created_at', d.toISOString())

    const [c1, c2, c3, t1, t2, t3, m1, m2, m3] = await Promise.all([
      supabase.from('cities').select('*', head),
      supabase.from('categories').select('*', head),
      supabase.from('profiles').select('*', head),
      since('bookings', startToday),
      since('seat_bookings', startToday),
      since('room_bookings', startToday),
      since('bookings', startMonth),
      since('seat_bookings', startMonth),
      since('room_bookings', startMonth),
    ])
    setN({
      cities: c1.count ?? 0,
      categories: c2.count ?? 0,
      users: c3.count ?? 0,
      today: (t1.count ?? 0) + (t2.count ?? 0) + (t3.count ?? 0),
      month: (m1.count ?? 0) + (m2.count ?? 0) + (m3.count ?? 0),
    })
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function setStatus(id: number, status: string) {
    await supabase.from('vendors').update({ status }).eq('id', id)
    await load()
  }

  const pending = vendors.filter((v) => v.status === 'pending')
  const approved = vendors.filter((v) => v.status === 'approved')
  const rejected = vendors.filter((v) => v.status === 'rejected')

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const cards = [
    { label: 'Awaiting approval', n: pending.length, bg: 'bg-amber-50', num: 'text-amber-600', icon: <ClockIcon className="h-5 w-5 text-amber-600" /> },
    { label: 'Approved', n: approved.length, bg: 'bg-emerald-50', num: 'text-emerald-600', icon: <CheckCircleIcon className="h-5 w-5 text-emerald-600" /> },
    { label: 'Rejected', n: rejected.length, bg: 'bg-red-50', num: 'text-red-600', icon: <XCircleIcon className="h-5 w-5 text-red-600" /> },
    { label: 'Cities', n: n.cities, bg: 'bg-blue-50', num: 'text-blue-600', icon: <PinIcon className="h-5 w-5 text-blue-600" /> },
    { label: 'Categories', n: n.categories, bg: 'bg-purple-50', num: 'text-purple-600', icon: <GridIcon className="h-5 w-5 text-purple-600" /> },
  ]

  const today = [
    { label: 'Bookings today', n: n.today, sub: 'slots, seats and rooms', num: 'text-blue-600' },
    { label: 'Bookings this month', n: n.month, sub: 'not counting cancelled', num: 'text-emerald-600' },
    { label: 'Registered users', n: n.users, sub: 'customers and vendors', num: 'text-purple-600' },
    { label: 'Active businesses', n: approved.length, sub: 'live on the website', num: 'text-amber-600' },
  ]

  const panel = 'rounded-2xl bg-white shadow-sm ring-1 ring-black/5'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-navy">
            {greeting}, {name} 👋
          </h1>
          <p className="text-gray-500">
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
        <a
          href="/admin/businesses?status=pending"
          className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
        >
          + Review pending
        </a>
      </div>

      {/* Status cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className={`rounded-2xl p-5 ring-1 ring-black/5 ${c.bg}`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm">
              {c.icon}
            </span>
            <p className={`mt-4 text-3xl font-extrabold ${c.num}`}>{c.n}</p>
            <p className="text-sm text-gray-600">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Today */}
      <div>
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">Today on BookKaro</p>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {today.map((t) => (
            <div key={t.label} className={`${panel} p-5`}>
              <p className={`text-3xl font-extrabold ${t.num}`}>{t.n}</p>
              <p className="mt-1 font-bold text-navy">{t.label}</p>
              <p className="text-xs text-gray-500">{t.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Two panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className={panel}>
          <div className="flex items-start justify-between p-5">
            <div>
              <h3 className="text-lg font-bold text-navy">Awaiting approval</h3>
              <p className="text-sm text-gray-500">New listings that need a decision</p>
            </div>
            <a href="/admin/businesses?status=pending" className="text-sm font-semibold text-blue-600">
              View All →
            </a>
          </div>
          <div className="border-t">
            {pending.length === 0 ? (
              <p className="px-5 py-12 text-center text-gray-500">
                Nothing waiting — every listing has been reviewed.
              </p>
            ) : (
              pending.slice(0, 5).map((v) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 last:border-0">
                  <div>
                    <p className="font-semibold text-navy">{v.name}</p>
                    <p className="text-sm text-gray-500">
                      {v.categories?.name} · {v.cities?.name}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setStatus(v.id, 'approved')} className="rounded-full bg-green-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-green-700">
                      Approve
                    </button>
                    <button onClick={() => setStatus(v.id, 'rejected')} className="rounded-full border border-red-300 px-4 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50">
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className={panel}>
          <div className="flex items-start justify-between p-5">
            <div>
              <h3 className="text-lg font-bold text-navy">Recently registered</h3>
              <p className="text-sm text-gray-500">The latest businesses to sign up</p>
            </div>
            <a href="/admin/businesses" className="text-sm font-semibold text-blue-600">
              View All →
            </a>
          </div>
          <div className="border-t">
            {vendors.slice(0, 5).map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-3 border-b px-5 py-4 last:border-0">
                <div>
                  <p className="font-semibold text-navy">{v.name}</p>
                  <p className="text-sm text-gray-500">
                    {v.categories?.name} · {v.cities?.name}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${badge[v.status] ?? ''}`}>
                  {v.status}
                </span>
              </div>
            ))}
            {vendors.length === 0 && <p className="px-5 py-12 text-center text-gray-500">No businesses yet.</p>}
          </div>
        </section>
      </div>

      {/* Manage the directory */}
      <section className={panel}>
        <div className="p-5">
          <h3 className="text-lg font-bold text-navy">Manage the directory</h3>
          <p className="text-sm text-gray-500">Categories and cities drive the home page, the registration form and the footer</p>
        </div>
        <div className="grid border-t md:grid-cols-3 md:divide-x">
          {[
            { href: '/admin/categories', t: 'Edit categories', d: 'Add, rename or delete', icon: <TagIcon className="h-5 w-5 text-blue-600" />, bg: 'bg-blue-50' },
            { href: '/admin/cities', t: 'Manage cities', d: 'Add or edit the cities you serve', icon: <PinIcon className="h-5 w-5 text-purple-600" />, bg: 'bg-purple-50' },
            { href: '/admin/businesses', t: 'Review businesses', d: 'Approve, reject and search', icon: <BuildingIcon className="h-5 w-5 text-emerald-600" />, bg: 'bg-emerald-50' },
          ].map((q) => (
            <a key={q.t} href={q.href} className="flex items-center gap-4 p-5 hover:bg-gray-50">
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${q.bg}`}>{q.icon}</span>
              <span>
                <span className="block font-semibold text-navy">{q.t}</span>
                <span className="text-sm text-gray-500">{q.d}</span>
              </span>
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}