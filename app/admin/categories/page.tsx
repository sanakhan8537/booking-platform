'use client'
import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { slugify } from '@/lib/slug'

type Category = {
  id: number
  name: string
  slug: string
  icon: string | null
  booking_type: string
  parent_id: number | null
}

const TYPES = [
  { v: 'SLOT', l: 'Time slots (doctor, salon)' },
  { v: 'SEAT', l: 'Seat map (bus, cinema)' },
  { v: 'ROOM', l: 'Date range (hotel)' },
  { v: 'NONE', l: 'Listing only (no booking)' },
]

const input = 'rounded-xl border bg-white px-4 py-2.5 outline-none focus:border-blue-600'

export default function AdminCategoriesPage() {
  const [cats, setCats] = useState<Category[]>([])
  const [counts, setCounts] = useState<Record<number, number>>({})

  const [name, setName] = useState('')
  const [icon, setIcon] = useState('')
  const [type, setType] = useState('SLOT')
  const [parent, setParent] = useState('')

  const [editId, setEditId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editIcon, setEditIcon] = useState('')
  const [editType, setEditType] = useState('SLOT')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase.from('categories').select('*').order('id')
    setCats((data ?? []) as Category[])
    const { data: v } = await supabase.from('vendors').select('category_id')
    const c: Record<number, number> = {}
    for (const r of (v ?? []) as { category_id: number }[]) {
      c[r.category_id] = (c[r.category_id] ?? 0) + 1
    }
    setCounts(c)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const mains = cats.filter((c) => c.parent_id === null)
  const childrenOf = (id: number) => cats.filter((c) => c.parent_id === id)

  function onParentChange(value: string) {
    setParent(value)
    const p = cats.find((c) => c.id === Number(value))
    if (p) setType(p.booking_type)
  }

  async function add() {
    setMsg('')
    const n = name.trim()
    if (!n) return setMsg('Please enter a category name.')
    const { error } = await supabase.from('categories').insert({
      name: n,
      slug: slugify(n),
      icon: icon.trim() || null,
      booking_type: type,
      parent_id: parent ? Number(parent) : null,
    })
    if (error) {
      return setMsg(
        error.code === '23505'
          ? 'A category with this name already exists.'
          : 'Could not add the category.'
      )
    }
    setName('')
    setIcon('')
    setParent('')
    setMsg(`${n} added.`)
    await load()
  }

  async function saveEdit(c: Category) {
    setMsg('')
    if (!editName.trim()) return setMsg('Name cannot be empty.')
    const update: Record<string, unknown> = {
      name: editName.trim(),
      icon: editIcon.trim() || null,
    }
    if ((counts[c.id] ?? 0) === 0) update.booking_type = editType
    const { error } = await supabase.from('categories').update(update).eq('id', c.id)
    if (error) return setMsg('Could not save changes.')
    setEditId(null)
    setMsg('Category updated.')
    await load()
  }

  async function remove(c: Category) {
    if (!window.confirm(`Delete ${c.name}?`)) return
    setMsg('')
    const { error } = await supabase.from('categories').delete().eq('id', c.id)
    if (error) return setMsg('Could not delete. This category is in use.')
    setMsg(`${c.name} deleted.`)
    await load()
  }

  function renderRow(c: Category, isSub: boolean) {
    const used = counts[c.id] ?? 0
    const hasChildren = childrenOf(c.id).length > 0
const total = used + childrenOf(c.id).reduce((sum, x) => sum + (counts[x.id] ?? 0), 0)
    const typeLabel = TYPES.find((t) => t.v === c.booking_type)?.l ?? c.booking_type

    return (
      <div
        key={c.id}
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 ${
          isSub ? 'ml-8' : ''
        }`}
      >
        {editId === c.id ? (
          <div className="flex flex-1 flex-wrap gap-2">
            <input value={editIcon} onChange={(e) => setEditIcon(e.target.value)} placeholder="Icon" className={`${input} w-20`} />
            <input value={editName} onChange={(e) => setEditName(e.target.value)} className={`${input} flex-1`} />
            <select
              value={editType}
              onChange={(e) => setEditType(e.target.value)}
              disabled={used > 0}
              title={used > 0 ? 'Booking type is locked because businesses use this category' : ''}
              className={`${input} disabled:bg-gray-100`}
            >
              {TYPES.map((t) => (
                <option key={t.v} value={t.v}>{t.l}</option>
              ))}
            </select>
            <button onClick={() => saveEdit(c)} className="rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white">Save</button>
            <button onClick={() => setEditId(null)} className="rounded-xl border px-4 py-2 font-semibold">Cancel</button>
          </div>
        ) : (
          <>
            <div>
              <p className="font-bold text-navy">
                {c.icon ?? '📌'} {c.name}
              </p>
              <p className="text-sm text-gray-500">
                {typeLabel} · /{c.slug} · {total} business{total === 1 ? '' : 'es'}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setEditId(c.id)
                  setEditName(c.name)
                  setEditIcon(c.icon ?? '')
                  setEditType(c.booking_type)
                }}
                className="rounded-full border px-4 py-2 text-sm font-semibold hover:bg-gray-50"
              >
                Edit
              </button>
              <button
                onClick={() => remove(c)}
                disabled={used > 0 || hasChildren}
                title={used > 0 ? 'Businesses use this category' : hasChildren ? 'Has subcategories' : ''}
                className="rounded-full border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Delete
              </button>
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold text-navy">Categories</h1>
        <p className="text-sm text-gray-500">Categories and subcategories shown across the site</p>
      </div>

      <section className="mb-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5">
        <h2 className="mb-3 font-bold text-navy">Add a category or subcategory</h2>
        <div className="flex flex-wrap gap-3">
          <input placeholder="Icon (emoji)" value={icon} onChange={(e) => setIcon(e.target.value)} className={`${input} w-28`} />
          <input placeholder="Name (e.g. Gym)" value={name} onChange={(e) => setName(e.target.value)} className={`${input} flex-1`} />
          <select value={parent} onChange={(e) => onParentChange(e.target.value)} className={input}>
            <option value="">Main category</option>
            {mains.map((m) => (
              <option key={m.id} value={m.id}>Subcategory of {m.name}</option>
            ))}
          </select>
          <select value={type} onChange={(e) => setType(e.target.value)} className={input}>
            {TYPES.map((t) => (
              <option key={t.v} value={t.v}>{t.l}</option>
            ))}
          </select>
          <button onClick={add} className="rounded-xl bg-blue-600 px-6 py-2.5 font-semibold text-white hover:bg-blue-700">
            Add
          </button>
        </div>
        <p className="mt-3 text-xs text-gray-500">
          Booking type decides what customers see: time slots, a seat map, a date range, or just a listing.
        </p>
      </section>

      {msg && <p className="mb-3 text-sm font-semibold text-blue-700">{msg}</p>}

      <div className="space-y-3">
        {mains.map((m) => (
          <div key={m.id} className="space-y-2">
            {renderRow(m, false)}
            {childrenOf(m.id).map((s) => renderRow(s, true))}
          </div>
        ))}
        {mains.length === 0 && <p className="text-gray-500">No categories yet.</p>}
      </div>
    </div>
  )
}