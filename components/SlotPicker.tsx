'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useProfile } from '@/lib/useProfile'

type Props = {
  vendorId: number
  openTime: string
  closeTime: string
  slotMinutes: number
}

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
const toStr = (m: number) =>
  String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')

export default function SlotPicker({ vendorId, openTime, closeTime, slotMinutes }: Props) {
  const { profile, loading } = useProfile()
  const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD
  const [date, setDate] = useState(today)
  const [booked, setBooked] = useState<string[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    async function load() {
      const { data } = await supabase.rpc('get_booked_slots', {
        p_vendor: vendorId,
        p_date: date,
      })
      setBooked((data ?? []).map((r: { slot_start: string }) => r.slot_start))
    }
    load()
  }, [date, refresh, vendorId])

  const slots: string[] = []
  for (let t = toMin(openTime); t + slotMinutes <= toMin(closeTime); t += slotMinutes) {
    slots.push(toStr(t))
  }

  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()

  async function book() {
    if (!selected || !profile) return
    if (!profile.full_name || !profile.mobile) {
      setMsg('Your profile is missing a name or mobile number.')
      return
    }
    const { error } = await supabase.from('bookings').insert({
      vendor_id: vendorId,
      booking_date: date,
      slot_start: selected,
      customer_name: profile.full_name,
      customer_mobile: profile.mobile,
    })
    if (error) {
      setMsg(
        error.code === '23505'
          ? 'This slot was just booked by someone else. Please choose another.'
          : 'Something went wrong. Please try again.'
      )
    } else {
      setMsg(`Booking confirmed: ${date}, ${selected}`)
    }
    setSelected(null)
    setRefresh((r) => r + 1)
  }

  return (
    <div>
      <label className="text-sm font-medium">Select date</label>
      <input
        type="date"
        min={today}
        value={date}
        onChange={(e) => { setDate(e.target.value); setSelected(null); setMsg('') }}
        className="mt-1 mb-4 w-full rounded border px-3 py-2"
      />

      <div className="mb-3 flex gap-3 text-xs">
        <span>🟩 Available</span><span>🟥 Booked</span><span>🟦 Selected</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {slots.map((s) => {
          const isBooked = booked.includes(s)
          const isPast = date === today && toMin(s) <= nowMin
          const isSelected = selected === s
          const label = `${s}-${toStr(toMin(s) + slotMinutes)}`

          let style = 'bg-green-100 text-green-800 hover:bg-green-200'
          if (isBooked) style = 'bg-red-500 text-white cursor-not-allowed'
          else if (isPast) style = 'bg-gray-100 text-gray-400 cursor-not-allowed'
          else if (isSelected) style = 'bg-blue-600 text-white'

          return (
            <button
              key={s}
              disabled={isBooked || isPast}
              onClick={() => { setSelected(s); setMsg('') }}
              className={`rounded px-1 py-2 text-xs font-medium ${style}`}
            >
              {label}
            </button>
          )
        })}
      </div>

      {selected && !loading && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium">Slot: {selected}</p>
          {profile ? (
            <>
              <p className="text-sm text-gray-600">
                Booking as {profile.full_name} ({profile.mobile})
              </p>
              <button onClick={book} className="w-full rounded bg-blue-600 py-2 text-white">
                Book
              </button>
            </>
          ) : (
            <div className="rounded border bg-yellow-50 p-3 text-sm">
              Please log in to book this slot.
              <a href="/login" className="ml-2 font-medium text-blue-600">Login / Sign up</a>
            </div>
          )}
        </div>
      )}

      {msg && <p className="mt-3 text-sm font-medium text-blue-700">{msg}</p>}
    </div>
  )
}