import type { Metadata } from 'next'
import { Plus_Jakarta_Sans, Caveat } from 'next/font/google'
import './globals.css'

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta' })
const caveat = Caveat({ subsets: ['latin'], variable: '--font-caveat' })

export const metadata: Metadata = {
  title: 'BookKaro - Book doctors, salons, buses, movies & hotels near you',
  description:
    'Find and book trusted local services in your city: doctor appointments, salons, bus seats, movie tickets and hotel rooms.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${jakarta.variable} ${caveat.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  )
}