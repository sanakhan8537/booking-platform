'use client'
import { useEffect, useState } from 'react'

type Result = { ok: boolean; message?: string }

type Props = {
  title: string
  subtitle?: string
  amount: number
  seconds: number
  onPay: (method: string) => Promise<Result>
  onFinished: () => void
  onClose: () => void
}

type Tab = 'upi' | 'card' | 'netbanking'

const banks = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Punjab National Bank']

const field =
  'w-full rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100'

export default function PaymentModal({ title, subtitle, amount, seconds, onPay, onFinished, onClose }: Props) {
  const [end] = useState(() => Date.now() + seconds * 1000)
  const [left, setLeft] = useState(seconds)
  const [tab, setTab] = useState<Tab>('upi')
  const [upi, setUpi] = useState('')
  const [card, setCard] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvv, setCvv] = useState('')
  const [holder, setHolder] = useState('')
  const [bank, setBank] = useState('')
  const [outcome, setOutcome] = useState<'success' | 'failure'>('success')
  const [processing, setProcessing] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const t = setInterval(() => {
      setLeft(Math.max(0, Math.round((end - Date.now()) / 1000)))
    }, 1000)
    return () => clearInterval(t)
  }, [end])

  const expired = left <= 0 && !done
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')

  function validate(): string {
    if (tab === 'upi' && !/^[\w.\-]{2,}@[\w]{2,}$/.test(upi.trim())) {
      return 'Enter a valid UPI ID, like name@upi.'
    }
    if (tab === 'card') {
      if (!/^\d{16}$/.test(card.replace(/\s/g, ''))) return 'Enter a 16-digit card number.'
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return 'Enter the expiry as MM/YY.'
      if (!/^\d{3}$/.test(cvv)) return 'Enter the 3-digit CVV.'
      if (!holder.trim()) return 'Enter the name on the card.'
    }
    if (tab === 'netbanking' && !bank) return 'Please select your bank.'
    return ''
  }

  async function pay() {
    setError('')
    const problem = validate()
    if (problem) return setError(problem)

    setProcessing(true)
    await new Promise((r) => setTimeout(r, 1400))

    if (outcome === 'failure') {
      setProcessing(false)
      setError('Payment failed. The bank declined the transaction. Please try again or use another method.')
      return
    }

    const res = await onPay(tab === 'upi' ? 'UPI' : tab === 'card' ? 'Card' : 'Net banking')
    setProcessing(false)
    if (!res.ok) {
      setError(res.message ?? 'Payment could not be completed.')
      return
    }
    setDone(true)
    setTimeout(onFinished, 1500)
  }

  const tabBtn = (t: Tab, label: string) => (
    <button
      type="button"
      onClick={() => { setTab(t); setError('') }}
      className={`flex-1 rounded-lg py-2 text-sm font-semibold ${
        tab === t ? 'bg-white text-blue-600 shadow' : 'text-gray-600'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="rounded-t-2xl bg-gradient-to-br from-blue-700 to-indigo-600 p-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-200">BookKaro Payments</p>
              <p className="mt-1 font-semibold">{title}</p>
              {subtitle && <p className="text-sm text-blue-100">{subtitle}</p>}
            </div>
            <span className="rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-gray-900">
              TEST MODE
            </span>
          </div>
          <p className="mt-4 text-3xl font-extrabold">₹{amount}</p>
          {!done && (
            <p className="mt-1 text-sm text-blue-100">
              {expired ? 'Your hold has expired.' : `Complete payment in ${mm}:${ss}`}
            </p>
          )}
        </div>

        {/* Body */}
        {done ? (
          <div className="p-10 text-center">
            <p className="text-6xl">✅</p>
            <p className="mt-3 text-xl font-bold text-navy">Payment successful</p>
            <p className="mt-1 text-gray-500">Confirming your booking...</p>
          </div>
        ) : expired ? (
          <div className="p-10 text-center">
            <p className="text-5xl">⌛</p>
            <p className="mt-3 text-lg font-bold text-navy">Time is up</p>
            <p className="mt-1 text-gray-500">Your hold was released. Please select again.</p>
            <button onClick={onClose} className="mt-5 rounded-full bg-blue-600 px-8 py-3 font-semibold text-white hover:bg-blue-700">
              Close
            </button>
          </div>
        ) : (
          <div className="p-5">
            <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
              {tabBtn('upi', 'UPI')}
              {tabBtn('card', 'Card')}
              {tabBtn('netbanking', 'Net banking')}
            </div>

            <div className="mt-4 space-y-3">
              {tab === 'upi' && (
                <div>
                  <label className="mb-1 block text-sm font-semibold">UPI ID</label>
                  <input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="name@upi" className={field} />
                </div>
              )}

              {tab === 'card' && (
                <>
                  <div>
                    <label className="mb-1 block text-sm font-semibold">Card number</label>
                    <input
                      value={card}
                      inputMode="numeric"
                      onChange={(e) =>
                        setCard(e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim())
                      }
                      placeholder="4111 1111 1111 1111"
                      className={field}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-sm font-semibold">Expiry</label>
                      <input
                        value={expiry}
                        inputMode="numeric"
                        onChange={(e) => {
                          const d = e.target.value.replace(/\D/g, '').slice(0, 4)
                          setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d)
                        }}
                        placeholder="MM/YY"
                        className={field}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-semibold">CVV</label>
                      <input
                        type="password"
                        value={cvv}
                        inputMode="numeric"
                        onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))}
                        placeholder="•••"
                        className={field}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-semibold">Name on card</label>
                    <input value={holder} onChange={(e) => setHolder(e.target.value)} placeholder="Full name" className={field} />
                  </div>
                </>
              )}

              {tab === 'netbanking' && (
                <div>
                  <label className="mb-1 block text-sm font-semibold">Choose your bank</label>
                  <select value={bank} onChange={(e) => setBank(e.target.value)} className={field}>
                    <option value="">Select bank</option>
                    {banks.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Demo controls */}
            <div className="mt-4 rounded-xl border border-dashed border-amber-300 bg-amber-50 p-3 text-sm">
              <p className="font-semibold text-amber-800">Demo controls</p>
              <div className="mt-1 flex gap-4">
                <label className="flex items-center gap-1.5">
                  <input type="radio" checked={outcome === 'success'} onChange={() => setOutcome('success')} />
                  Payment succeeds
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="radio" checked={outcome === 'failure'} onChange={() => setOutcome('failure')} />
                  Payment fails
                </label>
              </div>
            </div>

            {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

            <button
              onClick={pay}
              disabled={processing}
              className="mt-4 w-full rounded-xl bg-blue-600 py-3.5 font-bold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {processing ? 'Processing...' : `Pay ₹${amount}`}
            </button>
            <button
              onClick={onClose}
              disabled={processing}
              className="mt-2 w-full rounded-xl border py-3 text-sm font-semibold hover:bg-gray-50 disabled:opacity-60"
            >
              Cancel
            </button>

            <p className="mt-4 text-center text-xs text-gray-400">
              Demo gateway. No real money is charged, and card details are never stored or sent anywhere.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}