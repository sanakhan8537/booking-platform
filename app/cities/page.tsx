import { supabase } from '@/lib/supabase'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { gradientFor } from '@/lib/ui'

type City = { id: number; name: string; slug: string; state: string | null; image_url: string | null }

export default async function CitiesPage() {
  const { data: cityData } = await supabase.from('cities').select('*').order('name')
  const cities = (cityData ?? []) as City[]
  const { data: v } = await supabase.from('vendors').select('city_id')

  const counts: Record<number, number> = {}
  for (const r of (v ?? []) as { city_id: number }[]) {
    counts[r.city_id] = (counts[r.city_id] ?? 0) + 1
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header cities={cities} />
      <main className="mx-auto max-w-7xl px-6 py-10">
        <h1 className="text-3xl font-bold">Explore Cities</h1>
        <p className="mb-8 text-gray-500">Pick your city to see local businesses.</p>

        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {cities.map((c, i) => (
            <a
              key={c.id}
              href={`/?city=${c.slug}#businesses`}
              className="relative flex h-44 items-end overflow-hidden rounded-2xl shadow-sm transition hover:shadow-lg"
            >
              {c.image_url ? (
                <img src={c.image_url} alt={c.name} className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <div className={`absolute inset-0 bg-gradient-to-br ${gradientFor(i)}`} />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              <div className="relative p-4 text-white">
                <p className="text-lg font-semibold">{c.name}</p>
                <p className="text-xs text-white/80">
                  {c.state ?? ''} {c.state ? '•' : ''} {counts[c.id] ?? 0} business
                  {(counts[c.id] ?? 0) === 1 ? '' : 'es'}
                </p>
              </div>
            </a>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}