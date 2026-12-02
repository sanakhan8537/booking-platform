'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { slugify } from '@/lib/slug'

type City = { id: number; name: string; slug: string; state: string | null }

const input = 'rounded-xl border bg-white px-4 py-2.5 outline-none focus:border-blue-600'

export default function AdminCitiesPage() {
  const [cities, setCities] = useState<City[]>([])
  const [counts, setCounts] = useState<Record<number, number>>({})
  const [name, setName] = useState('')
  const [state, setState] = useState('')
  const [editId, setEditId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editState, setEditState] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase.from('cities').select('*').order('name')
    setCities((data ?? []) as City[])
    const { data: v } = await supabase.from('vendors').select('city_id')
    const c: Record<number, number> = {}
    for (const r of (v ?? []) as { city_id: number }[]) {
      c[r.city_id] = (c[r.city_id] ?? 0) + 1
    }
    setCounts(c)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function add() {
    setMsg('')
    const n = name.trim()
    if (!n) return setMsg('Please enter a city name.')
    const { error } = await supabase
      .from('cities')
      .insert({ name: n, slug: slugify(n), state: state.trim() || null })
    if (error) {
      return setMsg(error.code === '23505' ? 'This city already exists.' : 'Could not add the city.')
    }
    setName('')
    setState('')
    setMsg(`${n} added.`)
    await load()
  }

  async function saveEdit(id: number) {
    setMsg('')
    if (!editName.trim()) return setMsg('City name cannot be empty.')
    const { error } = await supabase
      .from('cities')
      .update({ name: editName.trim(), state: editState.trim() || null })
      .eq('id', id)
    if (error) return setMsg('Could not save changes.')
    setEditId(null)
    setMsg('City updated.')
    await load()
  }

  async function remove(c: City) {
    if (!window.confirm(`Delete ${c.name}?`)) return
    setMsg('')
    const { error } = await supabase.from('cities').delete().eq('id', c.id)
    if (error) return setMsg('Could not delete. This city is in use.')
    setMsg(`${c.name} deleted.`)
    await load()
  }

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold text-navy">Cities</h1>
        <p className="text-sm text-gray-500">The cities your platform serves</p>
      </div>

      <section className="mb-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <h2 className="mb-3 font-bold text-navy">Add a city</h2>
        <div className="flex flex-wrap gap-3">
          <input
            placeholder="City name (e.g. Agra)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`${input} flex-1`}
          />
          <input
            placeholder="State (optional)"
            value={state}
            onChange={(e) => setState(e.target.value)}
            className={`${input} flex-1`}
          />
          <button onClick={add} className="rounded-xl bg-blue-600 px-6 py-2.5 font-semibold text-white hover:bg-blue-700">
            Add city
          </button>
        </div>
      </section>

      {msg && <p className="mb-3 text-sm font-semibold text-blue-700">{msg}</p>}

      <div className="space-y-3">
        {cities.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            {editId === c.id ? (
              <div className="flex flex-1 flex-wrap gap-2">
                <input value={editName} onChange={(e) => setEditName(e.target.value)} className={`${input} flex-1`} />
                <input value={editState} onChange={(e) => setEditState(e.target.value)} className={`${input} flex-1`} />
                <button onClick={() => saveEdit(c.id)} className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white">Save</button>
                <button onClick={() => setEditId(null)} className="rounded-xl border px-4 py-2 font-semibold">Cancel</button>
              </div>
            ) : (
              <>
                <div>
                  <p className="font-bold text-navy">{c.name}</p>
                  <p className="text-sm text-gray-500">
                    {c.state ?? 'No state'} · /{c.slug} · {counts[c.id] ?? 0} business
                    {(counts[c.id] ?? 0) === 1 ? '' : 'es'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => { setEditId(c.id); setEditName(c.name); setEditState(c.state ?? '') }}
                    className="rounded-full border px-4 py-2 text-sm font-semibold hover:bg-gray-50"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => remove(c)}
                    disabled={(counts[c.id] ?? 0) > 0}
                    title={(counts[c.id] ?? 0) > 0 ? 'City has businesses' : ''}
                    className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
        {cities.length === 0 && <p className="text-gray-500">No cities yet.</p>}
      </div>
    </div>
  )
}