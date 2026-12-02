'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

type Profile = {
  id: string
  full_name: string | null
  mobile: string | null
  role: string
  created_at: string
}

const roleBadge: Record<string, string> = {
  customer: 'bg-blue-100 text-blue-700',
  vendor: 'bg-purple-100 text-purple-700',
  admin: 'bg-amber-100 text-amber-700',
}

export default function AdminCustomersPage() {
  const [users, setUsers] = useState<Profile[]>([])
  const [loaded, setLoaded] = useState(false)
  const [role, setRole] = useState('all')
  const [q, setQ] = useState('')

  useEffect(() => {
    supabase
      .from('profiles')
      .select('id, full_name, mobile, role, created_at')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setUsers((data ?? []) as Profile[])
        setLoaded(true)
      })
  }, [])

  const count = (r: string) => (r === 'all' ? users.length : users.filter((u) => u.role === r).length)
  const text = q.trim().toLowerCase()
  const shown = users.filter(
    (u) =>
      (role === 'all' || u.role === role) &&
      (!text || `${u.full_name ?? ''} ${u.mobile ?? ''}`.toLowerCase().includes(text))
  )

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy">Customers</h1>
          <p className="text-sm text-gray-500">Everyone who has signed up on the platform</p>
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name or mobile"
          className="w-full rounded-full border bg-white px-5 py-2.5 text-sm outline-none focus:border-blue-600 md:w-80"
        />
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {['all', 'customer', 'vendor', 'admin'].map((r) => (
          <button
            key={r}
            onClick={() => setRole(r)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold capitalize ${
              role === r ? 'border-blue-600 bg-blue-600 text-white' : 'bg-white hover:border-blue-600'
            }`}
          >
            {r === 'all' ? 'Everyone' : `${r}s`} ({count(r)})
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {shown.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50 font-bold uppercase text-blue-600">
                {(u.full_name ?? '?').charAt(0)}
              </span>
              <div>
                <p className="font-bold text-navy">{u.full_name ?? 'No name'}</p>
                {u.mobile ? (
                  <a href={`tel:${u.mobile}`} className="text-sm text-blue-600">📞 {u.mobile}</a>
                ) : (
                  <p className="text-sm text-gray-400">No mobile</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span>
                Joined{' '}
                {new Date(u.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${roleBadge[u.role] ?? ''}`}>
                {u.role}
              </span>
            </div>
          </div>
        ))}
        {loaded && shown.length === 0 && (
          <p className="rounded-2xl bg-white p-6 text-gray-500 shadow-sm">No users found.</p>
        )}
      </div>
    </div>
  )
}