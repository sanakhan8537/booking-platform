'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export type Profile = { full_name: string | null; mobile: string | null }

// logged-in user ka naam aur mobile laata hai
export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser()
      if (!u.user) {
        setLoading(false)
        return
      }
      const { data } = await supabase
        .from('profiles')
        .select('full_name, mobile')
        .eq('id', u.user.id)
        .single()
      setProfile(data)
      setLoading(false)
    }
    load()
  }, [])

  return { profile, loading }
}