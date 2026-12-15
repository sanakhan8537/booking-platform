'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Kind = 'slot' | 'seat' | 'room'
type Row = {
  key: string
  kind: Kind
  business: string
  detail: string
  when: string
  customer: string
  mobile: string
  status: string
  createdAt: string
}

type SlotRow = {
  id: number
  booking_date: string
  slot_start: string
  customer_name: string
  customer_mobile: string
  status: string
  created_at: string
  vendors: { name: string } | null
}
type SeatRow = {
  id: number
  travel_date: string
  seat_number: number
  customer_name: string
  customer_mobile: string
  status: string
  created_at: string
  vehicle_id: number
  vehicles: { name: string; route: string | null; vendors: { name: string } | null } | null
}
type RoomRow = {
  id: number
  check_in: string
  check_out: string
  guests: number
  customer_name: string
  customer_mobile: string
  status: string
  created_at: string
  rooms: { name: string; vendors: { name: string } | null } | null
}

const fmt = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

const kindLabel: Record<Kind, string> = { slot: '📅 Appointment', seat: '🎫 Seats', room: '🏨 Room' }

export default function AdminBookingsPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [loaded, setLoaded] = useState(false)
  const [kind, setKind] = useState<'all' | Kind>('all')
  const [status, setStatus] = useState('all')
  const [q, setQ] = useState('')

  useEffect(() => {
    async function load() {
      const [slots, seats, rooms] = await Promise.all([
        supabase
          .from('bookings')
          .select('id, booking_date, slot_start, customer_name, customer_mobile, status, created_at, vendors(name)')
                    .in('status', ['booked', 'cancelled'])
          .order('created_at', { ascending: false })
          .limit(300),
        supabase
          .from('seat_bookings')
          .select('id, travel_date, seat_number, customer_name, customer_mobile, status, created_at, vehicle_id, vehicles(name, route, vendors(name))')
                    .in('status', ['booked', 'cancelled'])
          .order('created_at', { ascending: false })
          .limit(500),
        supabase
          .from('room_bookings')
          .select('id, check_in, check_out, guests, customer_name, customer_mobile, status, created_at, rooms(name, vendors(name))')
                    .in('status', ['booked', 'cancelled'])
          .order('created_at', { ascending: false })
          .limit(300),
      ])

      const out: Row[] = []

      for (const b of (slots.data ?? []) as unknown as SlotRow[]) {
        out.push({
          key: `slot-${b.id}`,
          kind: 'slot',
          business: b.vendors?.name ?? 'Business',
          detail: `${fmt(b.booking_date)} at ${b.slot_start}`,
          when: b.booking_date,
          customer: b.customer_name,
          mobile: b.customer_mobile,
          status: b.status,
          createdAt: b.created_at,
        })
      }

      // seats of one trip and one customer become one row
      const groups = new Map<string, SeatRow[]>()
      for (const s of (seats.data ?? []) as unknown as SeatRow[]) {
        const k = `${s.vehicle_id}|${s.travel_date}|${s.customer_mobile}|${s.status}`
        groups.set(k, [...(groups.get(k) ?? []), s])
      }
      Array.from(groups.entries()).forEach(([k, g]) => {
        const f = g[0]
        const nos = g.map((x) => x.seat_number).sort((a, b) => a - b)
        out.push({
          key: `seat-${k}`,
          kind: 'seat',
          business: f.vehicles?.vendors?.name ?? 'Business',
          detail: `${fmt(f.travel_date)} · ${f.vehicles?.name ?? ''} · Seats ${nos.join(', ')}`,
          when: f.travel_date,
          customer: f.customer_name,
          mobile: f.customer_mobile,
          status: f.status,
          createdAt: f.created_at,
        })
      })

      for (const r of (rooms.data ?? []) as unknown as RoomRow[]) {
        out.push({
          key: `room-${r.id}`,
          kind: 'room',
          business: r.rooms?.vendors?.name ?? 'Hotel',
          detail: `${fmt(r.check_in)} to ${fmt(r.check_out)} · ${r.rooms?.name ?? ''} · ${r.guests} guest${r.guests > 1 ? 's' : ''}`,
          when: r.check_in,
          customer: r.customer_name,
          mobile: r.customer_mobile,
          status: r.status,
          createdAt: r.created_at,
        })
      }

      out.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      setRows(out)
      setLoaded(true)
    }
    load()
  }, [])

  const text = q.trim().toLowerCase()
  const shown = rows.filter(
    (r) =>
      (kind === 'all' || r.kind === kind) &&
      (status === 'all' || r.status === status) &&
      (!text || `${r.business} ${r.customer} ${r.mobile}`.toLowerCase().includes(text))
  )

  const pill = (active: boolean) =>
    `rounded-full border px-4 py-2 text-sm font-semibold ${
      active ? 'border-blue-600 bg-blue-600 text-white' : 'bg-white hover:border-blue-600'
    }`

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Bookings</h1>
          <p className="text-sm text-gray-500">Every appointment, seat and room booked on the platform</p>
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search business, customer or mobile"
          className="w-full rounded-full border bg-white px-5 py-2.5 text-sm outline-none focus:border-blue-600 md:w-80"
        />
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {(['all', 'slot', 'seat', 'room'] as const).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={pill(kind === k)}>
            {k === 'all' ? 'All types' : k === 'slot' ? 'Appointments' : k === 'seat' ? 'Seats' : 'Rooms'}
          </button>
        ))}
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="ml-auto rounded-full border bg-white px-4 py-2 text-sm font-semibold"
        >
          <option value="all">Any status</option>
          <option value="booked">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <p className="mb-3 text-sm text-gray-500">{shown.length} bookings</p>

      <div className="space-y-3">
        {shown.slice(0, 100).map((r) => (
          <div key={r.key} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <div>
              <p className="text-xs font-semibold text-gray-500">{kindLabel[r.kind]}</p>
              <p className="text-lg font-bold text-navy">{r.business}</p>
              <p className="text-sm text-gray-600">{r.detail}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold">{r.customer}</p>
              <a href={`tel:${r.mobile}`} className="text-blue-600">📞 {r.mobile}</a>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                r.status === 'cancelled' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
              }`}
            >
              {r.status === 'cancelled' ? 'Cancelled' : 'Confirmed'}
            </span>
          </div>
        ))}
        {loaded && shown.length === 0 && (
          <p className="rounded-2xl bg-white p-6 text-gray-500 shadow-sm">No bookings found.</p>
        )}
        {shown.length > 100 && (
          <p className="text-center text-sm text-gray-500">Showing the latest 100. Use the search to narrow down.</p>
        )}
      </div>
    </div>
  )
}