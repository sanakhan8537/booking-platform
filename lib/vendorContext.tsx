'use client'
import { createContext, useContext } from 'react'

export type Cat = { id: number; slug: string; parent_id: number | null }

export type Vendor = {
  id: number
  name: string
  slug: string
  status: string
  category_id: number
  mobile: string | null
  fees: number | null
  description: string | null
  tagline: string | null
  address: string | null
  highlights: string[] | null
  qualification: string | null
  experience_years: number | null
  languages: string | null
  banner_url: string | null
  open_time: string | null
  close_time: string | null
  slot_minutes: number | null
  categories: { name: string; slug: string; booking_type: string } | null
  cities: { name: string } | null
}

export type VendorCtx = {
  userId: string
  userName: string
  vendor: Vendor
  vendors: Vendor[]
  rootSlug: string
  reload: () => Promise<void>
}

export const VendorContext = createContext<VendorCtx | null>(null)

export function useVendor() {
  const c = useContext(VendorContext)
  if (!c) throw new Error('useVendor must be used inside the dashboard layout')
  return c
}