'use client'
import { Fragment, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useProfile } from '@/lib/useProfile'
import PaymentModal from '@/components/PaymentModal'

type Vehicle = {
  id: number
  name: string
  route: string | null
  total_seats: number
  seat_columns: number
  departure_time: string | null
  price: number
}

type Hold = { group: string; amount: number; seconds: number; seats: number[] }

const holdErrors: Record<string, string> = {
  login_required: 'Please log in to book seats.',
  seat_taken: 'One or more of these seats were just taken. Please choose again.',
  past: 'This departure time has already passed.',
  bad_seats: 'Please choose between 1 and 10 seats.',
  not_found: 'This service is not available for booking.',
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
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [hold, setHold] = useState<Hold | null>(null)
  const [working, setWorking] = useState(false)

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
  const sortedSeats = [...selected].sort((a, b) => a - b)

  function toggle(n: number) {
    setMsg(null)
    if (!selected.includes(n) && selected.length >= 10) {
      setMsg({ ok: false, text: 'You can book up to 10 seats at a time.' })
      return
    }
    setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]))
  }

  // step 1: hold the seats, then open the payment popup
  async function book() {
    if (selected.length === 0 || !profile) return
    if (!profile.full_name || !profile.mobile) {
      setMsg({ ok: false, text: 'Your profile is missing a name or mobile number.' })
      return
    }
    setMsg(null)
    setWorking(true)
    const { data, error } = await supabase.rpc('hold_seats', {
      p_vehicle: vehicleId,
      p_date: date,
      p_seats: sortedSeats,
    })
    setWorking(false)

    if (error || !data?.ok) {
      setMsg({ ok: false, text: holdErrors[data?.error] ?? 'Something went wrong. Please try again.' })
      setSelected([])
      setRefresh((r) => r + 1)
      return
    }
    setHold({ group: data.group, amount: data.amount, seconds: data.seconds, seats: sortedSeats })
    setRefresh((r) => r + 1)
  }

  // step 2: the demo payment
  async function pay(method: string) {
    if (!hold) return { ok: false, message: 'No active hold.' }
    const { data, error } = await supabase.rpc('pay_seat_group', {
      p_group: hold.group,
      p_method: method,
    })
    if (error || !data?.ok) {
      return {
        ok: false,
        message:
          data?.error === 'hold_expired'
            ? 'Your hold expired. Please select the seats again.'
            : 'Payment could not be completed. Please try again.',
      }
    }
    return { ok: true }
  }

  function finished() {
    if (hold) {
      setMsg({
        ok: true,
        text: `Booking confirmed: seats ${hold.seats.join(', ')} on ${date}. You can see it in My Bookings.`,
      })
    }
    setHold(null)
    setSelected([])
    setRefresh((r) => r + 1)
  }

  async function closeModal() {
    if (hold) await supabase.rpc('release_seat_hold', { p_group: hold.group })
    setHold(null)
    setSelected([])
    setRefresh((r) => r + 1)
  }

  return (
    <div>
      <label className="text-sm font-medium">{isCinema ? 'Select show' : 'Select bus'}</label>
      <select
        value={vehicleId}
        onChange={(e) => { setVehicleId(Number(e.target.value)); setSelected([]); setMsg(null) }}
        className="mt-1 mb-3 w-full rounded border px-3 py-2"
      >
        {vehicles.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name} ({v.total_seats} seats)
          </option>
        ))}
      </select>

      <p className="mb-3 text-sm text-gray-600">
        {vehicle.route} • {isCinema ? 'Show time' : 'Departs'} {vehicle.departure_time} • ₹{vehicle.price} per {isCinema ? 'ticket' : 'seat'}
      </p>

      <label className="text-sm font-medium">{isCinema ? 'Show date' : 'Travel date'}</label>
      <input
        type="date"
        min={today}
        value={date}
        onChange={(e) => { setDate(e.target.value); setSelected([]); setMsg(null) }}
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

      {selected.length > 0 && !loading && !hold && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium">
            Seats: {sortedSeats.join(', ')} • Total: ₹{selected.length * vehicle.price}
          </p>
          {profile ? (
            <>
              <p className="text-sm text-gray-600">
                Booking as {profile.full_name} ({profile.mobile})
              </p>
              <button
                onClick={book}
                disabled={working}
                className="w-full rounded bg-blue-600 py-2 text-white disabled:opacity-60"
              >
                {working ? 'Holding your seats...' : 'Continue to payment'}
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

      {msg && (
        <p className={`mt-3 text-sm font-medium ${msg.ok ? 'text-green-700' : 'text-red-600'}`}>
          {msg.text}
        </p>
      )}

      {hold && (
        <PaymentModal
          title={isCinema ? 'Movie tickets' : 'Bus seats'}
          subtitle={`${date} · Seats ${hold.seats.join(', ')}`}
          amount={hold.amount}
          seconds={hold.seconds}
          onPay={pay}
          onFinished={finished}
          onClose={closeModal}
        />
      )}
    </div>
  )
}