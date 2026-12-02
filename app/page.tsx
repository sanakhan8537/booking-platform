import { supabase } from '@/lib/supabase'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Testimonials from '@/components/Testimonials'
import { gradientFor, fmtTime, taglineFor } from '@/lib/ui'
import {
  PinIcon,
  SearchIcon,
  ShieldCheckIcon,
  UsersIcon,
  ClockIcon,
  CheckCircleIcon,
  PhoneIcon,
} from '@/components/Icons'

type City = { id: number; name: string; slug: string; state: string | null; image_url: string | null }
type Category = {
  id: number
  name: string
  slug: string
  icon: string | null
  image_url: string | null
  booking_type: string
  parent_id: number | null
}
type Vendor = {
  id: number
  name: string
  slug: string
  description: string | null
  tagline: string | null
  address: string | null
  mobile: string | null
  fees: number | null
  banner_url: string | null
  open_time: string | null
  close_time: string | null
  categories: { name: string; slug: string; icon: string | null; booking_type: string } | null
  cities: { name: string } | null
}

const priceLabel = (type: string | undefined, fees: number | null) => {
  if (!fees) return ''
  if (type === 'ROOM') return `From ₹${fees} / night`
  if (type === 'SEAT') return `From ₹${fees}`
  return `₹${fees} per visit`
}

