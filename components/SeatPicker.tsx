'use client'
import { Fragment, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useProfile } from '@/lib/useProfile'

type Vehicle = {
  id: number
  name: string
  route: string | null
  total_seats: number
  seat_columns: number
  departure_time: string | null
  price: number
}

export default function SeatPicker({
  vehicles,
  kind = 'bus',
}: {
  vehicles: Vehicle[]
  kind?: 'bus' | 'cinema'
}) {
  const isCinema = kind === 'cinema'
  const { profile, loading } = useProfile()
  const today = new Date().toLocaleDateString('en-CA')
  const [vehicleId, setVehicleId] = useState(vehicles[0].id)
  const [date, setDate] = useState(today)
  const [booked, setBooked] = useState<number[]>([])
  const [selected, setSelected] = useState<number[]>([])
  const [msg, setMsg] = useState('')
  const [refresh, setRefresh] = useState(0)

  const vehicle = vehicles.find((v) => v.id === vehicleId)!

  useEffect(() => {
    async function load() {
      const { data } = await supabase.rpc('get_booked_seats', {
        p_vehicle: vehicleId,
        p_date: date,
      })
      setBooked((data ?? []).map((r: { seat_number: number }) => r.seat_number))
    }
    load()
  }, [vehicleId, date, refresh])

  const cols = vehicle.seat_columns
  const rows = Math.ceil(vehicle.total_seats / cols)
  const aisleAfter = Math.ceil(cols / 2)

  function toggle(n: number) {
    setMsg('')
    setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]))
  }

  async function book() {
    if (selected.length === 0 || !profile) return
    if (!profile.full_name || !profile.mobile) {
      setMsg('Your profile is missing a name or mobile number.')
      return
    }
    const { error } = await supabase.from('seat_bookings').insert(
      selected.map((n) => ({
        vehicle_id: vehicleId,
        travel_date: date,
        seat_number: n,
        customer_name: profile.full_name,
        customer_mobile: profile.mobile,
      }))
    )
    if (error) {
      setMsg(
        error.code === '23505'
          ? 'One of these seats was just booked by someone else. Please choose again.'
          : 'Something went wrong. Please try again.'
      )
    } else {
      setMsg(`Booking confirmed: seats ${selected.join(', ')} on ${date}`)
    }
    setSelected([])
    setRefresh((r) => r + 1)
  }

  return (
    <div>
      <label className="text-sm font-medium">Select bus</label>
      <select
        value={vehicleId}
        onChange={(e) => { setVehicleId(Number(e.target.value)); setSelected([]); setMsg('') }}
        className="mt-1 mb-3 w-full rounded border px-3 py-2"
      >
        {vehicles.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name} ({v.total_seats} seats)
          </option>
        ))}
      </select>

      <p className="mb-3 text-sm text-gray-600">
        {vehicle.route} • Departs {vehicle.departure_time} • ₹{vehicle.price} per seat
      </p>

      <label className="text-sm font-medium">Travel date</label>
      <input
        type="date"
        min={today}
        value={date}
        onChange={(e) => { setDate(e.target.value); setSelected([]); setMsg('') }}
        className="mt-1 mb-4 w-full rounded border px-3 py-2"
      />

      <div className="mb-3 flex gap-3 text-xs">
        <span>🟩 Available</span><span>🟥 Booked</span><span>🟦 Selected</span>
      </div>

      <div className="space-y-2 rounded-lg border bg-gray-50 p-3">
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} className="flex justify-center gap-2">
            {Array.from({ length: cols }, (_, c) => {
              const n = r * cols + c + 1
              const spacer = c === aisleAfter - 1 && c !== cols - 1
              if (n > vehicle.total_seats) {
                return <div key={c} className="h-9 w-9" />
              }
              const isBooked = booked.includes(n)
              const isSelected = selected.includes(n)
              let style = 'bg-green-100 text-green-800 hover:bg-green-200'
              if (isBooked) style = 'bg-red-500 text-white cursor-not-allowed'
              else if (isSelected) style = 'bg-blue-600 text-white'
              return (
                <Fragment key={c}>
                  <button
                    disabled={isBooked}
                    onClick={() => toggle(n)}
                    className={`h-9 w-9 rounded text-xs font-medium ${style}`}
                  >
                    {n}
                  </button>
                  {spacer && <div className="w-5" />}
                </Fragment>
              )
            })}
          </div>
        ))}
      </div>

      {selected.length > 0 && !loading && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium">
            Seats: {[...selected].sort((a, b) => a - b).join(', ')} • Total: ₹
            {selected.length * vehicle.price}
          </p>
          {profile ? (
            <>
              <p className="text-sm text-gray-600">
                Booking as {profile.full_name} ({profile.mobile})
              </p>
              <button onClick={book} className="w-full rounded bg-blue-600 py-2 text-white">
                Book seats
              </button>
            </>
          ) : (
            <div className="rounded border bg-yellow-50 p-3 text-sm">
              Please log in to book these seats.
              <a href="/login" className="ml-2 font-medium text-blue-600">Login / Sign up</a>
            </div>
          )}
        </div>
      )}

      {msg && <p className="mt-3 text-sm font-medium text-blue-700">{msg}</p>}
    </div>
  )
}