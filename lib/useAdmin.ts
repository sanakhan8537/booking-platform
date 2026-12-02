'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

// logged-in user admin hai ya nahi
export function useAdmin() {
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    async function check() {
      const { data: u } = await supabase.auth.getUser()
      if (u.user) {
        const { data } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', u.user.id)
          .single()
        setIsAdmin(data?.role === 'admin')
      }
      setLoading(false)
    }
    check()
  }, [])

  return { loading, isAdmin }
}