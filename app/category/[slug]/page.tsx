import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import HScroll from '@/components/HScroll'
import { gradientFor, fmtTime } from '@/lib/ui'
import { PinIcon, CheckCircleIcon, PhoneIcon, ClockIcon } from '@/components/Icons'

type City = { id: number; name: string; slug: string }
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
  highlights: string[] | null
  city_id: number
  category_id: number
  categories: { name: string; slug: string; icon: string | null; booking_type: string } | null
  cities: { name: string } | null
}

type Params = { slug: string }
type Search = { city?: string; sub?: string; sort?: string; price?: string; limit?: string }

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>
}): Promise<Metadata> {
  const { slug } = await params
  const { data } = await supabase.from('categories').select('name').eq('slug', slug).single()
  const name = data?.name ?? 'Category'
  return {
    title: `${name} - book online | BookKaro`,
    description: `Browse and book trusted ${name.toLowerCase()} services in your city.`,
  }
}

const priceLabel = (type: string | undefined, fees: number | null) => {
  if (!fees) return ''
  if (type === 'ROOM') return `From ₹${fees} / night`
  if (type === 'SEAT') return `From ₹${fees}`
  return `₹${fees} per visit`
}

const sorts = [
  { key: 'recommended', label: 'Recommended' },
  { key: 'az', label: 'A - Z' },
  { key: 'price_low', label: 'Price: low to high' },
  { key: 'price_high', label: 'Price: high to low' },
]

const priceOptions = [
  { key: 'any', label: 'Any price' },
  { key: 'u500', label: 'Under ₹500' },
  { key: 'm1000', label: '₹500 - ₹1000' },
  { key: 'o1000', label: 'Above ₹1000' },
]

const priceOk = (fees: number | null, key: string) => {
  if (key === 'u500') return fees !== null && fees < 500
  if (key === 'm1000') return fees !== null && fees >= 500 && fees <= 1000
  if (key === 'o1000') return fees !== null && fees > 1000
  return true
}

