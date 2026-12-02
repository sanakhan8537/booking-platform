'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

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
}

type SlotRow = {
  id: number
  booking_date: string
  slot_start: string
  status: string
  vendors: {
    name: string
    slug: string
    fees: number | null
    slot_minutes: number
    categories: { name: string } | null
  } | null
}

type SeatRow = {
  id: number
  travel_date: string
  seat_number: number
  status: string
  vehicle_id: number
  vehicles: {
    name: string
    route: string | null
    departure_time: string | null
    price: number
    vendors: { name: string; slug: string } | null
  } | null
}

type RoomRow = {
  id: number
  check_in: string
  check_out: string
  guests: number
  status: string
  rooms: {
    name: string
    price: number
    vendors: { name: string; slug: string } | null
  } | null
}

const formatDate = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

const addMinutes = (t: string, m: number) => {
  const [h, min] = t.split(':').map(Number)
  const total = h * 60 + min + m
  return (
    String(Math.floor(total / 60) % 24).padStart(2, '0') +
    ':' +
    String(total % 60).padStart(2, '0')
  )
}

const kindIcon: Record<Kind, string> = { slot: '📅', seat: '🎫', room: '🏨' }

export default function MyBookingsPage() {
  const [loading, setLoading] = useState(true)
  const [loggedIn, setLoggedIn] = useState(false)
  const [items, setItems] = useState<Item[]>([])
  const [tab, setTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming')
  const [msg, setMsg] = useState('')

  const today = new Date().toLocaleDateString('en-CA')

  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser()
    if (!u.user) {
      setLoggedIn(false)
      setLoading(false)
      return
    }
    setLoggedIn(true)

    const [slots, seats, rooms] = await Promise.all([
      supabase
        .from('bookings')
        .select('id, booking_date, slot_start, status, vendors(name, slug, fees, slot_minutes, categories(name))')
        .order('booking_date', { ascending: false }),
      supabase
        .from('seat_bookings')
        .select('id, travel_date, seat_number, status, vehicle_id, vehicles(name, route, departure_time, price, vendors(name, slug))')
        .order('travel_date', { ascending: false }),
      supabase
        .from('room_bookings')
        .select('id, check_in, check_out, guests, status, rooms(name, price, vendors(name, slug))')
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
      })
    }

    // Seats (bus, cinema): seats of one trip are grouped into one card
    const groups = new Map<string, SeatRow[]>()
    for (const s of (seats.data ?? []) as unknown as SeatRow[]) {
      const k = `${s.vehicle_id}|${s.travel_date}|${s.status}`
      groups.set(k, [...(groups.get(k) ?? []), s])
    }
    Array.from(groups.entries()).forEach(([k, rows]) => {
      const first = rows[0]
      const veh = first.vehicles
      const seatNumbers = rows.map((r) => r.seat_number).sort((a, b) => a - b)
      list.push({
        key: `seat-${k}`,
        kind: 'seat',
        ids: rows.map((r) => r.id),
        title: veh?.vendors?.name ?? 'Business',
        slug: veh?.vendors?.slug ?? '',
        subtitle: `${veh?.name ?? ''}${veh?.route ? ' • ' + veh.route : ''}`,
        when: formatDate(first.travel_date),
        detail: `Seats ${seatNumbers.join(', ')}${veh?.departure_time ? ' • ' + veh.departure_time : ''}`,
        amount: veh ? veh.price * rows.length : null,
        status: first.status,
        startDate: first.travel_date,
        endDate: first.travel_date,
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
    setMsg('')
    const results = await Promise.all(
      item.ids.map((id) => supabase.rpc('cancel_booking', { p_kind: item.kind, p_id: id }))
    )
    const failed = results.some((r) => r.error || r.data !== 'ok')
    setMsg(failed ? 'Could not cancel this booking.' : 'Booking cancelled.')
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

  return (
    <div className="min-h-screen bg-gray-50">
      <Header cities={[]} />
      <main className="mx-auto max-w-3xl px-6 py-8">
        <h1 className="mb-1 text-3xl font-bold">My Bookings</h1>
        <p className="mb-6 text-gray-500">
          Appointments, seats and rooms you have booked.
        </p>

        {loading ? (
          <p>Loading...</p>
        ) : !loggedIn ? (
          <div className="rounded-xl bg-white p-6 shadow">
            <p className="mb-3">Please log in to see your bookings.</p>
            <a href="/login" className="rounded bg-blue-600 px-4 py-2 text-white">
              Login / Sign up
            </a>
          </div>
        ) : (
          <>
            <div className="mb-5 flex gap-2">
              {(['upcoming', 'past', 'cancelled'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => { setTab(t); setMsg('') }}
                  className={`rounded-full border px-4 py-1 capitalize ${
                    tab === t ? 'bg-blue-600 text-white' : 'bg-white'
                  }`}
                >
                  {t} ({lists[t].length})
                </button>
              ))}
            </div>

            {msg && <p className="mb-3 text-sm font-medium text-blue-700">{msg}</p>}

            <div className="space-y-4">
              {shown.map((i) => {
                const canCancel = i.status === 'booked' && i.startDate >= today
                return (
                  <div key={i.key} className="rounded-xl bg-white p-5 shadow">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-sm text-gray-500">
                          {kindIcon[i.kind]} {i.subtitle}
                        </p>
                        <h3 className="text-lg font-semibold">{i.title}</h3>
                        <p className="mt-1 text-sm">{i.when}</p>
                        <p className="text-sm text-gray-600">{i.detail}</p>
                        {i.amount ? (
                          <p className="mt-1 font-medium text-blue-600">₹{i.amount}</p>
                        ) : null}
                      </div>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          i.status === 'cancelled'
                            ? 'bg-red-100 text-red-700'
                            : i.endDate < today
                            ? 'bg-gray-100 text-gray-600'
                            : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {i.status === 'cancelled'
                          ? 'Cancelled'
                          : i.endDate < today
                          ? 'Completed'
                          : 'Confirmed'}
                      </span>
                    </div>

                    <div className="mt-4 flex gap-2">
                      {i.slug && (
                        <a
                          href={`/vendor/${i.slug}`}
                          className="rounded border px-4 py-2 text-sm hover:bg-gray-50"
                        >
                          View business
                        </a>
                      )}
                      {canCancel && (
                        <button
                          onClick={() => cancel(i)}
                          className="rounded border border-red-300 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                          Cancel booking
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
              {shown.length === 0 && (
                <p className="rounded-xl bg-white p-6 text-gray-500 shadow">
                  No {tab} bookings.
                </p>
              )}
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}