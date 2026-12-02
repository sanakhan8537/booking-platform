'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import type { Vendor } from '@/lib/vendorContext'

export type BookingRow = {
  key: string
  sortDate: string
  when: string
  detail: string
  name: string
  mobile: string
  status: string
  amount: number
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
  vehicles: { name: string; route: string | null; price: number } | null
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
  rooms: { name: string; price: number } | null
}

export const formatDate = (d: string) =>
  new Date(d + 'T00:00:00').toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

export function useVendorBookings(vendor: Vendor) {
  const [rows, setRows] = useState<BookingRow[]>([])
  const [loaded, setLoaded] = useState(false)

  const vendorId = vendor.id
  const type = vendor.categories?.booking_type
  const fees = vendor.fees

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoaded(false)
      const out: BookingRow[] = []

      if (type === 'SLOT') {
        const { data } = await supabase
          .from('bookings')
          .select('id, booking_date, slot_start, customer_name, customer_mobile, status, created_at')
          .eq('vendor_id', vendorId)
        for (const b of (data ?? []) as SlotRow[]) {
          out.push({
            key: `slot-${b.id}`,
            sortDate: b.booking_date,
            when: formatDate(b.booking_date),
            detail: `Slot ${b.slot_start}`,
            name: b.customer_name,
            mobile: b.customer_mobile,
            status: b.status,
            amount: fees ?? 0,
            createdAt: b.created_at,
          })
        }
      } else if (type === 'SEAT') {
        const { data } = await supabase
          .from('seat_bookings')
          .select('id, travel_date, seat_number, customer_name, customer_mobile, status, created_at, vehicle_id, vehicles!inner(name, route, price, vendor_id)')
          .eq('vehicles.vendor_id', vendorId)
        const groups = new Map<string, SeatRow[]>()
        for (const s of (data ?? []) as unknown as SeatRow[]) {
          const k = `${s.vehicle_id}|${s.travel_date}|${s.customer_mobile}|${s.status}`
          groups.set(k, [...(groups.get(k) ?? []), s])
        }
        Array.from(groups.entries()).forEach(([k, g]) => {
          const f = g[0]
          const seatNos = g.map((x) => x.seat_number).sort((a, b) => a - b)
          out.push({
            key: `seat-${k}`,
            sortDate: f.travel_date,
            when: formatDate(f.travel_date),
            detail: `${f.vehicles?.name ?? ''}${f.vehicles?.route ? ' • ' + f.vehicles.route : ''} • Seats ${seatNos.join(', ')}`,
            name: f.customer_name,
            mobile: f.customer_mobile,
            status: f.status,
            amount: (f.vehicles?.price ?? 0) * g.length,
            createdAt: f.created_at,
          })
        })
      } else if (type === 'ROOM') {
        const { data } = await supabase
          .from('room_bookings')
          .select('id, check_in, check_out, guests, customer_name, customer_mobile, status, created_at, rooms!inner(name, price, vendor_id)')
          .eq('rooms.vendor_id', vendorId)
        for (const r of (data ?? []) as unknown as RoomRow[]) {
          const nights = Math.round(
            (new Date(r.check_out).getTime() - new Date(r.check_in).getTime()) / 86400000
          )
          out.push({
            key: `room-${r.id}`,
            sortDate: r.check_in,
            when: `${formatDate(r.check_in)} to ${formatDate(r.check_out)}`,
            detail: `${r.rooms?.name ?? 'Room'} • ${r.guests} guest${r.guests > 1 ? 's' : ''} • ${nights} night${nights > 1 ? 's' : ''}`,
            name: r.customer_name,
            mobile: r.customer_mobile,
            status: r.status,
            amount: (r.rooms?.price ?? 0) * nights,
            createdAt: r.created_at,
          })
        }
      }

      if (!cancelled) {
        setRows(out)
        setLoaded(true)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [vendorId, type, fees])

  return { rows, loaded }
}