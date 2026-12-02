'use client'
import { useState } from 'react'
import { useVendor } from '@/lib/vendorContext'
import { useVendorBookings, formatDate } from '@/lib/useVendorBookings'

type Customer = { name: string; mobile: string; count: number; last: string; spent: number }

export default function VendorCustomersPage() {
  const { vendor } = useVendor()
  const { rows, loaded } = useVendorBookings(vendor)
  const [q, setQ] = useState('')

  const map = new Map<string, Customer>()
  for (const r of rows.filter((x) => x.status === 'booked')) {
    const c = map.get(r.mobile) ?? { name: r.name, mobile: r.mobile, count: 0, last: '', spent: 0 }
    c.count += 1
    c.spent += r.amount
    if (r.sortDate > c.last) {
      c.last = r.sortDate
      c.name = r.name
    }
    map.set(r.mobile, c)
  }
  const text = q.trim().toLowerCase()
  const customers = Array.from(map.values())
    .filter((c) => !text || `${c.name} ${c.mobile}`.toLowerCase().includes(text))
    .sort((a, b) => b.last.localeCompare(a.last))

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Customers</h1>
          <p className="text-sm text-gray-500">People who have booked {vendor.name}</p>
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or mobile"
          className="w-full rounded-full border bg-white px-5 py-2.5 text-sm outline-none focus:border-blue-600 md:w-80"
        />
      </div>

      <div className="space-y-3">
        {customers.map((c) => (
          <div key={c.mobile} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 font-bold uppercase text-blue-600">
                {c.name.charAt(0)}
              </span>
              <div>
                <p className="font-bold text-navy">{c.name}</p>
                <a href={`tel:${c.mobile}`} className="text-sm text-blue-600">📞 {c.mobile}</a>
              </div>
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-500">
              <span>{c.count} booking{c.count > 1 ? 's' : ''}</span>
              <span>Last: {formatDate(c.last)}</span>
              {c.spent > 0 && <span className="font-bold text-blue-600">₹{c.spent}</span>}
            </div>
          </div>
        ))}
        {loaded && customers.length === 0 && (
          <p className="rounded-2xl bg-white p-6 text-gray-500 shadow-sm ring-1 ring-black/5">
            No customers yet.
          </p>
        )}
      </div>
    </div>
  )
}