const trust = [
  { icon: <ShieldCheckIcon className="h-7 w-7 text-green-600" />, a: 'Verified', b: 'Businesses' },
  { icon: <UsersIcon className="h-7 w-7 text-blue-600" />, a: 'Trusted', b: 'Vendors' },
  { icon: <ClockIcon className="h-7 w-7 text-amber-500" />, a: 'Instant', b: 'Booking' },
]

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ city?: string; q?: string }>
}) {
  const { city, q } = await searchParams
  const query = (q ?? '').replace(/[,()%]/g, ' ').trim()

  const { data: cityData } = await supabase.from('cities').select('*').order('name')
  const { data: catData } = await supabase.from('categories').select('*').order('id')
  const cities = (cityData ?? []) as City[]
  const cats = (catData ?? []) as Category[]
  const mains = cats.filter((c) => c.parent_id === null)
  const subs = cats.filter((c) => c.parent_id !== null)

  const selectedCity = cities.find((c) => c.slug === city)
  const cityPart = selectedCity ? `?city=${selectedCity.slug}` : ''

  let vq = supabase
    .from('vendors')
    .select('*, categories(name, slug, icon, booking_type), cities(name)')
    .order('id', { ascending: false })
    .limit(12)
  if (selectedCity) vq = vq.eq('city_id', selectedCity.id)
  if (query) {
    vq = vq.or(`name.ilike.%${query}%,tagline.ilike.%${query}%,description.ilike.%${query}%`)
  }
  const { data: vendorData } = await vq
  const vendors = (vendorData ?? []) as unknown as Vendor[]

  const popular = (subs.length > 0 ? subs : mains).slice(0, 6)
  const parentOf = (c: Category) => mains.find((m) => m.id === c.parent_id)

  return (
    <div className="min-h-screen bg-[#f7f9fc]">
      <Header cities={cities} selected={city} />

      {/* HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-blue-50">
        {/* photo on the right, fading into the background (add public/images/hero.jpg) */}
        <div
          className="absolute inset-y-0 right-0 hidden w-[58%] lg:block"
          style={{
            backgroundImage: "url('/images/hero.jpg')",
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 40%)',
            maskImage: 'linear-gradient(to right, transparent 0%, black 40%)',
          }}
        />
        <div className="absolute -right-24 top-10 hidden h-96 w-96 rounded-full bg-blue-100 blur-3xl lg:block" />

        {/* script text and floating cards */}
        <p className="absolute right-[34%] top-14 hidden -rotate-6 font-script text-4xl leading-tight text-blue-900 lg:block">
          Support
          <br />
          Local Business ♡
        </p>
        <div className="absolute right-10 top-1/2 hidden -translate-y-1/2 space-y-3 lg:block">
          {trust.map((t) => (
            <div key={t.a} className="flex w-56 items-center gap-3 rounded-xl bg-white px-4 py-3 shadow-lg ring-1 ring-black/5">
              {t.icon}
              <p className="leading-tight">
                <span className="block font-semibold text-navy">{t.a}</span>
                <span className="text-sm text-gray-500">{t.b}</span>
              </p>
            </div>
          ))}
        </div>

        <div className="relative mx-auto max-w-7xl px-6 py-14 md:py-20">
          <div className="max-w-2xl">
            <div className="mb-6 flex flex-wrap gap-2">
              {['Discover', 'Connect', 'Book'].map((w) => (
                <span key={w} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-blue-600 shadow-sm ring-1 ring-black/5">
                  <CheckCircleIcon className="h-4 w-4" />
                  {w}
                </span>
              ))}
            </div>

            <h1 className="text-4xl font-extrabold leading-tight text-navy md:text-6xl">
              Your Local Booking Platform,{' '}
              <span className="bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-500 bg-clip-text text-transparent">
                Made Simple
              </span>
            </h1>
            <p className="mt-4 text-gray-600">
              {selectedCity
                ? `Showing services in ${selectedCity.name}`
                : 'Doctors, salons, buses, movies and hotels in your city, all in one place.'}
            </p>

            {/* Search bar */}
            <form
              action="/#businesses"
              className="mt-8 flex items-center gap-2 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-black/5"
            >
              <label className="flex shrink-0 items-center gap-2 border-r px-3">
                <PinIcon className="h-4 w-4 text-navy" />
                <select
                  name="city"
                  defaultValue={city ?? ''}
                  className="w-24 cursor-pointer bg-transparent py-3 text-sm font-semibold outline-none sm:w-32"
                >
                  <option value="">All cities</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </label>
              <SearchIcon className="ml-1 hidden h-5 w-5 shrink-0 text-gray-400 sm:block" />
              <input
                name="q"
                defaultValue={query}
                placeholder="Search for business, service or category..."
                className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm outline-none"
              />
              <button
                type="submit"
                aria-label="Search"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700"
              >
                <SearchIcon className="h-5 w-5" />
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold text-navy">Popular Searches:</span>
              {mains.slice(0, 6).map((c) => (
                <a
                  key={c.id}
                  href={`/category/${c.slug}${cityPart}`}
                  className="rounded-full border bg-white px-4 py-1.5 text-gray-700 hover:border-blue-600 hover:text-blue-600"
                >
                  {c.name}
                </a>
              ))}
            </div>

            {/* trust cards on small screens */}
            <div className="mt-8 grid grid-cols-3 gap-2 lg:hidden">
              {trust.map((t) => (
                <div key={t.a} className="rounded-xl bg-white p-3 text-center shadow-sm ring-1 ring-black/5">
                  <div className="flex justify-center">{t.icon}</div>
                  <p className="mt-1 text-xs font-semibold text-navy">{t.a} {t.b}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BROWSE CATEGORIES */}
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-2xl font-extrabold text-navy">Browse Categories</h2>
          <a href="/categories" className="text-sm font-semibold text-blue-600">View all categories →</a>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {mains.slice(0, 12).map((c, i) => (
            <a
              key={c.id}
              href={`/category/${c.slug}${cityPart}`}
              className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition hover:-translate-y-1 hover:shadow-lg"
            >
              {c.image_url ? (
                <img src={c.image_url} alt={c.name} className="h-28 w-full object-cover" />
              ) : (
                <div className={`flex h-28 items-center justify-center bg-gradient-to-br ${gradientFor(i)} text-5xl`}>
                  {c.icon ?? '📌'}
                </div>
              )}
              <p className="p-3 text-center text-sm font-semibold">{c.name}</p>
            </a>
          ))}
        </div>
      </section>

      {/* BUSINESSES */}
      <section id="businesses" className="mx-auto max-w-7xl scroll-mt-24 px-6 pb-12">
        <h2 className="mb-5 text-2xl font-extrabold text-navy">
          {query
            ? `Results for "${query}"`
            : selectedCity
            ? `Businesses in ${selectedCity.name}`
            : 'Businesses near you'}
        </h2>

        {vendors.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {vendors.map((v) => (
              <div key={v.id} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition hover:shadow-lg">
                <a href={`/vendor/${v.slug}`} className="relative block">
                  {v.banner_url ? (
                    <img src={v.banner_url} alt={v.name} className="h-48 w-full object-cover" />
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-gradient-to-br from-blue-600 to-cyan-500 text-6xl">
                      {v.categories?.icon ?? '📌'}
                    </div>
                  )}
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
                    <CheckCircleIcon className="h-3.5 w-3.5" /> Verified
                  </span>
                  {v.fees ? (
                    <span className="absolute right-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-blue-700 shadow">
                      {priceLabel(v.categories?.booking_type, v.fees)}
                    </span>
                  ) : null}
                </a>
                <div className="p-5">
                  <h3 className="text-lg font-bold text-navy">{v.name}</h3>
                  <p className="text-sm text-blue-600">{v.categories?.name}</p>
                  <p className="mt-2 line-clamp-2 text-sm text-gray-600">{v.tagline ?? v.description}</p>
                  <p className="mt-3 flex items-center gap-1.5 text-sm text-gray-500">
                    <PinIcon className="h-4 w-4" /> {v.address ?? v.cities?.name}
                  </p>
                  {v.open_time && v.close_time && (
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-gray-500">
                      <ClockIcon className="h-4 w-4" /> {fmtTime(v.open_time)} – {fmtTime(v.close_time)}
                    </p>
                  )}
                  <div className="mt-4 flex gap-2">
                    <a href={`/vendor/${v.slug}`} className="flex-1 rounded-full bg-blue-600 py-2.5 text-center text-sm font-semibold text-white hover:bg-blue-700">
                      View Profile
                    </a>
                    {v.mobile && (
                      <a href={`tel:${v.mobile}`} className="flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-sm font-semibold hover:bg-gray-50" aria-label="Call">
                        <PhoneIcon /> Call
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-white p-6 text-gray-500 shadow-sm">
            No businesses found. Try another city or search term.
          </p>
        )}
      </section>

      {/* POPULAR RIGHT NOW */}
      <section className="bg-white py-12">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="mb-5 text-2xl font-extrabold text-navy">Popular right now</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((c) => {
              const parent = parentOf(c)
              const href = parent
                ? `/category/${parent.slug}?sub=${c.slug}${city ? `&city=${city}` : ''}`
                : `/category/${c.slug}${cityPart}`
              return (
                <a key={c.id} href={href} className="flex items-center gap-3 rounded-xl border p-4 hover:bg-blue-50">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 text-2xl">
                    {c.icon ?? parent?.icon ?? '📌'}
                  </span>
                  <span>
                    <span className="block font-semibold text-navy">{c.name}</span>
                    <span className="text-xs text-gray-500">{parent ? parent.name : taglineFor(c.booking_type)}</span>
                  </span>
                </a>
              )
            })}
          </div>
        </div>
      </section>

      {/* PROMO BANNERS */}
      <section className="mx-auto grid max-w-7xl gap-4 px-6 py-12 md:grid-cols-2">
        <a href={`/category/doctor${cityPart}`} className="rounded-3xl bg-gradient-to-br from-blue-700 to-cyan-500 p-8 text-white">
          <p className="text-2xl font-extrabold">Doctor appointments, sorted</p>
          <p className="mt-1 text-blue-100">Pick a time slot and book in seconds.</p>
          <span className="mt-4 inline-block rounded-full bg-white px-5 py-2 text-sm font-semibold text-blue-700">
            Book now
          </span>
        </a>
        <a href={`/category/tour-and-travels${cityPart}`} className="rounded-3xl bg-gradient-to-br from-orange-600 to-amber-400 p-8 text-white">
          <p className="text-2xl font-extrabold">Travel, seat by seat</p>
          <p className="mt-1 text-orange-50">Choose your exact seat on buses and in cinemas.</p>
          <span className="mt-4 inline-block rounded-full bg-white px-5 py-2 text-sm font-semibold text-orange-700">
            Pick your seat
          </span>
        </a>
      </section>

      {/* REGISTER YOUR BUSINESS */}
      <section className="bg-white py-14">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold text-navy">Register Your Business</h2>
            <div className="mt-6 space-y-5">
              {[
                ['01', 'Create your account', 'Sign up in a minute.'],
                ['02', 'Add your business', 'Photos, address, hours and what you offer.'],
                ['03', 'Start getting customers', 'Go live once approved and take bookings.'],
              ].map(([n, t, d]) => (
                <div key={n} className="flex gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 font-bold text-white">
                    {n}
                  </span>
                  <div>
                    <p className="font-semibold text-navy">{t}</p>
                    <p className="text-sm text-gray-500">{d}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/register-business" className="rounded-full bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700">
                Register Your Business
              </a>
              <a href="/login" className="rounded-full border px-6 py-3 font-semibold hover:bg-gray-50">
                Already listed? Login
              </a>
            </div>
          </div>
          <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-600 p-10 text-white">
            <p className="text-6xl">🏪</p>
            <ul className="mt-6 space-y-3 text-lg font-semibold">
              <li>✓ Free listing</li>
              <li>✓ More bookings</li>
              <li>✓ Your own dashboard</li>
            </ul>
          </div>
        </div>
      </section>
              <Testimonials />
      {/* DISCOVER CITIES */}
      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="text-2xl font-extrabold text-navy">Discover cities</h2>
          <a href="/cities" className="text-sm font-semibold text-blue-600">View more →</a>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {cities.slice(0, 8).map((c, i) => (
            <a
              key={c.id}
              href={`/?city=${c.slug}#businesses`}
              className="relative flex h-32 items-end overflow-hidden rounded-2xl"
            >
              {c.image_url ? (
                <img src={c.image_url} alt={c.name} className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <div className={`absolute inset-0 bg-gradient-to-br ${gradientFor(i)}`} />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <span className="relative p-3 font-semibold text-white">{c.name}</span>
            </a>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  )
}