function Radio({ active, href, label }: { active: boolean; href: string; label: string }) {
  return (
    <a href={href} className="flex items-center gap-2 py-1.5 text-sm text-gray-700 hover:text-blue-600">
      <span
        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
          active ? 'border-blue-600' : 'border-gray-400'
        }`}
      >
        {active && <span className="h-2 w-2 rounded-full bg-blue-600" />}
      </span>
      {label}
    </a>
  )
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<Search>
}) {
  const { slug } = await params
  const { city, sub, sort, price, limit: limitParam } = await searchParams

  const { data: cityData } = await supabase.from('cities').select('*').order('name')
  const cities = (cityData ?? []) as City[]

  const { data: catData } = await supabase.from('categories').select('*').order('id')
  const cats = (catData ?? []) as Category[]
  const category = cats.find((c) => c.slug === slug)
  if (!category) notFound()

  const subs = cats.filter((c) => c.parent_id === category.id)
  const ids = [category.id, ...subs.map((s) => s.id)]

  const selectedCity = cities.find((c) => c.slug === city)
  const selectedSub = subs.find((s) => s.slug === sub)
  const priceKey = priceOptions.some((p) => p.key === price) ? (price as string) : 'any'

  const { data: vendorData } = await supabase
    .from('vendors')
    .select('*, categories(name, slug, icon, booking_type), cities(name)')
    .in('category_id', ids)
  const all = (vendorData ?? []) as unknown as Vendor[]

  // filters and counts
  const byPrice = (list: Vendor[]) => list.filter((v) => priceOk(v.fees, priceKey))
  const byCity = (list: Vendor[]) =>
    selectedCity ? list.filter((v) => v.city_id === selectedCity.id) : list
  const bySub = (list: Vendor[]) =>
    selectedSub ? list.filter((v) => v.category_id === selectedSub.id) : list

  const filtered = byPrice(bySub(byCity(all)))
  const subCount = (id: number) => byPrice(byCity(all)).filter((v) => v.category_id === id).length
  const cityCount = (id: number) => byPrice(bySub(all)).filter((v) => v.city_id === id).length

  // sorting
  const sortKey = sorts.some((s) => s.key === sort) ? (sort as string) : 'recommended'
  const big = 1e12
  const sorted = [...filtered].sort((a, b) => {
    if (sortKey === 'az') return a.name.localeCompare(b.name)
    if (sortKey === 'price_low') return (a.fees ?? big) - (b.fees ?? big)
    if (sortKey === 'price_high') return (b.fees ?? -1) - (a.fees ?? -1)
    return b.id - a.id
  })

  // "load more"
  const limit = Math.min(Math.max(parseInt(limitParam ?? '12') || 12, 12), 120)
  const shown = sorted.slice(0, limit)
  const left = sorted.length - shown.length

  // link builder (keeps the other filters)
  const link = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams()
    const merged: Record<string, string | undefined> = {
      city,
      sub,
      sort,
      price,
      limit: limitParam,
      ...o,
    }
    Object.entries(merged).forEach(([k, v]) => {
      if (v) p.set(k, v)
    })
    const s = p.toString()
    return `/category/${slug}${s ? `?${s}` : ''}#listings`
  }

  const cityChips = cities.filter((c) => cityCount(c.id) > 0 || c.slug === city)
  const pill = 'rounded-full border px-4 py-2 text-sm font-semibold'
  const hasFilters = !!(city || sub || price)

  return (
    <div className="min-h-screen bg-[#f7f9fc]">
      <Header cities={cities} selected={city} />

      <main className="mx-auto max-w-7xl px-6 py-6">
        {/* Banner */}
        <section className="relative h-48 overflow-hidden rounded-3xl text-white md:h-56">
          {category.image_url ? (
            <img src={category.image_url} alt={category.name} className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <div className={`absolute inset-0 bg-gradient-to-br ${gradientFor(category.id)}`} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 to-slate-900/10" />
          <div className="relative flex h-full flex-col justify-end p-6 md:p-8">
            <nav className="mb-2 text-sm text-white/80">
              <a href="/" className="hover:underline">Home</a>
              {' / '}
              <a href="/categories" className="hover:underline">Categories</a>
              {' / '}
              <span className="text-white">{category.name}</span>
            </nav>
            <h1 className="text-3xl font-extrabold md:text-4xl">{category.name}</h1>
            <p className="mt-1 text-sm text-white/90">
              {subs.length} subcategor{subs.length === 1 ? 'y' : 'ies'} · {all.length} business
              {all.length === 1 ? '' : 'es'} listed
            </p>
          </div>
        </section>

        {/* Subcategories */}
        {subs.length > 0 && (
          <div className="mt-8">
            <HScroll title="Choose a subcategory" subtitle="Pick one to see the businesses listed under it">
              {[{ id: 0, name: 'All', slug: undefined, icon: '✨' }, ...subs].map((s) => {
                const isAll = s.id === 0
                const active = isAll ? !selectedSub : selectedSub?.id === s.id
                const count = isAll ? byPrice(byCity(all)).length : subCount(s.id)
                return (
                  <a
                    key={s.id}
                    href={link({ sub: isAll ? undefined : (s.slug as string), limit: undefined })}
                    className="w-28 shrink-0 text-center"
                  >
                    <span
                      className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full text-3xl transition ${
                        active
                          ? 'bg-blue-100 ring-2 ring-blue-600'
                          : 'bg-blue-50 hover:bg-blue-100'
                      }`}
                    >
                      {('icon' in s && s.icon) || category.icon || '📌'}
                    </span>
                    <span className={`mt-2 block text-sm font-semibold ${active ? 'text-blue-600' : 'text-navy'}`}>
                      {s.name}
                    </span>
                    <span className="text-xs text-gray-500">{count} listed</span>
                  </a>
                )
              })}
            </HScroll>
          </div>
        )}

        {/* City chips */}
        <div className="mt-8 flex flex-wrap items-center gap-2">
          <span className="mr-1 flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-gray-500">
            <PinIcon className="h-4 w-4" /> City
          </span>
          <a
            href={link({ city: undefined, limit: undefined })}
            className={`${pill} ${!selectedCity ? 'border-blue-600 bg-blue-600 text-white' : 'bg-white hover:border-blue-600'}`}
          >
            All cities <span className="ml-1 opacity-80">{byPrice(bySub(all)).length}</span>
          </a>
          {cityChips.map((c) => (
            <a
              key={c.id}
              href={link({ city: c.slug, limit: undefined })}
              className={`${pill} ${city === c.slug ? 'border-blue-600 bg-blue-600 text-white' : 'bg-white hover:border-blue-600'}`}
            >
              {c.name} <span className="ml-1 opacity-70">{cityCount(c.id)}</span>
            </a>
          ))}
        </div>

        {/* Listing header + sort */}
        <section id="listings" className="mt-10 scroll-mt-24">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold text-navy">
                All {selectedSub ? selectedSub.name.toLowerCase() : category.name.toLowerCase()}
              </h2>
              <p className="text-sm text-gray-500">Every business listed under this category</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {sorts.map((s) => (
                <a
                  key={s.key}
                  href={link({ sort: s.key === 'recommended' ? undefined : s.key, limit: undefined })}
                  className={`${pill} ${sortKey === s.key ? 'border-blue-600 bg-blue-600 text-white' : 'bg-white hover:border-blue-600'}`}
                >
                  {s.label}
                </a>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[17rem_1fr]">
            {/* Filters sidebar */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
                <div className="flex items-start justify-between border-b pb-4">
                  <div>
                    <p className="font-bold text-navy">Filters</p>
                    <p className="text-xs text-gray-500">{sorted.length} listings shown</p>
                  </div>
                  {hasFilters && (
                    <a href={`/category/${slug}#listings`} className="text-xs font-semibold text-blue-600">
                      Reset
                    </a>
                  )}
                </div>

                <div className="border-b py-4">
                  <p className="mb-2 font-semibold text-navy">City</p>
                  <Radio active={!selectedCity} href={link({ city: undefined, limit: undefined })} label="Every city" />
                  {cityChips.map((c) => (
                    <Radio
                      key={c.id}
                      active={city === c.slug}
                      href={link({ city: c.slug, limit: undefined })}
                      label={c.name}
                    />
                  ))}
                </div>

                <div className="pt-4">
                  <p className="mb-2 font-semibold text-navy">Price</p>
                  {priceOptions.map((p) => (
                    <Radio
                      key={p.key}
                      active={priceKey === p.key}
                      href={link({ price: p.key === 'any' ? undefined : p.key, limit: undefined })}
                      label={p.label}
                    />
                  ))}
                </div>
              </div>
            </aside>

            {/* Cards */}
            <div>
              <p className="mb-3 text-sm text-gray-500">
                Showing {shown.length} of {sorted.length}
              </p>

              {shown.length > 0 ? (
                <div className="space-y-4">
                  {shown.map((v) => (
                    <div
                      key={v.id}
                      className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 transition hover:shadow-lg hover:ring-blue-600/40 sm:flex-row"
                    >
                      <a href={`/vendor/${v.slug}`} className="relative block h-44 shrink-0 sm:h-auto sm:w-52">
                        {v.banner_url ? (
                          <img src={v.banner_url} alt={v.name} className="absolute inset-0 h-full w-full object-cover" />
                        ) : (
                          <div className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br ${gradientFor(category.id)} text-5xl`}>
                            {v.categories?.icon ?? category.icon ?? '📌'}
                          </div>
                        )}
                      </a>

                      <div className="flex-1 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h3 className="flex items-center gap-1.5 text-lg font-bold text-navy">
                            {v.name}
                            <CheckCircleIcon className="h-4 w-4 text-blue-600" />
                          </h3>
                          {v.fees ? (
                            <span className="rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
                              {priceLabel(v.categories?.booking_type, v.fees)}
                            </span>
                          ) : null}
                        </div>

                        <span className="mt-1 inline-flex items-center gap-1 rounded bg-blue-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                          Verified
                        </span>

                        <p className="mt-2 flex flex-wrap items-center gap-1 text-sm text-gray-500">
                          <span>{v.categories?.name}</span>
                          <span>·</span>
                          <PinIcon className="h-3.5 w-3.5" />
                          <span>{v.address ?? v.cities?.name}</span>
                        </p>

                        <p className="mt-2 line-clamp-2 text-sm text-gray-600">{v.tagline ?? v.description}</p>

                        {v.highlights && v.highlights.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {v.highlights.slice(0, 4).map((h) => (
                              <span key={h} className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                                {h}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-4 flex flex-wrap items-center gap-2">
                          <a
                            href={`/vendor/${v.slug}`}
                            className="rounded-full bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                          >
                            View Profile
                          </a>
                          {v.mobile && (
                            <a
                              href={`tel:${v.mobile}`}
                              className="flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold hover:bg-gray-50"
                            >
                              <PhoneIcon /> Call
                            </a>
                          )}
                          {v.open_time && v.close_time && (
                            <span className="ml-1 flex items-center gap-1.5 text-sm text-gray-500">
                              <ClockIcon className="h-4 w-4" />
                              {fmtTime(v.open_time)} – {fmtTime(v.close_time)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl bg-white p-6 text-gray-500 shadow-sm">
                  No businesses found here yet. Try another city, subcategory or price.
                </p>
              )}

              {left > 0 && (
                <div className="mt-8 text-center">
                  <a
                    href={link({ limit: String(limit + 12) })}
                    className="inline-block rounded-full border bg-white px-8 py-3 font-semibold hover:border-blue-600 hover:text-blue-600"
                  >
                    Load more ({left} left)
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <div className="mt-12">
        <Footer />
      </div>
    </div>
  )
}