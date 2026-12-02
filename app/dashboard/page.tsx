'use client'
import { useVendor } from '@/lib/vendorContext'
import { useVendorBookings, type BookingRow } from '@/lib/useVendorBookings'
import { CalendarIcon, UsersIcon, ClockIcon, CheckCircleIcon, PencilIcon, ExternalIcon } from '@/components/Icons'

const panel = 'rounded-2xl bg-white shadow-sm ring-1 ring-black/5'

function Stat({ icon, value, label, sub }: { icon: React.ReactNode; value: string | number; label: string; sub: string }) {
  return (
    <div className={`${panel} p-5`}>
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">{icon}</span>
      <p className="mt-4 text-3xl font-extrabold text-navy">{value}</p>
      <p className="font-bold text-navy">{label}</p>
      <p className="text-xs text-gray-500">{sub}</p>
    </div>
  )
}

function Line({ r }: { r: BookingRow }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 last:border-0">
      <div>
        <p className="font-semibold text-navy">{r.when}</p>
        <p className="text-sm text-gray-500">{r.detail}</p>
      </div>
      <div className="text-right text-sm">
        <p className="font-medium">{r.name}</p>
        <a href={`tel:${r.mobile}`} className="text-blue-600">📞 {r.mobile}</a>
      </div>
    </div>
  )
}

