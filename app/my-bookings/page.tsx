'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { gradientFor } from '@/lib/ui'
import { CalendarIcon, ClockIcon, PhoneIcon, PinIcon } from '@/components/Icons'

type Kind = 'slot' | 'seat' | 'room'

type Item = {
  key: string
  kind: Kind
  ids: number[]
  title: string
  slug: string
  subtitle: string
  when: string
  detail: string
  amount: number | null
  status: string
  startDate: string
  endDate: string
  banner: string | null
  address: string | null
  mobile: string | null
  bookedOn: string
}

type Biz = {
  name: string
  slug: string
  banner_url: string | null
  address: string | null
  mobile: string | null
}

type SlotRow = {
  id: number
  booking_date: string
  slot_start: string
  status: string
  created_at: string
  vendors:
    | (Biz & { fees: number | null; slot_minutes: number; categories: { name: string } | null })
    | null
}

type SeatRow = {
  id: number
  travel_date: string
  seat_number: number
  status: string
  created_at: string
  vehicle_id: number
  vehicles: {
    name: string
    route: string | null
    departure_time: string | null
    price: number
    vendors: Biz | null
  } | null
}

type RoomRow = {
  id: number
  check_in: string
  check_out: string
  guests: number
  status: string
  created_at: string
  rooms: { name: string; price: number; vendors: Biz | null } | null
}

const formatDate = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

const formatStamp = (d: string) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const addMinutes = (t: string, m: number) => {
  const [h, min] = t.split(':').map(Number)
  const total = h * 60 + min + m
  return (
    String(Math.floor(total / 60) % 24).padStart(2, '0') +
    ':' +
    String(total % 60).padStart(2, '0')
  )
}

const kindInfo: Record<Kind, { icon: string; label: string }> = {
  slot: { icon: '📅', label: 'Appointment' },
  seat: { icon: '🎫', label: 'Seats' },
  room: { icon: '🏨', label: 'Room' },
}

const panel = 'rounded-2xl bg-white shadow-sm ring-1 ring-black/5'

