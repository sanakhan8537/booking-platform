'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [fullName, setFullName] = useState('')
  const [mobile, setMobile] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit() {
    setError('')
    if (mode === 'signup' && (!fullName.trim() || !/^\d{10}$/.test(mobile))) {
      setError('Please enter your name and a 10-digit mobile number.')
      return
    }
    if (!email.trim() || password.length < 6) {
      setError('Please enter your email and a password of at least 6 characters.')
      return
    }
    setLoading(true)

    const { data, error } =
      mode === 'signup'
        ? await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName.trim(), mobile } },
          })
        : await supabase.auth.signInWithPassword({ email, password })

    setLoading(false)
    if (error) {
      setError(error.message)
      return
    }
    if (mode === 'signup' && !data.session) {
      setError('Account created. Please confirm your email, then log in.')
      return
    }
    router.push('/')
    router.refresh()
  }

  function switchMode(m: 'login' | 'signup') {
    setMode(m)
    setError('')
  }

  const input =
    'w-full rounded-xl border bg-white px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100'
  const label = 'mb-1 block text-sm font-bold text-navy'

  return (
    <div className="min-h-screen bg-[#f7f9fc]">
      <Header cities={[]} />

      <main className="mx-auto max-w-md px-4 py-10">
        <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-black/5">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl">
            🔐
          </span>
          <h1 className="mt-5 text-3xl font-extrabold text-navy">
            {mode === 'login' ? 'Sign in to continue' : 'Create your account'}
          </h1>
          <p className="mt-2 text-gray-600">
            {mode === 'login'
              ? 'Log in to book appointments, seats and rooms, and to track your bookings.'
              : 'It takes a minute. You will be able to book right after signing up.'}
          </p>

          <form
            onSubmit={(e) => { e.preventDefault(); submit() }}
            className="mt-6 space-y-4"
          >
            {mode === 'signup' && (
              <>
                <div>
                  <label className={label}>Full name</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className={input}
                  />
                </div>
                <div>
                  <label className={label}>Mobile number</label>
                  <input
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10 digit number"
                    inputMode="numeric"
                    className={input}
                  />
                </div>
              </>
            )}

            <div>
              <label className={label}>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={input}
              />
            </div>

            <div>
              <label className={label}>Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className={input}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-blue-600"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 py-3.5 font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        </div>

        {/* Second card */}
        <div className="mt-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5">
          {mode === 'login' ? (
            <>
              <p className="font-bold text-navy">First time here?</p>
              <p className="mt-1 text-gray-600">
                Creating an account is quick. Add your name, mobile number and email, and you are ready to book.
              </p>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="mt-4 rounded-full border border-blue-600 px-6 py-2.5 text-sm font-bold text-blue-600 hover:bg-blue-50"
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              <p className="font-bold text-navy">Already have an account?</p>
              <p className="mt-1 text-gray-600">Sign in to see your bookings and book again.</p>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="mt-4 rounded-full border border-blue-600 px-6 py-2.5 text-sm font-bold text-blue-600 hover:bg-blue-50"
              >
                Sign in instead
              </button>
            </>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-gray-500">
          Own a business?{' '}
          <a href="/register-business" className="font-bold text-blue-600">
            List it on BookKaro
          </a>
        </p>
      </main>

      <Footer />
    </div>
  )
}