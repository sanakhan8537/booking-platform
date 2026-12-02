'use client'
import { useState } from 'react'
import { useVendor } from '@/lib/vendorContext'
import { useVendorBookings } from '@/lib/useVendorBookings'

export default function VendorBookingsPage() {
  const { vendor } = useVendor()
  const { rows, loaded } = useVendorBookings(vendor)
  const [filter, setFilter] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming')
  const [q, setQ] = useState('')

  const today = new Date().toLocaleDateString('en-CA')
  const text = q.trim().toLowerCase()
  const match = (r: { name: string; mobile: string }) =>
    !text || `${r.name} ${r.mobile}`.toLowerCase().includes(text)

  const confirmed = rows.filter((r) => r.status === 'booked')
  const lists = {
    upcoming: confirmed.filter((r) => r.sortDate >= today).sort((a, b) => a.sortDate.localeCompare(b.sortDate)),
    past: confirmed.filter((r) => r.sortDate < today).sort((a, b) => b.sortDate.localeCompare(a.sortDate)),
    cancelled: rows.filter((r) => r.status === 'cancelled').sort((a, b) => b.sortDate.localeCompare(a.sortDate)),
  }
  const shown = lists[filter].filter(match)

  if (vendor.categories?.booking_type === 'NONE') {
    return (
      <p className="rounded-2xl bg-white p-6 text-gray-600 shadow-sm ring-1 ring-black/5">
        Online booking is not enabled for this category yet.
      </p>
    )
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Bookings</h1>
          <p className="text-sm text-gray-500">Every booking made on {vendor.name}</p>
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by customer name or mobile"
          className="w-full rounded-full border bg-white px-5 py-2.5 text-sm outline-none focus:border-blue-600 md:w-80"
        />
      </div>

      <div className="mb-5 flex gap-2">
        {(['upcoming', 'past', 'cancelled'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold capitalize ${
              filter === f ? 'border-blue-600 bg-blue-600 text-white' : 'bg-white hover:border-blue-600'
            }`}
          >
            {f} ({lists[f].length})
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {shown.map((r) => (
          <div key={r.key} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
            <div>
              <p className="text-lg font-bold text-navy">{r.when}</p>
              <p className="text-sm text-gray-600">{r.detail}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold">{r.name}</p>
              <a href={`tel:${r.mobile}`} className="text-blue-600">📞 {r.mobile}</a>
            </div>
            <div className="text-right">
              {r.amount > 0 && <p className="font-bold text-blue-600">₹{r.amount}</p>}
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  r.status === 'cancelled'
                    ? 'bg-red-100 text-red-700'
                    : r.sortDate < today
                    ? 'bg-gray-100 text-gray-600'
                    : 'bg-green-100 text-green-700'
                }`}
              >
                {r.status === 'cancelled' ? 'Cancelled' : r.sortDate < today ? 'Completed' : 'Confirmed'}
              </span>
            </div>
          </div>
        ))}
        {loaded && shown.length === 0 && (
          <p className="rounded-2xl bg-white p-6 text-gray-500 shadow-sm ring-1 ring-black/5">
            No {filter} bookings.
          </p>
        )}
      </div>
    </div>
  )
}