export default function MyBookingsPage() {
  const [loading, setLoading] = useState(true)
  const [loggedIn, setLoggedIn] = useState(false)
  const [items, setItems] = useState<Item[]>([])
  const [tab, setTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const today = new Date().toLocaleDateString('en-CA')

  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser()
    if (!u.user) {
      setLoggedIn(false)
      setLoading(false)
      return
    }
    setLoggedIn(true)

    const biz = 'name, slug, banner_url, address, mobile'
    const [slots, seats, rooms] = await Promise.all([
      supabase
        .from('bookings')
        .select(`id, booking_date, slot_start, status, created_at, vendors(${biz}, fees, slot_minutes, categories(name))`)
        .order('booking_date', { ascending: false }),
      supabase
        .from('seat_bookings')
        .select(`id, travel_date, seat_number, status, created_at, vehicle_id, vehicles(name, route, departure_time, price, vendors(${biz}))`)
        .order('travel_date', { ascending: false }),
      supabase
        .from('room_bookings')
        .select(`id, check_in, check_out, guests, status, created_at, rooms(name, price, vendors(${biz}))`)
        .order('check_in', { ascending: false }),
    ])

    const list: Item[] = []

    // Appointments (doctor, salon)
    for (const b of (slots.data ?? []) as unknown as SlotRow[]) {
      const v = b.vendors
      list.push({
        key: `slot-${b.id}`,
        kind: 'slot',
        ids: [b.id],
        title: v?.name ?? 'Business',
        slug: v?.slug ?? '',
        subtitle: v?.categories?.name ?? 'Appointment',
        when: formatDate(b.booking_date),
        detail: `${b.slot_start} - ${addMinutes(b.slot_start, v?.slot_minutes ?? 10)}`,
        amount: v?.fees ?? null,
        status: b.status,
        startDate: b.booking_date,
        endDate: b.booking_date,
        banner: v?.banner_url ?? null,
        address: v?.address ?? null,
        mobile: v?.mobile ?? null,
        bookedOn: formatStamp(b.created_at),
      })
    }

    // Seats (bus, cinema): seats of one trip are grouped into one card
    const groups = new Map<string, SeatRow[]>()
    for (const s of (seats.data ?? []) as unknown as SeatRow[]) {
      const k = `${s.vehicle_id}|${s.travel_date}|${s.status}`
      groups.set(k, [...(groups.get(k) ?? []), s])
    }
    Array.from(groups.entries()).forEach(([k, g]) => {
      const first = g[0]
      const veh = first.vehicles
      const nos = g.map((r) => r.seat_number).sort((a, b) => a - b)
      list.push({
        key: `seat-${k}`,
        kind: 'seat',
        ids: g.map((r) => r.id),
        title: veh?.vendors?.name ?? 'Business',
        slug: veh?.vendors?.slug ?? '',
        subtitle: `${veh?.name ?? ''}${veh?.route ? ' • ' + veh.route : ''}`,
        when: formatDate(first.travel_date),
        detail: `${nos.length} seat${nos.length > 1 ? 's' : ''}: ${nos.join(', ')}${veh?.departure_time ? ' • ' + veh.departure_time : ''}`,
        amount: veh ? veh.price * g.length : null,
        status: first.status,
        startDate: first.travel_date,
        endDate: first.travel_date,
        banner: veh?.vendors?.banner_url ?? null,
        address: veh?.vendors?.address ?? null,
        mobile: veh?.vendors?.mobile ?? null,
        bookedOn: formatStamp(first.created_at),
      })
    })

    // Hotel rooms
    for (const r of (rooms.data ?? []) as unknown as RoomRow[]) {
      const nights = Math.round(
        (new Date(r.check_out).getTime() - new Date(r.check_in).getTime()) / 86400000
      )
      list.push({
        key: `room-${r.id}`,
        kind: 'room',
        ids: [r.id],
        title: r.rooms?.vendors?.name ?? 'Hotel',
        slug: r.rooms?.vendors?.slug ?? '',
        subtitle: r.rooms?.name ?? 'Room',
        when: `${formatDate(r.check_in)} to ${formatDate(r.check_out)}`,
        detail: `${nights} night${nights > 1 ? 's' : ''} • ${r.guests} guest${r.guests > 1 ? 's' : ''}`,
        amount: r.rooms ? r.rooms.price * nights : null,
        status: r.status,
        startDate: r.check_in,
        endDate: r.check_out,
        banner: r.rooms?.vendors?.banner_url ?? null,
        address: r.rooms?.vendors?.address ?? null,
        mobile: r.rooms?.vendors?.mobile ?? null,
        bookedOn: formatStamp(r.created_at),
      })
    }

    setItems(list)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function cancel(item: Item) {
    if (!window.confirm('Cancel this booking?')) return
    setMsg(null)
    const results = await Promise.all(
      item.ids.map((id) => supabase.rpc('cancel_booking', { p_kind: item.kind, p_id: id }))
    )
    const failed = results.some((r) => r.error || r.data !== 'ok')
    setMsg(
      failed
        ? { ok: false, text: 'Could not cancel this booking.' }
        : { ok: true, text: 'Booking cancelled. The slot is free again.' }
    )
    await load()
  }

  const upcoming = items
    .filter((i) => i.status === 'booked' && i.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
  const past = items
    .filter((i) => i.status === 'booked' && i.endDate < today)
    .sort((a, b) => b.startDate.localeCompare(a.startDate))
  const cancelled = items
    .filter((i) => i.status === 'cancelled')
    .sort((a, b) => b.startDate.localeCompare(a.startDate))

  const lists = { upcoming, past, cancelled }
  const shown = lists[tab]
  const total = upcoming.length + past.length

  const stats = [
    { n: total, label: 'Total bookings', icon: '📋', bg: 'bg-blue-50', num: 'text-blue-600' },
    { n: upcoming.length, label: 'Upcoming', icon: '⏰', bg: 'bg-emerald-50', num: 'text-emerald-600' },
    { n: past.length, label: 'Completed', icon: '✅', bg: 'bg-purple-50', num: 'text-purple-600' },
    { n: cancelled.length, label: 'Cancelled', icon: '✖️', bg: 'bg-red-50', num: 'text-red-600' },
  ]

  const emptyText = {
    upcoming: 'You have no upcoming bookings.',
    past: 'No completed bookings yet.',
    cancelled: 'You have not cancelled any bookings.',
  }

  return (
    <div className="min-h-screen bg-[#f7f9fc]">
      <Header cities={[]} />

      {/* Banner */}
      <section className="bg-gradient-to-br from-blue-700 to-indigo-600 px-6 py-10 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold md:text-4xl">My Bookings</h1>
            <p className="mt-1 text-blue-100">
              Appointments, seats and rooms you have booked, all in one place.
            </p>
          </div>
          <a
            href="/categories"
            className="rounded-full bg-white px-6 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50"
          >
            + Book something new
          </a>
        </div>
      </section>

      <main className="mx-auto max-w-5xl px-6 py-8">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className={`${panel} h-32 animate-pulse`} />
            ))}
          </div>
        ) : !loggedIn ? (
          <div className={`${panel} p-10 text-center`}>
            <p className="text-5xl">🔐</p>
            <h2 className="mt-3 text-xl font-bold text-navy">Log in to see your bookings</h2>
            <p className="mt-1 text-gray-500">Your appointments, seats and rooms will show up here.</p>
            <a href="/login" className="mt-5 inline-block rounded-full bg-blue-600 px-8 py-3 font-semibold text-white hover:bg-blue-700">
              Sign in
            </a>
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label} className={`rounded-2xl p-5 ring-1 ring-black/5 ${s.bg}`}>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-lg shadow-sm">
                    {s.icon}
                  </span>
                  <p className={`mt-3 text-3xl font-extrabold ${s.num}`}>{s.n}</p>
                  <p className="text-sm text-gray-600">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <div className="mb-5 flex flex-wrap gap-2">
              {(['upcoming', 'past', 'cancelled'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => { setTab(t); setMsg(null) }}
                  className={`rounded-full border px-5 py-2 text-sm font-semibold capitalize ${
                    tab === t ? 'border-blue-600 bg-blue-600 text-white' : 'bg-white hover:border-blue-600'
                  }`}
                >
                  {t === 'past' ? 'Completed' : t} ({lists[t].length})
                </button>
              ))}
            </div>

            {msg && (
              <p className={`mb-4 rounded-xl px-4 py-3 text-sm font-semibold ${msg.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                {msg.text}
              </p>
            )}

            {/* Cards */}
            <div className="space-y-4">
              {shown.map((i, idx) => {
                const canCancel = i.status === 'booked' && i.startDate >= today
                const isNext = tab === 'upcoming' && idx === 0
                const statusPill =
                  i.status === 'cancelled'
                    ? { cls: 'bg-red-100 text-red-700', text: 'Cancelled' }
                    : i.endDate < today
                    ? { cls: 'bg-gray-100 text-gray-600', text: 'Completed' }
                    : { cls: 'bg-green-100 text-green-700', text: 'Confirmed' }

                return (
                  <div
                    key={i.key}
                    className={`flex flex-col overflow-hidden sm:flex-row ${panel} ${isNext ? 'ring-2 ring-blue-600/50' : ''}`}
                  >
                    <div className="relative h-36 shrink-0 sm:h-auto sm:w-44">
                      {i.banner ? (
                        <img src={i.banner} alt={i.title} className="absolute inset-0 h-full w-full object-cover" />
                      ) : (
                        <div className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br ${gradientFor(i.title.length)} text-5xl`}>
                          {kindInfo[i.kind].icon}
                        </div>
                      )}
                      {isNext && (
                        <span className="absolute left-3 top-3 rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                          Next up
                        </span>
                      )}
                    </div>

                    <div className="flex-1 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-blue-600">
                            {kindInfo[i.kind].icon} {kindInfo[i.kind].label}
                          </p>
                          <h3 className="text-lg font-bold text-navy">{i.title}</h3>
                          <p className="text-sm text-gray-500">{i.subtitle}</p>
                        </div>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusPill.cls}`}>
                          {statusPill.text}
                        </span>
                      </div>

                      <div className="mt-3 space-y-1 text-sm text-gray-700">
                        <p className="flex items-center gap-2">
                          <CalendarIcon className="h-4 w-4 text-gray-400" /> {i.when}
                        </p>
                        <p className="flex items-center gap-2">
                          <ClockIcon className="h-4 w-4 text-gray-400" /> {i.detail}
                        </p>
                        {i.address && (
                          <p className="flex items-center gap-2">
                            <PinIcon className="h-4 w-4 text-gray-400" /> {i.address}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          {i.amount ? (
                            <p className="text-lg font-extrabold text-blue-600">₹{i.amount}</p>
                          ) : null}
                          <p className="text-xs text-gray-400">Booked on {i.bookedOn}</p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {i.slug && (
                            <a
                              href={`/vendor/${i.slug}`}
                              className="rounded-full border px-4 py-2 text-sm font-semibold hover:bg-gray-50"
                            >
                              {canCancel ? 'View business' : 'Book again'}
                            </a>
                          )}
                          {i.mobile && canCancel && (
                            <a
                              href={`tel:${i.mobile}`}
                              className="flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold hover:bg-gray-50"
                            >
                              <PhoneIcon /> Call
                            </a>
                          )}
                          {canCancel && (
                            <button
                              onClick={() => cancel(i)}
                              className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                            >
                              Cancel booking
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}

              {shown.length === 0 && (
                <div className={`${panel} p-10 text-center`}>
                  <p className="text-5xl">{tab === 'cancelled' ? '👍' : '🗓️'}</p>
                  <p className="mt-3 font-semibold text-navy">{emptyText[tab]}</p>
                  {tab === 'upcoming' && (
                    <a
                      href="/categories"
                      className="mt-5 inline-block rounded-full bg-blue-600 px-8 py-3 font-semibold text-white hover:bg-blue-700"
                    >
                      Explore categories
                    </a>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}