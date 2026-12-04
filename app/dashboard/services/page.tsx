'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useVendor } from '@/lib/vendorContext'
import { fmtTime } from '@/lib/ui'

type Vehicle = {
  id: number
  name: string
  route: string | null
  total_seats: number
  seat_columns: number
  departure_time: string | null
  price: number
}

type Room = {
  id: number
  name: string
  total_rooms: number
  max_guests: number
  price: number
  description: string | null
}

const input = 'mt-1 w-full rounded-xl border bg-white px-4 py-2.5 outline-none focus:border-blue-600'
const panel = 'rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5'

const empty = {
  name: '', route: '', time: '', seats: '40', cols: '4', price: '',
  total: '5', guests: '2', desc: '',
}

export default function ServicesPage() {
  const { vendor, rootSlug } = useVendor()
  const type = vendor.categories?.booking_type
  const isCinema = rootSlug === 'cinema-hall'

  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [loaded, setLoaded] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState(empty)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const load = useCallback(async () => {
    if (type === 'SEAT') {
      const { data } = await supabase.from('vehicles').select('*').eq('vendor_id', vendor.id).order('id')
      setVehicles((data ?? []) as Vehicle[])
    }
    if (type === 'ROOM') {
      const { data } = await supabase.from('rooms').select('*').eq('vendor_id', vendor.id).order('price')
      setRooms((data ?? []) as Room[])
    }
    setLoaded(true)
  }, [type, vendor.id])

  useEffect(() => {
    setEditId(null)
    setForm(empty)
    setMsg(null)
    load()
  }, [load])

  const set = (k: keyof typeof empty, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const fail = (text: string) => setMsg({ ok: false, text })

  async function submit() {
    setMsg(null)

    if (type === 'SEAT') {
      const seats = Number(form.seats)
      const cols = Number(form.cols)
      const price = Number(form.price)
      if (!form.name.trim()) return fail(isCinema ? 'Please enter the screen or show name.' : 'Please enter the bus name.')
      if (!form.route.trim()) return fail(isCinema ? 'Please enter the movie title.' : 'Please enter the route.')
      if (!form.time) return fail(isCinema ? 'Please choose the show time.' : 'Please choose the departure time.')
      if (!(seats >= 1 && seats <= 120)) return fail('Seats must be between 1 and 120.')
      if (!(price > 0)) return fail('Please enter a valid price.')

      const payload = {
        vendor_id: vendor.id,
        name: form.name.trim(),
        route: form.route.trim(),
        departure_time: form.time,
        total_seats: seats,
        seat_columns: cols,
        price,
      }
      const { error } = editId
        ? await supabase.from('vehicles').update(payload).eq('id', editId)
        : await supabase.from('vehicles').insert(payload)
      if (error) return fail('Could not save. Please try again.')
    } else if (type === 'ROOM') {
      const total = Number(form.total)
      const guests = Number(form.guests)
      const price = Number(form.price)
      if (!form.name.trim()) return fail('Please enter the room type name.')
      if (!(total >= 1 && total <= 200)) return fail('Number of rooms must be between 1 and 200.')
      if (!(guests >= 1 && guests <= 10)) return fail('Guests must be between 1 and 10.')
      if (!(price > 0)) return fail('Please enter a valid price per night.')

      const payload = {
        vendor_id: vendor.id,
        name: form.name.trim(),
        total_rooms: total,
        max_guests: guests,
        price,
        description: form.desc.trim() || null,
      }
      const { error } = editId
        ? await supabase.from('rooms').update(payload).eq('id', editId)
        : await supabase.from('rooms').insert(payload)
      if (error) return fail('Could not save. Please try again.')
    }

    setMsg({ ok: true, text: editId ? 'Changes saved.' : 'Added successfully.' })
    setEditId(null)
    setForm(empty)
    await load()
  }

  async function remove(table: 'vehicles' | 'rooms', id: number, name: string) {
    if (!window.confirm(`Delete ${name}?`)) return
    setMsg(null)
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) return fail('Could not delete, because it already has bookings. You can edit it instead.')
    setMsg({ ok: true, text: `${name} deleted.` })
    await load()
  }

  function editVehicle(v: Vehicle) {
    setEditId(v.id)
    setForm({
      ...empty,
      name: v.name,
      route: v.route ?? '',
      time: v.departure_time ?? '',
      seats: String(v.total_seats),
      cols: String(v.seat_columns),
      price: String(v.price),
    })
    setMsg(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function editRoom(r: Room) {
    setEditId(r.id)
    setForm({
      ...empty,
      name: r.name,
      total: String(r.total_rooms),
      guests: String(r.max_guests),
      price: String(r.price),
      desc: r.description ?? '',
    })
    setMsg(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const cancelEdit = () => {
    setEditId(null)
    setForm(empty)
    setMsg(null)
  }

  if (type !== 'SEAT' && type !== 'ROOM') {
    return (
      <p className={`${panel} text-gray-600`}>
        Your category uses time slots, which you manage from Business profile. There is nothing to add here.
      </p>
    )
  }

  const heading = type === 'ROOM' ? 'Rooms' : isCinema ? 'Shows' : 'Buses'
  const addLabel = type === 'ROOM' ? 'room type' : isCinema ? 'show' : 'bus'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy">{heading}</h1>
        <p className="text-sm text-gray-500">
          {type === 'ROOM'
            ? 'Add the room types customers can book, with their price and how many rooms you have.'
            : isCinema
            ? 'Add the shows customers can book. Each show gets its own seat map.'
            : 'Add your buses. Each bus gets its own seat map that customers pick from.'}
        </p>
      </div>

      {/* Form */}
      <section className={panel}>
        <h2 className="mb-4 text-lg font-bold text-navy">
          {editId ? `Edit ${addLabel}` : `Add a ${addLabel}`}
        </h2>

        {type === 'SEAT' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-sm font-semibold">
              {isCinema ? 'Screen / show name' : 'Bus name'}
              <input
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder={isCinema ? 'e.g. Screen 1 - Evening Show' : 'e.g. AC Sleeper'}
                className={input}
              />
            </label>
            <label className="block text-sm font-semibold">
              {isCinema ? 'Movie title' : 'Route'}
              <input
                value={form.route}
                onChange={(e) => set('route', e.target.value)}
                placeholder={isCinema ? 'e.g. Space Rangers (Hindi)' : 'e.g. Lucknow to Delhi'}
                className={input}
              />
            </label>
            <label className="block text-sm font-semibold">
              {isCinema ? 'Show time' : 'Departure time'}
              <input type="time" value={form.time} onChange={(e) => set('time', e.target.value)} className={input} />
            </label>
            <label className="block text-sm font-semibold">
              Total seats
              <input type="number" value={form.seats} onChange={(e) => set('seats', e.target.value)} className={input} />
            </label>
            <label className="block text-sm font-semibold">
              Seats per row
              <select value={form.cols} onChange={(e) => set('cols', e.target.value)} className={input}>
                {[2, 3, 4, 5, 6, 8].map((c) => (
                  <option key={c} value={c}>{c} seats per row</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Price per {isCinema ? 'ticket' : 'seat'} (₹)
              <input type="number" value={form.price} onChange={(e) => set('price', e.target.value)} className={input} />
            </label>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-sm font-semibold lg:col-span-2">
              Room type
              <input
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. Deluxe Room"
                className={input}
              />
            </label>
            <label className="block text-sm font-semibold">
              Number of rooms
              <input type="number" value={form.total} onChange={(e) => set('total', e.target.value)} className={input} />
            </label>
            <label className="block text-sm font-semibold">
              Max guests
              <input type="number" value={form.guests} onChange={(e) => set('guests', e.target.value)} className={input} />
            </label>
            <label className="block text-sm font-semibold">
              Price per night (₹)
              <input type="number" value={form.price} onChange={(e) => set('price', e.target.value)} className={input} />
            </label>
            <label className="block text-sm font-semibold sm:col-span-2 lg:col-span-3">
              Description (optional)
              <input
                value={form.desc}
                onChange={(e) => set('desc', e.target.value)}
                placeholder="e.g. Queen bed, AC, Wi-Fi, free breakfast"
                className={input}
              />
            </label>
          </div>
        )}

        {type === 'SEAT' && (
          <p className="mt-3 text-xs text-gray-500">
            Tip: seats are numbered row by row, with an aisle in the middle. Changing the seat count later does not move existing bookings.
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={submit} className="rounded-full bg-blue-600 px-8 py-3 font-semibold text-white hover:bg-blue-700">
            {editId ? 'Save changes' : `Add ${addLabel}`}
          </button>
          {editId && (
            <button onClick={cancelEdit} className="rounded-full border px-8 py-3 font-semibold hover:bg-gray-50">
              Cancel
            </button>
          )}
        </div>

        {msg && (
          <p className={`mt-4 rounded-xl px-4 py-3 text-sm font-semibold ${msg.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
            {msg.text}
          </p>
        )}
      </section>

      {/* List */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-navy">
          Your {heading.toLowerCase()} ({type === 'SEAT' ? vehicles.length : rooms.length})
        </h2>

        {type === 'SEAT' &&
          vehicles.map((v) => (
            <div key={v.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
              <div>
                <p className="text-lg font-bold text-navy">{isCinema ? `🎬 ${v.route}` : v.name}</p>
                <p className="text-sm text-gray-500">
                  {isCinema ? v.name : v.route} · {isCinema ? 'Show' : 'Departs'} {fmtTime(v.departure_time)} · {v.total_seats} seats
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className="text-lg font-extrabold text-blue-600">₹{v.price}</p>
                <button onClick={() => editVehicle(v)} className="rounded-full border px-4 py-2 text-sm font-semibold hover:bg-gray-50">
                  Edit
                </button>
                <button
                  onClick={() => remove('vehicles', v.id, v.name)}
                  className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}

        {type === 'ROOM' &&
          rooms.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
              <div>
                <p className="text-lg font-bold text-navy">{r.name}</p>
                <p className="text-sm text-gray-500">
                  {r.total_rooms} room{r.total_rooms > 1 ? 's' : ''} · up to {r.max_guests} guests
                  {r.description ? ` · ${r.description}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className="text-lg font-extrabold text-blue-600">₹{r.price}<span className="text-xs font-medium text-gray-500"> / night</span></p>
                <button onClick={() => editRoom(r)} className="rounded-full border px-4 py-2 text-sm font-semibold hover:bg-gray-50">
                  Edit
                </button>
                <button
                  onClick={() => remove('rooms', r.id, r.name)}
                  className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}

        {loaded && (type === 'SEAT' ? vehicles.length : rooms.length) === 0 && (
          <p className="rounded-2xl bg-white p-8 text-center text-gray-500 shadow-sm ring-1 ring-black/5">
            Nothing added yet. Add your first {addLabel} above, and it will appear on your public page for customers to book.
          </p>
        )}
      </section>
    </div>
  )
}