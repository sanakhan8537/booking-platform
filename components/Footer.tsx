'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Cat = { id: number; name: string; slug: string }

export default function Footer() {
  const [cats, setCats] = useState<Cat[]>([])

  useEffect(() => {
    supabase
      .from('categories')
      .select('id, name, slug')
      .is('parent_id', null)
      .order('id')
      .then(({ data }) => setCats((data ?? []) as Cat[]))
  }, [])

  const link = 'text-gray-500 hover:text-blue-600'
  const head = 'mb-4 text-xs font-bold uppercase tracking-wider text-navy'

  return (
    <footer>
      {/* Browse all categories */}
      <section className="border-t bg-[#f3f6fb] py-10">
        <div className="mx-auto max-w-7xl px-6">
          <p className="mb-5 text-xs font-bold uppercase tracking-wider text-navy">
            Browse all categories ({cats.length})
          </p>
          <ul className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm md:grid-cols-4">
            {cats.map((c) => (
              <li key={c.id}>
                <a href={`/category/${c.slug}`} className={link}>{c.name}</a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Main footer */}
      <section className="border-t bg-white py-12">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 md:grid-cols-5">
          <div className="md:col-span-2">
            <p className="text-xl font-extrabold text-navy">
              Book<span className="text-blue-600">Karo</span>
            </p>
            <p className="mt-3 max-w-sm text-sm text-gray-500">
              A local marketplace to discover, verify and book trusted services in your city,
              from doctor appointments to bus seats and hotel rooms.
            </p>
          </div>

          <div>
            <p className={head}>Features</p>
            <ul className="space-y-3 text-sm">
              <li><a href="/categories" className={link}>All Categories</a></li>
              <li><a href="/cities" className={link}>Explore Cities</a></li>
              <li><a href="/my-bookings" className={link}>My Bookings</a></li>
              <li><a href="/register-business" className={link}>List Your Business</a></li>
            </ul>
          </div>

          <div>
            <p className={head}>Solutions</p>
            <ul className="space-y-3 text-sm">
              <li><a href="/category/doctor" className={link}>For Clinics</a></li>
              <li><a href="/category/salon" className={link}>For Salons</a></li>
              <li><a href="/category/tour-and-travels" className={link}>For Travel Agencies</a></li>
              <li><a href="/category/hotels" className={link}>For Hotels</a></li>
            </ul>
          </div>

          <div>
            <p className={head}>Account</p>
            <ul className="space-y-3 text-sm">
              <li><a href="/login" className={link}>Login / Sign up</a></li>
              <li><a href="/dashboard" className={link}>Vendor Dashboard</a></li>
              <li><a href="/register-business" className={link}>Register Your Business</a></li>
            </ul>
          </div>
        </div>
      </section>

      <section className="border-t bg-[#f3f6fb] py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 text-sm text-gray-500">
          <p>© {new Date().getFullYear()} BookKaro. All rights reserved.</p>
          <div className="flex gap-6">
            <span>Privacy policy</span>
            <span>Terms and conditions</span>
          </div>
        </div>
      </section>

      <div className="h-16 bg-[#f3f6fb] md:hidden" />
    </footer>
  )
}