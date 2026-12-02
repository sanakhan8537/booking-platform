'use client'
import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAdmin } from '@/lib/useAdmin'
import {
  GridIcon,
  BuildingIcon,
  CalendarIcon,
  UsersIcon,
  PinIcon,
  TagIcon,
  BellIcon,
  ExternalIcon,
  MenuIcon,
  LogoutIcon,
  SearchIcon,
} from '@/components/Icons'

type Item = { href: string; label: string; icon: ComponentType<{ className?: string }> }

const groups: { title: string; items: Item[] }[] = [
  { title: 'Overview', items: [{ href: '/admin', label: 'Dashboard', icon: GridIcon }] },
  { title: 'Businesses', items: [{ href: '/admin/businesses', label: 'Businesses', icon: BuildingIcon }] },
  {
    title: 'Bookings',
    items: [
      { href: '/admin/bookings', label: 'Bookings', icon: CalendarIcon },
      { href: '/admin/customers', label: 'Customers', icon: UsersIcon },
    ],
  },
  {
    title: 'Content',
    items: [
      { href: '/admin/categories', label: 'Categories', icon: TagIcon },
      { href: '/admin/cities', label: 'Cities', icon: PinIcon },
    ],
  },
]

const titles: Record<string, string> = {
  '/admin': 'Admin panel',
  '/admin/businesses': 'Businesses',
  '/admin/bookings': 'Bookings',
  '/admin/customers': 'Customers',
  '/admin/categories': 'Categories',
  '/admin/cities': 'Cities',
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { loading, isAdmin } = useAdmin()
  const [name, setName] = useState('Admin')
  const [pending, setPending] = useState(0)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!isAdmin) return
    supabase.auth.getUser().then(({ data }) => {
      setName(
        (data.user?.user_metadata?.full_name as string | undefined) ?? data.user?.email ?? 'Admin'
      )
    })
    supabase
      .from('vendors')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending')
      .then(({ count }) => setPending(count ?? 0))
  }, [isAdmin, pathname])

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  async function logout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const isActive = (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname.startsWith(href)

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f7f9fc]">Loading...</div>
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-6">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-black/5">
          <p className="text-4xl">🔒</p>
          <h1 className="mt-3 text-xl font-bold text-navy">Admin access only</h1>
          <p className="mt-2 text-gray-600">
            Access denied. Please log in with an admin account.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <a href="/login" className="rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              Sign in
            </a>
            <a href="/" className="rounded-full border px-6 py-2.5 text-sm font-semibold hover:bg-gray-50">
              Home
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f7f9fc]">
      {open && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-white transition-transform lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <a href="/admin" className="flex items-center gap-3 px-5 py-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-500 text-lg font-extrabold text-white">
            B
          </span>
          <span className="leading-tight">
            <span className="block text-lg font-extrabold text-navy">
              Book<span className="text-blue-600">Karo</span>
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
              Admin panel
            </span>
          </span>
        </a>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="mb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                {g.title}
              </p>
              {g.items.map((it) => (
                <a
                  key={it.href}
                  href={it.href}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${
                    isActive(it.href)
                      ? 'bg-blue-50 text-blue-600 shadow-[inset_3px_0_0_0_#0a5cff]'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <it.icon className="h-5 w-5" />
                  {it.label}
                  {it.href === '/admin/businesses' && pending > 0 && (
                    <span className="ml-auto rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-600">
                      {pending}
                    </span>
                  )}
                </a>
              ))}
            </div>
          ))}
        </nav>

        <div className="flex items-center gap-3 border-t px-4 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 font-bold uppercase text-white">
            {name.charAt(0)}
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold text-navy">{name}</span>
            <span className="text-xs text-gray-500">Platform administrator</span>
          </span>
        </div>
      </aside>

      {/* Main area */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-4 border-b bg-white px-4 py-3 md:px-6">
          <button onClick={() => setOpen(true)} className="lg:hidden" aria-label="Open menu">
            <MenuIcon />
          </button>
          <h2 className="text-lg font-bold text-navy">{titles[pathname] ?? 'Admin panel'}</h2>

          <form action="/admin/businesses" className="mx-auto hidden max-w-md flex-1 md:block">
            <div className="relative">
              <SearchIcon className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                name="q"
                placeholder="Search businesses..."
                className="w-full rounded-full bg-gray-100 py-2.5 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </form>

          <div className="ml-auto flex items-center gap-2">
            <a href="/" target="_blank" rel="noopener noreferrer" title="Open site" className="rounded-full p-2 text-gray-500 hover:bg-gray-100">
              <ExternalIcon />
            </a>
            <a href="/admin/businesses?status=pending" title="Pending approvals" className="relative rounded-full p-2 text-gray-500 hover:bg-gray-100">
              <BellIcon />
              {pending > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">
                  {pending}
                </span>
              )}
            </a>
            <button onClick={logout} title="Logout" className="rounded-full p-2 text-gray-500 hover:bg-gray-100">
              <LogoutIcon />
            </button>
            <div className="ml-2 hidden items-center gap-2 sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-bold uppercase text-white">
                {name.charAt(0)}
              </span>
              <span className="leading-tight">
                <span className="block max-w-[10rem] truncate text-sm font-semibold text-navy">{name}</span>
                <span className="text-xs text-gray-500">Administrator</span>
              </span>
            </div>
          </div>
        </header>

        <main className="p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}