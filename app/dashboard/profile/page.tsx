'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useVendor } from '@/lib/vendorContext'

const input = 'mt-1 w-full rounded-xl border bg-white px-4 py-2.5 outline-none focus:border-blue-600'
const panel = 'rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5'

export default function VendorProfilePage() {
  const { vendor, userId, rootSlug, reload } = useVendor()
  const bookingType = vendor.categories?.booking_type
  const isDoctor = rootSlug === 'doctor'

  const [form, setForm] = useState({
    tagline: '', description: '', address: '', mobile: '', highlights: '',
    fees: '', openTime: '10:00', closeTime: '17:00', slotMinutes: '10',
    qualification: '', experience: '', languages: '',
  })
  const [saveMsg, setSaveMsg] = useState('')
  const [uploadMsg, setUploadMsg] = useState('')

  useEffect(() => {
    setForm({
      tagline: vendor.tagline ?? '',
      description: vendor.description ?? '',
      address: vendor.address ?? '',
      mobile: vendor.mobile ?? '',
      highlights: (vendor.highlights ?? []).join(', '),
      fees: vendor.fees ? String(vendor.fees) : '',
      openTime: vendor.open_time ?? '10:00',
      closeTime: vendor.close_time ?? '17:00',
      slotMinutes: String(vendor.slot_minutes ?? 10),
      qualification: vendor.qualification ?? '',
      experience: vendor.experience_years ? String(vendor.experience_years) : '',
      languages: vendor.languages ?? '',
    })
    setSaveMsg('')
    setUploadMsg('')
  }, [vendor])

  async function save() {
    setSaveMsg('')
    if (!/^\d{10}$/.test(form.mobile)) return setSaveMsg('Please enter a 10-digit mobile number.')

    const update: Record<string, unknown> = {
      tagline: form.tagline.trim() || null,
      description: form.description.trim() || null,
      address: form.address.trim() || null,
      mobile: form.mobile,
      highlights: form.highlights.split(',').map((s) => s.trim()).filter(Boolean),
    }
    if (bookingType === 'SLOT') {
      if (!form.fees || Number(form.fees) <= 0) return setSaveMsg('Please enter a valid fee.')
      if (form.openTime >= form.closeTime) return setSaveMsg('Closing time must be after opening time.')
      update.fees = Number(form.fees)
      update.open_time = form.openTime
      update.close_time = form.closeTime
      update.slot_minutes = Number(form.slotMinutes)
    }
    if (isDoctor) {
      update.qualification = form.qualification.trim() || null
      update.experience_years = form.experience ? Number(form.experience) : null
      update.languages = form.languages.trim() || null
    }

    const { error } = await supabase.from('vendors').update(update).eq('id', vendor.id)
    if (error) return setSaveMsg('Could not save changes. Please try again.')
    setSaveMsg('Changes saved.')
    await reload()
  }

  async function uploadBanner(file: File | undefined) {
    if (!file) return
    setUploadMsg('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return setUploadMsg('Please choose a JPG, PNG or WebP image.')
    }
    if (file.size > 2 * 1024 * 1024) return setUploadMsg('Image must be smaller than 2 MB.')

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
    const path = `${userId}/${vendor.id}-${Date.now()}.${ext}`

    setUploadMsg('Uploading...')
    const { error } = await supabase.storage.from('banners').upload(path, file)
    if (error) return setUploadMsg('Upload failed. Please try again.')

    const { data } = supabase.storage.from('banners').getPublicUrl(path)
    const { error: e2 } = await supabase
      .from('vendors')
      .update({ banner_url: data.publicUrl })
      .eq('id', vendor.id)
    setUploadMsg(e2 ? 'Could not save the banner.' : 'Banner updated.')
    await reload()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy">Business profile</h1>
        <p className="text-sm text-gray-500">Everything customers see on your public page</p>
      </div>

      <section className={panel}>
        <h3 className="mb-3 text-lg font-bold text-navy">Banner photo</h3>
        {vendor.banner_url ? (
          <img src={vendor.banner_url} alt="Banner" className="mb-3 h-44 w-full rounded-xl object-cover" />
        ) : (
          <div className="mb-3 flex h-44 items-center justify-center rounded-xl bg-blue-50 text-gray-500">
            No banner yet
          </div>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => uploadBanner(e.target.files?.[0])}
          className="text-sm"
        />
        <p className="mt-1 text-xs text-gray-500">
          JPG, PNG or WebP, up to 2 MB. A wide (landscape) photo works best.
        </p>
        {uploadMsg && <p className="mt-2 text-sm font-semibold text-blue-700">{uploadMsg}</p>}
      </section>

      <section className={`${panel} space-y-4`}>
        <h3 className="text-lg font-bold text-navy">Business details</h3>

        <label className="block text-sm font-semibold">
          Tagline
          <input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className={input} />
        </label>
        <label className="block text-sm font-semibold">
          Description
          <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={input} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">
            Address
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={input} />
          </label>
          <label className="block text-sm font-semibold">
            Contact mobile
            <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className={input} />
          </label>
        </div>
        <label className="block text-sm font-semibold">
          Highlights (separate with commas)
          <input value={form.highlights} onChange={(e) => setForm({ ...form, highlights: e.target.value })} className={input} />
        </label>

        {isDoctor && (
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-semibold">
              Qualification
              <input value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} className={input} />
            </label>
            <label className="block text-sm font-semibold">
              Experience (years)
              <input type="number" value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} className={input} />
            </label>
            <label className="block text-sm font-semibold">
              Languages
              <input value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} className={input} />
            </label>
          </div>
        )}

        {bookingType === 'SLOT' && (
          <>
            <div className="grid gap-4 sm:grid-cols-4">
              <label className="block text-sm font-semibold">
                Fees (₹)
                <input type="number" value={form.fees} onChange={(e) => setForm({ ...form, fees: e.target.value })} className={input} />
              </label>
              <label className="block text-sm font-semibold">
                Opens at
                <input type="time" value={form.openTime} onChange={(e) => setForm({ ...form, openTime: e.target.value })} className={input} />
              </label>
              <label className="block text-sm font-semibold">
                Closes at
                <input type="time" value={form.closeTime} onChange={(e) => setForm({ ...form, closeTime: e.target.value })} className={input} />
              </label>
              <label className="block text-sm font-semibold">
                Slot length
                <select value={form.slotMinutes} onChange={(e) => setForm({ ...form, slotMinutes: e.target.value })} className={input}>
                  {['10', '15', '20', '30', '45', '60'].map((m) => (
                    <option key={m} value={m}>{m} min</option>
                  ))}
                </select>
              </label>
            </div>
            <p className="text-xs text-gray-500">
              Tip: changing the slot length does not move bookings that already exist.
            </p>
          </>
        )}

        <button onClick={save} className="rounded-full bg-blue-600 px-8 py-3 font-semibold text-white hover:bg-blue-700">
          Save changes
        </button>
        {saveMsg && <p className="text-sm font-semibold text-blue-700">{saveMsg}</p>}
      </section>
    </div>
  )
}