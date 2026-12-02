'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { PinIcon, SearchIcon, LogoutIcon } from '@/components/Icons'

type City = { id: number; name: string; slug: string }

export default function Header({ cities, selected }: { cities: City[]; selected?: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const [user, setUser] = useState<User | null>(null)
  const [role, setRole] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function loadRole(u: User | null) {
      if (!u) {
        setRole(null)
        return
      }
      const { data } = await supabase.from('profiles').select('role').eq('id', u.id).single()
      setRole(data?.role ?? null)
    }
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user)
      loadRole(data.user)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setTimeout(() => loadRole(session?.user ?? null), 0)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  async function logout() {
    await supabase.auth.signOut()
    setOpen(false)
    router.refresh()
  }

  const isHome = pathname === '/'
  const name = (user?.user_metadata?.full_name as string | undefined) ?? user?.email ?? ''
  const nav = [
    { href: '/', label: 'Home' },
    { href: '/cities', label: 'Explore' },
    { href: '/categories', label: 'Categories' },
  ]
  const item = 'block px-4 py-2 text-sm hover:bg-gray-50'

  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-5 px-4 py-3 md:px-6">
          {/* Logo */}
          <a href="/" className="flex shrink-0 items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-500 font-extrabold text-white">
              B
            </span>
            <span className="text-lg font-extrabold leading-none text-navy">
              Book<span className="text-blue-600">Karo</span>
            </span>
          </a>

          {/* Nav with active underline */}
          <nav className="hidden items-center gap-7 md:flex">
            {nav.map((n) => {
              const active = pathname === n.href
              return (
                <a
                  key={n.href}
                  href={n.href}
                  className={`border-b-2 pb-1 text-[15px] font-semibold ${
                    active
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-700 hover:text-blue-600'
                  }`}
                >
                  {n.label}
                </a>
              )
            })}
          </nav>

          {/* Search (not on home, the hero already has one) */}
          {isHome ? (
            <div className="flex-1" />
          ) : (
            <form action="/#businesses" className="mx-auto hidden max-w-md flex-1 lg:block">
              <div className="relative">
                <SearchIcon className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  name="q"
                  placeholder="Search businesses, category or city"
                  className="w-full rounded-full bg-gray-100 py-2.5 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </form>
          )}

          <div className="ml-auto flex items-center gap-3">
            {cities.length > 0 && (
              <label className="hidden items-center gap-1.5 sm:flex">
                <PinIcon className="h-4 w-4 text-blue-600" />
                <select
                  value={selected ?? ''}
                  onChange={(e) =>
                    router.push(e.target.value ? `${pathname}?city=${e.target.value}` : pathname)
                  }
                  className="cursor-pointer bg-transparent text-sm font-semibold outline-none"
                >
                  <option value="">All cities</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </select>
              </label>
            )}

            {user ? (
              <>
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setOpen(!open)}
                    className="flex items-center gap-2 rounded-full bg-blue-600 py-1.5 pl-1.5 pr-4 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-600 uppercase">
                      {name.charAt(0)}
                    </span>
                    <span className="hidden max-w-[8rem] truncate sm:block">{name}</span>
                  </button>
                  {open && (
                    <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border bg-white py-1 shadow-lg">
                      <p className="border-b px-4 py-2 text-sm font-semibold">{name}</p>
                      <a href="/my-bookings" className={item}>My bookings</a>
                      {role === 'vendor' && <a href="/dashboard" className={item}>Dashboard</a>}
                      {role === 'admin' && <a href="/admin" className={item}>Admin panel</a>}
                      <a href="/register-business" className={item}>List your business</a>
                    </div>
                  )}
                </div>
                <button
                  onClick={logout}
                  aria-label="Logout"
                  title="Logout"
                  className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
                >
                  <LogoutIcon />
                </button>
              </>
            ) : (
              <>
                <a href="/register-business" className="hidden text-sm font-semibold text-gray-700 hover:text-blue-600 sm:block">
                  For Business
                </a>
                <a href="/login" className="rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                  Sign In
                </a>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t bg-white py-2 text-center text-[11px] md:hidden">
        {[
          { href: '/', icon: '🏠', label: 'Home' },
          { href: '/categories', icon: '🗂️', label: 'Categories' },
          { href: '/cities', icon: '📍', label: 'Explore' },
          { href: '/register-business', icon: '🏪', label: 'Business' },
          { href: user ? '/my-bookings' : '/login', icon: '👤', label: 'Account' },
        ].map((n) => (
          <a key={n.label} href={n.href} className="flex flex-col items-center gap-0.5 text-gray-600">
            <span className="text-lg">{n.icon}</span>
            {n.label}
          </a>
        ))}
      </nav>
    </>
  )
}