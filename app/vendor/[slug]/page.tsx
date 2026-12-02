import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SlotPicker from '@/components/SlotPicker'
import SeatPicker from '@/components/SeatPicker'
import RoomPicker from '@/components/RoomPicker'
import { fmtTime } from '@/lib/ui'

const themes: Record<string, { icon: string; gradient: string }> = {
  doctor: { icon: '🩺', gradient: 'from-blue-700 to-cyan-500' },
  salon: { icon: '💇', gradient: 'from-pink-600 to-rose-400' },
  'tour-and-travels': { icon: '🚌', gradient: 'from-orange-600 to-amber-400' },
  'cinema-hall': { icon: '🎬', gradient: 'from-purple-700 to-indigo-500' },
  hotels: { icon: '🏨', gradient: 'from-emerald-700 to-teal-500' },
  default: { icon: '📌', gradient: 'from-slate-700 to-slate-500' },
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const { data } = await supabase
    .from('vendors')
    .select('name, description, tagline, categories(name), cities(name)')
    .eq('slug', slug)
    .single()

  const v = data as unknown as {
    name: string
    description: string | null
    tagline: string | null
    categories: { name: string } | null
    cities: { name: string } | null
  } | null

  if (!v) return { title: 'Not found | BookKaro' }
  return {
    title: `${v.name} - ${v.categories?.name} in ${v.cities?.name} | BookKaro`,
    description: (v.tagline ? v.tagline + '. ' : '') + (v.description ?? '').slice(0, 140),
  }
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 border-b py-3 text-sm last:border-0">
      <span className="text-gray-500">{label}</span>
      <span className="text-right font-medium text-gray-900">{value}</span>
    </div>
  )
}

const card = 'rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5'

