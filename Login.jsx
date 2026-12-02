import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, LoaderCircle, MessageCircle } from 'lucide-react'
import { isSupabaseConfigured, supabase, CLASS_OPTIONS } from '../supabaseClient.js'

const whatsapp = 'https://wa.me/923437845293'

export default function Login({ onLogin }) {
  const [name, setName] = useState('')
  const [className, setClassName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')

    setLoading(true)
    const studentName = name.trim()
    const normalizedClass = className
    let studentRecord = null

    try {
      if (isSupabaseConfigured) {
        const { data, error: queryError } = await supabase
          .from('students')
          .select('id,name,class_name,fees_status')
          .ilike('name', studentName)
          .eq('class_name', normalizedClass)
          .limit(1)
          .maybeSingle()

        studentRecord = data

        if (!data) {
          if (queryError) console.warn('Student lookup failed; trying to create a new record:', queryError)
          const { error: insertError } = await supabase
            .from('students')
            .insert({ name: studentName, class_name: normalizedClass })

          if (insertError) throw insertError
          studentRecord = { name: studentName, class_name: normalizedClass }
        }
      }
    } catch (loginError) {
      // Legacy database constraints or permissions must not prevent student access.
      console.warn('Student record could not be read or created in Supabase:', loginError)
    } finally {
      setLoading(false)
    }

    const signedInStudent = {
      id: studentRecord?.id ?? null,
      name: studentRecord?.name || studentName,
      class_name: studentRecord?.class_name || normalizedClass,
      fees_status: studentRecord?.fees_status || 'not_checked',
      last_login: new Date().toISOString(),
    }

    try {
      const priorLogins = JSON.parse(localStorage.getItem('ais_recent_logins') || '[]')
      const otherLogins = priorLogins.filter((entry) =>
        entry.name.toLowerCase() !== studentName.toLowerCase()
        || entry.class_name.toLowerCase() !== normalizedClass.toLowerCase(),
      )
      localStorage.setItem('ais_recent_logins', JSON.stringify([signedInStudent, ...otherLogins]))
    } catch (storageError) {
      console.warn('Could not save this login on the device:', storageError)
    }

    onLogin(signedInStudent)
  }

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-brand">
          <img
            src="/logo.jpg"
            alt="Advance Innovator School logo"
            onError={(event) => {
              event.currentTarget.style.display = 'none'
              event.currentTarget.nextElementSibling.style.display = 'grid'
            }}
          />
          <div className="logo-placeholder">Logo Yahan<br />Lagayein</div>
          <h1>Advance Innovator School</h1>
          <p>Seekhna, Samajhna, Aage Barhna</p>
          <span className="urdu-text">داخلہ برائے طلبہ</span>
        </div>

        <form onSubmit={submit} className="login-form">
          <label>
            Student Name
            <input
              required
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Ahmad Khan"
            />
          </label>
          <label>
            Select Class
            <select required value={className} onChange={(event) => setClassName(event.target.value)}>
              <option value="">Class select karein</option>
              {CLASS_OPTIONS.map((classOption) => <option key={classOption.label} value={classOption.value}>{classOption.label}</option>)}
            </select>
          </label>

          {error && (
            <div className="form-error">
              {error}
              {error.includes('WhatsApp') && (
                <a href={whatsapp} target="_blank" rel="noreferrer" className="error-wa">
                  <MessageCircle size={16} /> WhatsApp
                </a>
              )}
            </div>
          )}

          <button className="button button-gold login-submit" disabled={loading}>
            {loading
              ? <LoaderCircle className="spin" size={18} />
              : <>Login Karein <ArrowRight size={18} /></>}
          </button>
        </form>

        <div className="login-help">
          <a href={whatsapp} target="_blank" rel="noreferrer">
            <MessageCircle size={17} /> School se rabta karein
          </a>
          <Link to="/admin">Admin Login</Link>
        </div>
      </div>
      <p className="login-location">Near Jawad Khan Colony, Lund Khwar, Mardan, KPK</p>
    </div>
  )
}
