'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useProfile } from '@/lib/useProfile'

type Room = {
  id: number
  name: string
  total_rooms: number
  max_guests: number
  price: number
  description: string | null
}

const addDays = (date: string, n: number) => {
  const d = new Date(date + 'T00:00:00')
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-CA')
}

export default function RoomPicker({ rooms }: { rooms: Room[] }) {
  const { profile, loading } = useProfile()
  const today = new Date().toLocaleDateString('en-CA')
  const [checkIn, setCheckIn] = useState(today)
  const [checkOut, setCheckOut] = useState(addDays(today, 1))
  const [guests, setGuests] = useState(2)
  const [left, setLeft] = useState<Record<number, number>>({})
  const [msg, setMsg] = useState('')
  const [refresh, setRefresh] = useState(0)

  const nights = Math.round(
    (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000
  )

  useEffect(() => {
    async function load() {
      if (nights < 1) return
      const results = await Promise.all(
        rooms.map((r) =>
          supabase.rpc('rooms_left', {
            p_room: r.id,
            p_check_in: checkIn,
            p_check_out: checkOut,
          })
        )
      )
      const map: Record<number, number> = {}
      rooms.forEach((r, i) => { map[r.id] = results[i].data ?? 0 })
      setLeft(map)
    }
    load()
  }, [rooms, checkIn, checkOut, nights, refresh])

  function changeCheckIn(value: string) {
    setCheckIn(value)
    if (checkOut <= value) setCheckOut(addDays(value, 1))
    setMsg('')
  }

  async function book(roomId: number) {
    setMsg('')
    const { data, error } = await supabase.rpc('book_room', {
      p_room: roomId,
      p_check_in: checkIn,
      p_check_out: checkOut,
      p_guests: guests,
    })
    if (error) {
      setMsg('Something went wrong. Please try again.')
      return
    }
    const messages: Record<string, string> = {
      ok: `Booking confirmed: ${checkIn} to ${checkOut} (${nights} night${nights > 1 ? 's' : ''})`,
      sold_out: 'Sorry, this room type just sold out for your dates.',
      login_required: 'Please log in to book a room.',
      invalid_dates: 'Please choose valid dates.',
      too_many_guests: 'This room cannot fit that many guests.',
    }
    setMsg(messages[data as string] ?? 'Something went wrong. Please try again.')
    setRefresh((r) => r + 1)
  }

  const input = 'mt-1 mb-3 w-full rounded border px-3 py-2'

  return (
    <div>
      <label className="text-sm font-medium">Check-in</label>
      <input
        type="date"
        min={today}
        value={checkIn}
        onChange={(e) => changeCheckIn(e.target.value)}
        className={input}
      />

      <label className="text-sm font-medium">Check-out</label>
      <input
        type="date"
        min={addDays(checkIn, 1)}
        value={checkOut}
        onChange={(e) => { setCheckOut(e.target.value); setMsg('') }}
        className={input}
      />

      <label className="text-sm font-medium">Guests</label>
      <select
        value={guests}
        onChange={(e) => setGuests(Number(e.target.value))}
        className={input}
      >
        {[1, 2, 3, 4].map((g) => (
          <option key={g} value={g}>{g} guest{g > 1 ? 's' : ''}</option>
        ))}
      </select>

      <p className="mb-3 text-sm text-gray-600">
        {nights} night{nights > 1 ? 's' : ''}
      </p>

      <div className="space-y-3">
        {rooms.map((r) => {
          const available = left[r.id]
          const soldOut = available !== undefined && available <= 0
          const tooMany = guests > r.max_guests

          return (
            <div key={r.id} className="rounded-lg border p-3">
              <h3 className="font-semibold">{r.name}</h3>
              <p className="text-xs text-gray-500">{r.description}</p>
              <p className="mt-1 text-sm">
                Up to {r.max_guests} guests • ₹{r.price} / night
              </p>
              <p className="text-sm font-medium">
                ₹{r.price * Math.max(nights, 1)} for {Math.max(nights, 1)} night
                {nights > 1 ? 's' : ''}
              </p>

              {soldOut ? (
                <p className="mt-1 text-sm font-medium text-red-600">Sold out for these dates</p>
              ) : available !== undefined ? (
                <p className="mt-1 text-sm font-medium text-green-700">
                  {available} room{available > 1 ? 's' : ''} left
                </p>
              ) : null}

              {!loading && (
                profile ? (
                  <button
                    onClick={() => book(r.id)}
                    disabled={soldOut || tooMany || nights < 1}
                    className="mt-2 w-full rounded bg-blue-600 py-2 text-sm text-white disabled:bg-gray-300"
                  >
                    {tooMany ? `Fits up to ${r.max_guests} guests` : 'Book this room'}
                  </button>
                ) : (
                  <p className="mt-2 text-sm">
                    Please log in to book.
                    <a href="/login" className="ml-2 font-medium text-blue-600">Login / Sign up</a>
                  </p>
                )
              )}
            </div>
          )
        })}
      </div>

      {msg && <p className="mt-3 text-sm font-medium text-blue-700">{msg}</p>}
    </div>
  )
}