export const gradients = [
  'from-blue-600 to-cyan-500',
  'from-pink-600 to-rose-400',
  'from-orange-600 to-amber-400',
  'from-purple-700 to-indigo-500',
  'from-emerald-700 to-teal-500',
  'from-slate-700 to-slate-500',
]

export const gradientFor = (i: number) => gradients[i % gradients.length]

// "14:30" -> "2:30 PM"
export const fmtTime = (t: string | null) => {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  const ap = h >= 12 ? 'PM' : 'AM'
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${ap}`
}

export const taglineFor = (type: string) =>
  ({
    SLOT: 'Book appointment slots',
    SEAT: 'Pick your seats',
    ROOM: 'Reserve rooms',
    NONE: 'Browse listings',
  } as Record<string, string>)[type] ?? ''