export default function DashboardOverview() {
  const { vendor, userName, rootSlug } = useVendor()
  const { rows, loaded } = useVendorBookings(vendor)
  const type = vendor.categories?.booking_type

  const today = new Date().toLocaleDateString('en-CA')
  const month = today.slice(0, 7)
  const confirmed = rows.filter((r) => r.status === 'booked')
  const todays = confirmed
    .filter((r) => r.sortDate === today)
    .sort((a, b) => a.detail.localeCompare(b.detail))
  const upcoming = confirmed
    .filter((r) => r.sortDate > today)
    .sort((a, b) => a.sortDate.localeCompare(b.sortDate))
    .slice(0, 5)
  const upcomingCount = confirmed.filter((r) => r.sortDate >= today).length
  const customers = new Set(confirmed.map((r) => r.mobile)).size
  const earnings = confirmed
    .filter((r) => r.sortDate.startsWith(month))
    .reduce((s, r) => s + r.amount, 0)

  // profile completeness
  const checks = [
    { ok: !!vendor.banner_url, label: 'Add a banner photo' },
    { ok: !!vendor.tagline, label: 'Add a tagline' },
    { ok: !!vendor.description, label: 'Write a description' },
    { ok: !!vendor.address, label: 'Add your address' },
    { ok: !!vendor.mobile, label: 'Add a contact number' },
    { ok: (vendor.highlights ?? []).length > 0, label: 'List your services or highlights' },
    ...(rootSlug === 'doctor' ? [{ ok: !!vendor.qualification, label: 'Add your qualification' }] : []),
  ]
  const done = checks.filter((c) => c.ok).length
  const percent = Math.round((done / checks.length) * 100)
  const missing = checks.filter((c) => !c.ok)

 const first = userName.split(' ')[0].replace(/^./, (c: string) => c.toUpperCase())
  const banner =
    vendor.status === 'approved'
      ? { cls: 'border-green-200 bg-green-50 text-green-800', text: 'Your listing is live', sub: 'Customers can find you in the directory and book online.' }
      : vendor.status === 'pending'
      ? { cls: 'border-amber-200 bg-amber-50 text-amber-800', text: 'Waiting for approval', sub: 'Our team is reviewing your listing. It goes live once approved.' }
      : { cls: 'border-red-200 bg-red-50 text-red-700', text: 'Your listing was not approved', sub: 'Please contact support.' }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-navy">Welcome back, {first} 👋</h1>
          <p className="text-gray-500">
            {vendor.name} · {vendor.categories?.name} · {vendor.cities?.name}
          </p>
        </div>
        <div className="flex gap-3">
          {vendor.status === 'approved' && (
            <a href={`/vendor/${vendor.slug}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700">
              <ExternalIcon className="h-4 w-4" /> View public page
            </a>
          )}
          <a href="/dashboard/profile" className="flex items-center gap-2 rounded-full border bg-white px-6 py-3 text-sm font-semibold hover:bg-gray-50">
            <PencilIcon className="h-4 w-4" /> Edit profile
          </a>
        </div>
      </div>

      <div className={`flex items-center gap-3 rounded-xl border px-5 py-4 ${banner.cls}`}>
        <CheckCircleIcon className="h-5 w-5 shrink-0" />
        <p>
          <span className="font-bold">{banner.text}</span> · {banner.sub}
        </p>
      </div>

      {type === 'NONE' ? (
        <p className={`${panel} p-6 text-gray-600`}>
          Online booking is not enabled for this category, so customers will call you directly from your profile.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Stat icon={<CalendarIcon />} value={loaded ? todays.length : '–'} label="Bookings today" sub="confirmed for today" />
            <Stat icon={<ClockIcon />} value={loaded ? upcomingCount : '–'} label="Upcoming bookings" sub="today and later" />
            <Stat icon={<UsersIcon />} value={loaded ? customers : '–'} label="Customers" sub="people who have booked you" />
            <Stat icon={<span className="text-lg font-bold">₹</span>} value={loaded ? `₹${earnings.toLocaleString('en-IN')}` : '–'} label="Estimated earnings" sub="this month, from confirmed bookings" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className={panel}>
              <div className="flex items-start justify-between p-5">
                <div>
                  <h3 className="text-lg font-bold text-navy">Today&apos;s schedule</h3>
                  <p className="text-sm text-gray-500">Bookings for today</p>
                </div>
                <a href="/dashboard/bookings" className="text-sm font-semibold text-blue-600">View All →</a>
              </div>
              <div className="border-t">
                {todays.length === 0 ? (
                  <p className="px-5 py-12 text-center text-gray-500">No bookings for today.</p>
                ) : (
                  todays.slice(0, 5).map((r) => <Line key={r.key} r={r} />)
                )}
              </div>
            </section>

            <section className={panel}>
              <div className="flex items-start justify-between p-5">
                <div>
                  <h3 className="text-lg font-bold text-navy">Upcoming bookings</h3>
                  <p className="text-sm text-gray-500">The next dates on your calendar</p>
                </div>
                <a href="/dashboard/bookings" className="text-sm font-semibold text-blue-600">View All →</a>
              </div>
              <div className="border-t">
                {upcoming.length === 0 ? (
                  <p className="px-5 py-12 text-center text-gray-500">No upcoming bookings yet.</p>
                ) : (
                  upcoming.map((r) => <Line key={r.key} r={r} />)
                )}
              </div>
            </section>
          </div>
        </>
      )}

      {/* Profile completeness */}
      <section className={`${panel} p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-navy">
              {percent === 100 ? 'Your profile is complete' : `Your profile is ${percent}% complete`}
            </h3>
            <p className="text-sm text-gray-500">
              {percent === 100
                ? 'Everything is filled in. Keep your prices and timings up to date.'
                : 'A complete profile gets more bookings.'}
            </p>
          </div>
          <span className="text-2xl font-extrabold text-blue-600">{percent}%</span>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-gray-100">
          <div className="h-full rounded-full bg-blue-600" style={{ width: `${percent}%` }} />
        </div>
        {missing.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {missing.map((m) => (
              <a key={m.label} href="/dashboard/profile" className="rounded-full bg-blue-50 px-4 py-1.5 text-sm text-blue-700 hover:bg-blue-100">
                + {m.label}
              </a>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <a href="/dashboard/profile" className={`${panel} p-6 hover:shadow-md`}>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <PencilIcon />
          </span>
          <p className="mt-4 text-lg font-bold text-navy">Edit your profile</p>
          <p className="mt-1 text-gray-600">Name, timings, address, photos and everything customers see on your page.</p>
          <p className="mt-3 text-sm font-semibold text-blue-600">Open →</p>
        </a>
        <a href="/dashboard/bookings" className={`${panel} p-6 hover:shadow-md`}>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <CalendarIcon />
          </span>
          <p className="mt-4 text-lg font-bold text-navy">Manage your bookings</p>
          <p className="mt-1 text-gray-600">See every upcoming, past and cancelled booking with customer details.</p>
          <p className="mt-3 text-sm font-semibold text-blue-600">Open →</p>
        </a>
      </div>
    </div>
  )
}