'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useProfile } from '@/lib/useProfile'
import PaymentModal from '@/components/PaymentModal'

type Props = {
  vendorId: number
  openTime: string
  closeTime: string
  slotMinutes: number
}

type Hold = { id: number; amount: number; seconds: number; slot: string }

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
const toStr = (m: number) =>
  String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')

const holdErrors: Record<string, string> = {
  login_required: 'Please log in to book this slot.',
  slot_taken: 'This slot was just taken by someone else. Please choose another.',
  past: 'This time has already passed. Please choose another slot.',
  invalid_slot: 'This slot is not available.',
  not_found: 'This business is not available for booking.',
}

export default function SlotPicker({ vendorId, openTime, closeTime, slotMinutes }: Props) {
  const { profile, loading } = useProfile()
  const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD
  const [date, setDate] = useState(today)
  const [booked, setBooked] = useState<string[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [refresh, setRefresh] = useState(0)
  const [hold, setHold] = useState<Hold | null>(null)
  const [working, setWorking] = useState(false)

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

  // step 1: hold the slot, then open the payment popup
  async function book() {
    if (!selected || !profile) return
    if (!profile.full_name || !profile.mobile) {
      setMsg({ ok: false, text: 'Your profile is missing a name or mobile number.' })
      return
    }
    setMsg(null)
    setWorking(true)
    const { data, error } = await supabase.rpc('hold_slot', {
      p_vendor: vendorId,
      p_date: date,
      p_slot: selected,
    })
    setWorking(false)

    if (error || !data?.ok) {
      setMsg({ ok: false, text: holdErrors[data?.error] ?? `Something went wrong: ${error?.message ?? data?.error ?? 'unknown error'}` })
      setSelected(null)
      setRefresh((r) => r + 1)
      return
    }
    setHold({ id: data.id, amount: data.amount, seconds: data.seconds, slot: selected })
    setRefresh((r) => r + 1)
  }

  // step 2: the demo payment
  async function pay(method: string) {
    if (!hold) return { ok: false, message: 'No active hold.' }
    const { data, error } = await supabase.rpc('pay_booking', {
      p_kind: 'slot',
      p_id: hold.id,
      p_method: method,
    })
    if (error || !data?.ok) {
      return {
        ok: false,
        message:
          data?.error === 'hold_expired'
            ? 'Your hold expired. Please select the slot again.'
            : 'Payment could not be completed. Please try again.',
      }
    }
    return { ok: true }
  }

  function finished() {
    if (hold) {
      setMsg({ ok: true, text: `Booking confirmed: ${date}, ${hold.slot}. You can see it in My Bookings.` })
    }
    setHold(null)
    setSelected(null)
    setRefresh((r) => r + 1)
  }

  async function closeModal() {
    if (hold) await supabase.rpc('release_hold', { p_kind: 'slot', p_id: hold.id })
    setHold(null)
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
        onChange={(e) => { setDate(e.target.value); setSelected(null); setMsg(null) }}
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
              onClick={() => { setSelected(s); setMsg(null) }}
              className={`rounded px-1 py-2 text-xs font-medium ${style}`}
            >
              {label}
            </button>
          )
        })}
      </div>

      {selected && !loading && !hold && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium">Slot: {selected}</p>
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
                {working ? 'Holding your slot...' : 'Continue to payment'}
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

      {msg && (
        <p className={`mt-3 text-sm font-medium ${msg.ok ? 'text-green-700' : 'text-red-600'}`}>
          {msg.text}
        </p>
      )}

      {hold && (
        <PaymentModal
          title="Appointment booking"
          subtitle={`${date} at ${hold.slot}`}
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