export default async function VendorPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  const { data: cities } = await supabase.from('cities').select('*')
  const { data: vendor } = await supabase
    .from('vendors')
    .select('*, categories(name, slug, booking_type, parent_id), cities(name, slug)')
    .eq('slug', slug)
    .single()
  if (!vendor) notFound()

  const category = vendor.categories
  const bookingType = category?.booking_type

  // a subcategory (like Dentist) has a parent (Doctor)
  const { data: parent } = category?.parent_id
    ? await supabase.from('categories').select('name, slug').eq('id', category.parent_id).single()
    : { data: null }
  const rootSlug: string = parent?.slug ?? category?.slug
  const rootName: string = parent?.name ?? category?.name
  const theme = themes[rootSlug] ?? themes.default

  const isDoctor = rootSlug === 'doctor'
  const isCinema = rootSlug === 'cinema-hall'

  const { data: vehicles } =
    bookingType === 'SEAT'
      ? await supabase.from('vehicles').select('*').eq('vendor_id', vendor.id).order('id')
      : { data: null }
  const { data: rooms } =
    bookingType === 'ROOM'
      ? await supabase.from('rooms').select('*').eq('vendor_id', vendor.id).order('price')
      : { data: null }

  const { data: similar } = await supabase
    .from('vendors')
    .select('name, slug, banner_url, tagline, address')
    .eq('category_id', vendor.category_id)
    .eq('city_id', vendor.city_id)
    .neq('id', vendor.id)
    .limit(3)

  // price shown on the profile card
  let price: number | null = null
  let priceNote = ''
  if (bookingType === 'SLOT') {
    price = vendor.fees
    priceNote = isDoctor ? 'consultation fee' : 'starting price'
  } else if (bookingType === 'SEAT' && vehicles && vehicles.length > 0) {
    price = Math.min(...vehicles.map((v) => v.price))
    priceNote = isCinema ? 'per ticket, from' : 'per seat, from'
  } else if (bookingType === 'ROOM' && rooms && rooms.length > 0) {
    price = Math.min(...rooms.map((r) => r.price))
    priceNote = 'per night, from'
  }

  const citySlug = vendor.cities?.slug
  const mapQuery = encodeURIComponent(vendor.address ?? `${vendor.name} ${vendor.cities?.name ?? ''}`)

  const facts: { icon: string; label: string; value: string }[] = [
    {
      icon: '🕒',
      label: 'Timing',
      value:
        bookingType === 'SLOT' && vendor.open_time
          ? `${fmtTime(vendor.open_time)} - ${fmtTime(vendor.close_time)}`
          : 'As per schedule',
    },
    { icon: '📍', label: 'Location', value: vendor.address ?? vendor.cities?.name ?? '' },
    {
      icon: '💰',
      label: priceNote ? priceNote.replace(/^./, (c: string) => c.toUpperCase()) : 'Price',
      value: price ? `₹${price}` : 'Contact for price',
    },
    {
      icon: '⚡',
      label: 'Booking',
      value: bookingType && bookingType !== 'NONE' ? 'Instant online booking' : 'Call to enquire',
    },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <Header cities={cities ?? []} />

      {/* Banner */}
      <div className="relative h-60 w-full overflow-hidden md:h-72">
        {vendor.banner_url ? (
          <img src={vendor.banner_url} alt={vendor.name} className="h-full w-full object-cover" />
        ) : (
          <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${theme.gradient}`}>
            <span className="text-8xl opacity-90">{theme.icon}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/30" />
        <nav className="absolute left-0 right-0 top-4 mx-auto max-w-7xl px-6 text-sm text-white/90">
          <a href="/" className="hover:underline">Home</a>
          {' / '}
          <a href="/categories" className="hover:underline">Categories</a>
          {' / '}
          <a href={`/category/${rootSlug}?city=${citySlug}`} className="hover:underline">{rootName}</a>
          {' / '}
          <span className="text-white">{vendor.name}</span>
        </nav>
      </div>

      {/* Profile card */}
      <div className="relative mx-auto -mt-16 max-w-7xl px-6">
        <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-white p-6 shadow-lg ring-1 ring-black/5">
          <div className="flex items-center gap-4">
            <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${theme.gradient} text-3xl`}>
              {theme.icon}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold md:text-3xl">{vendor.name}</h1>
                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                  ✓ Verified
                </span>
              </div>
              <p className="text-sm text-blue-600">
                {category?.name} · {vendor.cities?.name}
              </p>
              {vendor.tagline && <p className="mt-1 text-sm text-gray-600">{vendor.tagline}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {vendor.mobile && (
              <a
                href={`tel:${vendor.mobile}`}
                className="rounded-xl border px-5 py-2.5 text-sm font-medium hover:bg-gray-50"
              >
                📞 Call
              </a>
            )}
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border px-5 py-2.5 text-sm font-medium hover:bg-gray-50"
            >
              🧭 Get directions
            </a>
          </div>
        </div>
      </div>

      <main className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-3">
        {/* LEFT COLUMN */}
        <div className="space-y-6 lg:col-span-2">
          {/* Quick facts */}
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                <p className="text-2xl">{f.icon}</p>
                <p className="mt-1 text-xs text-gray-500">{f.label}</p>
                <p className="text-sm font-semibold">{f.value}</p>
              </div>
            ))}
          </section>

          {/* Doctor stats */}
          {isDoctor && (vendor.qualification || vendor.experience_years || vendor.languages) && (
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {vendor.qualification && (
                <div className="rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-black/5">
                  <p className="text-xs text-gray-500">Qualification</p>
                  <p className="mt-1 font-semibold">{vendor.qualification}</p>
                </div>
              )}
              {vendor.experience_years && (
                <div className="rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-black/5">
                  <p className="text-xs text-gray-500">Experience</p>
                  <p className="mt-1 font-semibold">{vendor.experience_years}+ years</p>
                </div>
              )}
              {vendor.languages && (
                <div className="rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-black/5">
                  <p className="text-xs text-gray-500">Languages</p>
                  <p className="mt-1 font-semibold">{vendor.languages}</p>
                </div>
              )}
            </section>
          )}

          {/* About */}
          <section className={card}>
            <h2 className="mb-2 text-xl font-semibold">About</h2>
            <p className="leading-relaxed text-gray-700">
              {vendor.description ?? 'No description added yet.'}
            </p>
          </section>

          {/* Highlights */}
          {vendor.highlights && vendor.highlights.length > 0 && (
            <section className={card}>
              <h2 className="mb-3 text-xl font-semibold">
                {isDoctor ? 'Treatments and services' : bookingType === 'ROOM' ? 'Amenities' : 'Highlights'}
              </h2>
              <div className="flex flex-wrap gap-2">
                {vendor.highlights.map((h: string) => (
                  <span key={h} className="rounded-full bg-blue-50 px-4 py-1.5 text-sm text-blue-700">
                    ✓ {h}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Buses */}
          {bookingType === 'SEAT' && !isCinema && vehicles && vehicles.length > 0 && (
            <section className={card}>
              <h2 className="mb-3 text-xl font-semibold">Our buses</h2>
              <div className="space-y-3">
                {vehicles.map((v) => (
                  <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-4">
                    <div>
                      <p className="font-semibold">{v.name}</p>
                      <p className="text-sm text-gray-500">{v.route}</p>
                    </div>
                    <div className="text-right text-sm">
                      <p>Departs {fmtTime(v.departure_time)} • {v.total_seats} seats</p>
                      <p className="font-semibold text-blue-600">₹{v.price} per seat</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Cinema shows */}
          {isCinema && vehicles && vehicles.length > 0 && (
            <section className={card}>
              <h2 className="mb-3 text-xl font-semibold">Now showing</h2>
              <div className="space-y-3">
                {vehicles.map((v) => (
                  <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-4">
                    <div>
                      <p className="font-semibold">🎬 {v.route}</p>
                      <p className="text-sm text-gray-500">{v.name}</p>
                    </div>
                    <div className="text-right text-sm">
                      <p>Show time {fmtTime(v.departure_time)}</p>
                      <p className="font-semibold text-blue-600">₹{v.price} per ticket</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Hotel rooms */}
          {bookingType === 'ROOM' && rooms && rooms.length > 0 && (
            <section className={card}>
              <h2 className="mb-3 text-xl font-semibold">Rooms and rates</h2>
              <div className="space-y-3">
                {rooms.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-4">
                    <div>
                      <p className="font-semibold">{r.name}</p>
                      <p className="text-sm text-gray-500">{r.description}</p>
                    </div>
                    <div className="text-right text-sm">
                      <p>Up to {r.max_guests} guests</p>
                      <p className="font-semibold text-blue-600">₹{r.price} per night</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Details */}
          <section className={card}>
            <h2 className="mb-2 text-xl font-semibold">Details</h2>
            {bookingType === 'SLOT' && (
              <>
                <Row label="Timing" value={`${fmtTime(vendor.open_time)} - ${fmtTime(vendor.close_time)}`} />
                <Row label="Slot length" value={`${vendor.slot_minutes} minutes`} />
              </>
            )}
            {vendor.address && <Row label="Address" value={vendor.address} />}
            <Row label="City" value={vendor.cities?.name} />
            {vendor.mobile && (
              <Row
                label="Contact"
                value={
                  <a href={`tel:${vendor.mobile}`} className="text-blue-600">
                    📞 {vendor.mobile}
                  </a>
                }
              />
            )}
          </section>
        </div>

        {/* RIGHT COLUMN: booking card */}
        <aside className="lg:col-span-1">
          <div className="rounded-2xl bg-white p-6 shadow-md ring-1 ring-black/5 lg:sticky lg:top-24">
            {price ? (
              <div className="mb-4 border-b pb-4">
                <p className="text-3xl font-bold text-blue-600">₹{price}</p>
                <p className="text-sm text-gray-500">{priceNote}</p>
              </div>
            ) : null}

            <h2 className="mb-3 text-xl font-semibold">
              {bookingType === 'ROOM'
                ? 'Book a Room'
                : isCinema
                ? 'Book Tickets'
                : bookingType === 'SEAT'
                ? 'Book Seats'
                : 'Book Appointment'}
            </h2>

            {bookingType === 'SLOT' ? (
              <SlotPicker
                vendorId={vendor.id}
                openTime={vendor.open_time}
                closeTime={vendor.close_time}
                slotMinutes={vendor.slot_minutes}
              />
            ) : bookingType === 'SEAT' ? (
              vehicles && vehicles.length > 0 ? (
                <SeatPicker vehicles={vehicles} kind={isCinema ? 'cinema' : 'bus'} />
              ) : (
                <p className="text-sm text-gray-500">Nothing to book yet.</p>
              )
            ) : bookingType === 'ROOM' ? (
              rooms && rooms.length > 0 ? (
                <RoomPicker rooms={rooms} />
              ) : (
                <p className="text-sm text-gray-500">No rooms added yet.</p>
              )
            ) : (
              <p className="text-sm text-gray-500">
                Online booking is not available for this category yet. Please call to enquire.
              </p>
            )}
          </div>
        </aside>
      </main>

      {/* Similar businesses */}
      {similar && similar.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 pb-12">
          <h2 className="mb-4 text-2xl font-bold">
            More {category?.name} in {vendor.cities?.name}
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {similar.map((s) => (
              <a
                key={s.slug}
                href={`/vendor/${s.slug}`}
                className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition hover:shadow-lg"
              >
                {s.banner_url ? (
                  <img src={s.banner_url} alt={s.name} className="h-36 w-full object-cover" />
                ) : (
                  <div className={`flex h-36 items-center justify-center bg-gradient-to-br ${theme.gradient} text-5xl`}>
                    {theme.icon}
                  </div>
                )}
                <div className="p-4">
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-sm text-gray-500">{s.tagline ?? s.address}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      )}

      <Footer />
    </div>
  )
}