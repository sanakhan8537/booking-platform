import { supabase } from '@/lib/supabase'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { gradientFor, taglineFor } from '@/lib/ui'

type Category = {
  id: number
  name: string
  slug: string
  icon: string | null
  image_url: string | null
  booking_type: string
  parent_id: number | null
}

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ city?: string }>
}) {
  const { city } = await searchParams
  const { data: cityData } = await supabase.from('cities').select('*').order('name')
  const { data: catData } = await supabase.from('categories').select('*').order('id')
  const cats = (catData ?? []) as Category[]
  const mains = cats.filter((c) => c.parent_id === null)
  const cityPart = city ? `?city=${city}` : ''

  return (
    <div className="min-h-screen bg-gray-50">
      <Header cities={cityData ?? []} selected={city} />
      <main className="mx-auto max-w-7xl px-6 py-10">
        <h1 className="text-3xl font-bold">All Categories</h1>
        <p className="mb-8 text-gray-500">Find the service you need and book it online.</p>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {mains.map((c, i) => {
            const children = cats.filter((s) => s.parent_id === c.id)
            return (
              <div key={c.id} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
                <a href={`/category/${c.slug}${cityPart}`}>
                  {c.image_url ? (
                    <img src={c.image_url} alt={c.name} className="h-36 w-full object-cover" />
                  ) : (
                    <div className={`flex h-36 items-center justify-center bg-gradient-to-br ${gradientFor(i)} text-6xl`}>
                      {c.icon ?? '📌'}
                    </div>
                  )}
                </a>
                <div className="p-5">
                  <a href={`/category/${c.slug}${cityPart}`} className="text-lg font-semibold hover:text-blue-600">
                    {c.name}
                  </a>
                  <p className="text-sm text-gray-500">{taglineFor(c.booking_type)}</p>
                  {children.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {children.map((s) => (
                        <a
                          key={s.id}
                          href={`/category/${c.slug}?sub=${s.slug}${city ? `&city=${city}` : ''}`}
                          className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700 hover:bg-blue-100"
                        >
                          {s.name}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </main>
      <Footer />
    </div>
  )
}