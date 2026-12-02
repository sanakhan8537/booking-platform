import { supabase } from '@/lib/supabase'
import { StarIcon } from '@/components/Icons'

type Testimonial = {
  id: number
  name: string
  city: string | null
  rating: number
  quote: string
}

const avatars = [
  'from-blue-600 to-cyan-500',
  'from-pink-600 to-rose-400',
  'from-emerald-600 to-teal-400',
  'from-purple-600 to-indigo-400',
]

export default async function Testimonials() {
  const { data } = await supabase
    .from('testimonials')
    .select('*')
    .order('sort_order')
    .limit(4)
  const items = (data ?? []) as Testimonial[]
  if (items.length === 0) return null

  return (
    <section className="mx-auto max-w-7xl px-6 py-12">
      <h2 className="text-2xl font-extrabold text-navy">What Our Users Say</h2>
      <div className="mt-2 h-1 w-12 rounded bg-blue-600" />

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((t, i) => (
          <div key={t.id} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <div className="flex items-center gap-3">
              <span
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${avatars[i % avatars.length]} text-lg font-bold text-white`}
              >
                {t.name.charAt(0)}
              </span>
              <div>
                <p className="font-bold text-navy">{t.name}</p>
                <p className="text-sm text-gray-500">{t.city}</p>
                <div className="mt-0.5 flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <StarIcon
                      key={n}
                      className={`h-4 w-4 ${n <= t.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                    />
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-4 text-gray-600">“{t.quote}”</p>
          </div>
        ))}
      </div>
    </section>
  )
}