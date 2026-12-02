'use client'
import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { slugify } from '@/lib/slug'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

type City = { id: number; name: string; slug: string }
type Category = {
  id: number
  name: string
  slug: string
  parent_id: number | null
  booking_type: string
}

const input =
  'w-full rounded-xl border bg-white px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100'
const label = 'mb-1 block text-sm font-medium'

export default function RegisterBusinessPage() {
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)
  const [cities, setCities] = useState<City[]>([])
  const [categories, setCategories] = useState<Category[]>([])

  const [name, setName] = useState('')
  const [mobile, setMobile] = useState('')
  const [tagline, setTagline] = useState('')
  const [address, setAddress] = useState('')
  const [cityId, setCityId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [subId, setSubId] = useState('')
  const [fees, setFees] = useState('')
  const [openTime, setOpenTime] = useState('10:00')
  const [closeTime, setCloseTime] = useState('17:00')
  const [slotMinutes, setSlotMinutes] = useState('10')
  const [description, setDescription] = useState('')

  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser()
      setUser(u.user)
      const { data: c } = await supabase.from('cities').select('*').order('name')
      setCities(c ?? [])
      const { data: cat } = await supabase.from('categories').select('*').order('name')
      setCategories(cat ?? [])
      setChecking(false)
    }
    load()
  }, [])

  const mainCats = categories.filter((c) => c.parent_id === null)
  const subCats = categories.filter((c) => c.parent_id === Number(categoryId))
  // if a subcategory exists, the business is saved under the subcategory
  const finalCategory = categories.find((c) => c.id === Number(subId || categoryId))
  const type = finalCategory?.booking_type
  const isSlot = type === 'SLOT'

  async function submit() {
    setError('')
    const city = cities.find((c) => c.id === Number(cityId))

    if (!name.trim()) return setError('Please enter your business name.')
    if (!/^\d{10}$/.test(mobile)) return setError('Please enter a 10-digit mobile number.')
    if (!city) return setError('Please select a city.')
    if (!categoryId) return setError('Please select a category.')
    if (subCats.length > 0 && !subId) return setError('Please select a subcategory.')
    if (isSlot) {
      if (!fees || Number(fees) <= 0) return setError('Please enter a valid fee amount.')
      if (openTime >= closeTime) return setError('Closing time must be after opening time.')
    }

    setSaving(true)
    const slug = `${slugify(name)}-${city.slug}-${Math.random().toString(36).slice(2, 6)}`

    const { error } = await supabase.from('vendors').insert({
      name: name.trim(),
      slug,
      mobile,
      city_id: city.id,
      category_id: finalCategory!.id,
      fees: isSlot ? Number(fees) : null,
      tagline: tagline.trim() || null,
      address: address.trim() || null,
      description: description.trim() || null,
      open_time: openTime,
      close_time: closeTime,
      slot_minutes: Number(slotMinutes),
    })
    setSaving(false)

    if (error) {
      setError('Could not submit your business. Please try again.')
      return
    }
    setDone(true)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header cities={cities} />

      <section className="bg-gradient-to-br from-blue-700 to-indigo-600 px-6 py-12 text-center text-white">
        <h1 className="text-3xl font-bold md:text-4xl">List your business on BookKaro</h1>
        <p className="mt-2 text-blue-100">
          Register once and start getting bookings from customers in your city.
        </p>
      </section>

      <main className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-3">
        {/* FORM */}
        <div className="lg:col-span-2">
          {checking ? (
            <p>Loading...</p>
          ) : !user ? (
            <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-black/5">
              <p className="text-4xl">🔐</p>
              <h2 className="mt-3 text-xl font-semibold">Log in to continue</h2>
              <p className="mt-1 text-gray-500">You need an account to register your business.</p>
              <a href="/login" className="mt-5 inline-block rounded-xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700">
                Login / Sign up
              </a>
            </div>
          ) : done ? (
            <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-black/5">
              <p className="text-5xl">🎉</p>
              <h2 className="mt-3 text-2xl font-semibold">Thank you!</h2>
              <p className="mt-2 text-gray-600">
                Your business has been submitted and is waiting for admin approval.
                It will appear on the website once approved.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <a href="/dashboard" className="rounded-xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700">
                  Go to dashboard
                </a>
                <a href="/" className="rounded-xl border px-6 py-3 font-medium hover:bg-gray-50">
                  Back to home
                </a>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => { e.preventDefault(); submit() }}
              className="space-y-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5 md:p-8"
            >
              {/* 1. Basics */}
              <section className="space-y-4">
                <h2 className="text-lg font-semibold">1. Business details</h2>
                <div>
                  <label className={label}>Business or doctor name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dr. Sharma's Dental Clinic" className={input} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={label}>Mobile number</label>
                    <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="10-digit number" inputMode="numeric" className={input} />
                  </div>
                  <div>
                    <label className={label}>Tagline (optional)</label>
                    <input value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="One line about your business" className={input} />
                  </div>
                </div>
              </section>

              {/* 2. Location and category */}
              <section className="space-y-4">
                <h2 className="text-lg font-semibold">2. Location and category</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={label}>City</label>
                    <select value={cityId} onChange={(e) => setCityId(e.target.value)} className={input}>
                      <option value="">Select city</option>
                      {cities.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={label}>Address (optional)</label>
                    <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Area, city" className={input} />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={label}>Category</label>
                    <select
                      value={categoryId}
                      onChange={(e) => { setCategoryId(e.target.value); setSubId('') }}
                      className={input}
                    >
                      <option value="">Select category</option>
                      {mainCats.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  {subCats.length > 0 && (
                    <div>
                      <label className={label}>Subcategory</label>
                      <select value={subId} onChange={(e) => setSubId(e.target.value)} className={input}>
                        <option value="">Select subcategory</option>
                        {subCats.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </section>

              {/* 3. Pricing and timing (only for slot categories) */}
              {isSlot && (
                <section className="space-y-4">
                  <h2 className="text-lg font-semibold">3. Fees and timing</h2>
                  <div className="grid gap-4 sm:grid-cols-4">
                    <div>
                      <label className={label}>Fees (₹)</label>
                      <input type="number" value={fees} onChange={(e) => setFees(e.target.value)} className={input} />
                    </div>
                    <div>
                      <label className={label}>Opens at</label>
                      <input type="time" value={openTime} onChange={(e) => setOpenTime(e.target.value)} className={input} />
                    </div>
                    <div>
                      <label className={label}>Closes at</label>
                      <input type="time" value={closeTime} onChange={(e) => setCloseTime(e.target.value)} className={input} />
                    </div>
                    <div>
                      <label className={label}>Slot length</label>
                      <select value={slotMinutes} onChange={(e) => setSlotMinutes(e.target.value)} className={input}>
                        {['10', '15', '20', '30', '45', '60'].map((m) => (
                          <option key={m} value={m}>{m} min</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>
              )}

              {finalCategory && !isSlot && (
                <p className="rounded-xl bg-blue-50 p-4 text-sm text-blue-800">
                  {type === 'SEAT'
                    ? 'You will add your buses or shows, with seats and prices, from your dashboard after approval.'
                    : type === 'ROOM'
                    ? 'You will add your room types and prices from your dashboard after approval.'
                    : 'Your business will be listed with your contact details.'}
                </p>
              )}

              {/* 4. About */}
              <section className="space-y-4">
                <h2 className="text-lg font-semibold">{isSlot ? '4' : '3'}. About your business</h2>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  placeholder="Services, experience, what makes you different..."
                  className={input}
                />
              </section>

              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-blue-600 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Submitting...' : 'Submit for approval'}
              </button>
            </form>
          )}
        </div>

        {/* SIDEBAR */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
            <h3 className="mb-4 font-semibold">How it works</h3>
            <div className="space-y-4">
              {[
                ['01', 'Create your account', 'Sign up in a minute.'],
                ['02', 'Submit your details', 'Fill in this form.'],
                ['03', 'Get approved', 'Our team reviews your listing.'],
                ['04', 'Start getting bookings', 'Manage everything from your dashboard.'],
              ].map(([n, t, d]) => (
                <div key={n} className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                    {n}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{t}</p>
                    <p className="text-xs text-gray-500">{d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-6 text-white">
            <p className="font-semibold">Why list with us?</p>
            <ul className="mt-3 space-y-2 text-sm text-blue-100">
              <li>✓ Free listing</li>
              <li>✓ Live online bookings</li>
              <li>✓ Your own dashboard</li>
              <li>✓ Update your profile and photos anytime</li>
            </ul>
          </div>
        </aside>
      </main>

      <Footer />
    </div>
  )
}