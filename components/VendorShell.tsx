'use client'
import { useCallback, useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { VendorContext, type Vendor, type Cat } from '@/lib/vendorContext'
import {
  GridIcon,
  BuildingIcon,
  UserIcon,
  CalendarIcon,
  UsersIcon,
  ExternalIcon,
  MenuIcon,
  LogoutIcon,
} from '@/components/Icons'

type Item = { href: string; label: string; icon: ComponentType<{ className?: string }> }

const groups: { title: string; items: Item[] }[] = [
  {
    title: 'Dashboard',
    items: [
      { href: '/dashboard', label: 'Overview', icon: GridIcon },
      { href: '/dashboard/profile', label: 'Business profile', icon: UserIcon },
    ],
  },
  {
    title: 'Bookings',
    items: [
      { href: '/dashboard/bookings', label: 'Bookings', icon: CalendarIcon },
      { href: '/dashboard/customers', label: 'Customers', icon: UsersIcon },
    ],
  },
]

const titles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/profile': 'Business profile',
  '/dashboard/bookings': 'Bookings',
  '/dashboard/customers': 'Customers',
  '/dashboard/services': 'Services',
}

const statusPill: Record<string, string> = {
  approved: 'bg-green-100 text-green-700',
  pending: 'bg-amber-100 text-amber-700',
  rejected: 'bg-red-100 text-red-700',
}
const statusText: Record<string, string> = {
  approved: 'Live',
  pending: 'Pending approval',
  rejected: 'Not approved',
}

export default function VendorShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [userName, setUserName] = useState('')
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [cats, setCats] = useState<Cat[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [open, setOpen] = useState(false)

  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser()
    if (!u.user) {
      setUserId(null)
      setLoading(false)
      return
    }
    setUserId(u.user.id)
    setUserName((u.user.user_metadata?.full_name as string | undefined) ?? u.user.email ?? 'Owner')

    const { data: c } = await supabase.from('categories').select('id, slug, parent_id')
    setCats((c ?? []) as Cat[])

    const { data } = await supabase
      .from('vendors')
      .select('*, categories(name, slug, booking_type), cities(name)')
      .eq('owner_id', u.user.id)
      .order('id')
    const list = (data ?? []) as unknown as Vendor[]
    setVendors(list)

    setSelectedId((cur) => {
      if (cur && list.some((v) => v.id === cur)) return cur
      let saved = 0
      try {
        saved = Number(localStorage.getItem('bk_vendor'))
      } catch {
        saved = 0
      }
      return list.find((v) => v.id === saved)?.id ?? list[0]?.id ?? null
    })
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  function pick(id: number) {
    setSelectedId(id)
    try {
      localStorage.setItem('bk_vendor', String(id))
    } catch {
      /* ignore */
    }
  }

  async function logout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const vendor = vendors.find((v) => v.id === selectedId) ?? null

  const rootSlug = (() => {
    if (!vendor) return ''
    const c = cats.find((x) => x.id === vendor.category_id)
    const root = cats.find((x) => x.id === (c?.parent_id ?? c?.id))
    return root?.slug ?? ''
  })()

  const isActive = (href: string) =>
    href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(href)
    const bt = vendor?.categories?.booking_type
  const serviceLabel = rootSlug === 'cinema-hall' ? 'Shows' : bt === 'SEAT' ? 'Buses' : 'Rooms'
  const navGroups =
    bt === 'SEAT' || bt === 'ROOM'
      ? [
          groups[0],
          {
            title: 'Services',
            items: [{ href: '/dashboard/services', label: serviceLabel, icon: BuildingIcon }],
          },
          groups[1],
        ]
      : groups

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center bg-[#f7f9fc]">Loading...</div>
  }

  const message = (icon: string, title: string, text: string, href: string, cta: string) => (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f9fc] px-6">
      <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-black/5">
        <p className="text-4xl">{icon}</p>
        <h1 className="mt-3 text-xl font-bold text-navy">{title}</h1>
        <p className="mt-2 text-gray-600">{text}</p>
        <div className="mt-5 flex justify-center gap-3">
          <a href={href} className="rounded-full bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            {cta}
          </a>
          <a href="/" className="rounded-full border px-6 py-2.5 text-sm font-semibold hover:bg-gray-50">
            Home
          </a>
        </div>
      </div>
    </div>
  )

  if (!userId) {
    return message('🔐', 'Business dashboard', 'Please log in to open your dashboard.', '/login', 'Sign in')
  }
  if (!vendor) {
    return message(
      '🏪',
      'No business yet',
      'You have not listed a business yet. List it to start getting bookings.',
      '/register-business',
      'List your business'
    )
  }

  return (
    <VendorContext.Provider value={{ userId, userName, vendor, vendors, rootSlug, reload: load }}>
      <div className="min-h-screen bg-[#f7f9fc]">
        {open && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r bg-white transition-transform lg:translate-x-0 ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <a href="/dashboard" className="flex items-center gap-3 px-5 py-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-500 text-lg font-extrabold text-white">
              B
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-extrabold text-navy">
                Book<span className="text-blue-600">Karo</span>
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                Business panel
              </span>
            </span>
          </a>

          <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
            {navGroups.map((g) => (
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
                  </a>
                ))}
              </div>
            ))}
          </nav>

          <div className="flex items-center gap-3 border-t px-4 py-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 font-bold uppercase text-white">
              {vendor.name.charAt(0)}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold text-navy">{vendor.name}</span>
              {vendor.status === 'approved' ? (
                <a href={`/vendor/${vendor.slug}`} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600">
                  View public profile
                </a>
              ) : (
                <span className="text-xs text-gray-500">Not live yet</span>
              )}
            </span>
            {vendor.status === 'approved' && <ExternalIcon className="h-4 w-4 text-gray-400" />}
          </div>
        </aside>

        {/* Main */}
        <div className="lg:pl-64">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-white px-4 py-3 md:px-6">
            <button onClick={() => setOpen(true)} className="lg:hidden" aria-label="Open menu">
              <MenuIcon />
            </button>
            <h2 className="text-lg font-bold text-navy">{titles[pathname] ?? 'Dashboard'}</h2>

            <div className="ml-auto flex items-center gap-3">
              <span className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold sm:inline-flex ${statusPill[vendor.status] ?? ''}`}>
                <span className="h-2 w-2 rounded-full bg-current" />
                {statusText[vendor.status] ?? vendor.status}
              </span>

              {vendors.length > 1 && (
                <select
                  value={vendor.id}
                  onChange={(e) => pick(Number(e.target.value))}
                  className="max-w-[10rem] rounded-full border bg-white px-3 py-2 text-sm font-semibold"
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              )}

              <a href="/" title="Back to site" className="rounded-full p-2 text-gray-500 hover:bg-gray-100">
                <ExternalIcon />
              </a>
              <button onClick={logout} title="Logout" className="rounded-full p-2 text-gray-500 hover:bg-gray-100">
                <LogoutIcon />
              </button>

              <div className="hidden items-center gap-2 border-l pl-3 sm:flex">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-bold uppercase text-white">
                  {userName.charAt(0)}
                </span>
                <span className="leading-tight">
                  <span className="block max-w-[9rem] truncate text-sm font-semibold text-navy">{userName}</span>
                  <span className="text-xs text-gray-500">Business owner</span>
                </span>
              </div>
            </div>
          </header>

          <main className="p-4 md:p-6">{children}</main>
        </div>
      </div>
    </VendorContext.Provider>
  )
}