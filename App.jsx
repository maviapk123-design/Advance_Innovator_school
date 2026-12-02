import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import Login from './pages/Login.jsx'
import Home from './pages/Home.jsx'
import Lesson from './pages/Lesson.jsx'
import Quiz from './pages/Quiz.jsx'
import Admin from './pages/Admin.jsx'
import Department from './pages/Department.jsx'
import AdminCodeModal from './components/AdminCodeModal.jsx'
import Layout from './components/Layout.jsx'
import { SecurityContext } from './components/SecurityContext.jsx'

const ADMIN_CODE = 'Yahya537'

function LockedSection({ title, onUnlock }) {
  return <Layout active={title === 'Admin' ? '/admin' : '/department'}><div className="locked-section"><span className="large-icon">🔒</span><h1>{title} Locked Hai</h1><p>Is section ko kholne ke liye Admin Code enter karein.</p><button className="button button-gold" onClick={onUnlock}>Admin Code Enter Karein</button></div></Layout>
}

export default function App() {
  const [student, setStudent] = useState(() => { try { return JSON.parse(localStorage.getItem('ais_student')) } catch { return null } })
  const [unlocked, setUnlocked] = useState({ admin: false, department: false })
  const [requestedSection, setRequestedSection] = useState(null)
  const navigate = useNavigate()
  useEffect(() => { student ? localStorage.setItem('ais_student', JSON.stringify(student)) : localStorage.removeItem('ais_student') }, [student])
  const logout = () => { setStudent(null); navigate('/login') }
  const requestAccess = (path) => {
    const section = path === '/admin' ? 'admin' : 'department'
    if (unlocked[section]) navigate(path)
    else setRequestedSection(path)
  }
  const submitAdminCode = (code) => {
    if (code !== ADMIN_CODE || !requestedSection) return false
    const section = requestedSection === '/admin' ? 'admin' : 'department'
    setUnlocked((current) => ({ ...current, [section]: true }))
    setRequestedSection(null)
    navigate(requestedSection)
    return true
  }
  const lockSection = (section) => {
    setUnlocked((current) => ({ ...current, [section]: false }))
    navigate(student ? '/' : '/login')
  }
  const security = { requestAccess }

  return <SecurityContext.Provider value={security}><Routes>
    <Route path="/login" element={student ? <Navigate to="/" replace /> : <Login onLogin={setStudent} />} />
    <Route path="/admin" element={unlocked.admin ? <Admin onLock={() => lockSection('admin')} /> : <LockedSection title="Admin" onUnlock={() => requestAccess('/admin')} />} />
    <Route path="/department" element={unlocked.department ? <Department onLock={() => lockSection('department')} /> : <LockedSection title="Department" onUnlock={() => requestAccess('/department')} />} />
    <Route path="/" element={student ? <Home student={student} onLogout={logout} /> : <Navigate to="/login" replace />} />
    <Route path="/lessons" element={student ? <Lesson student={student} /> : <Navigate to="/login" replace />} />
    <Route path="/lessons/:lessonId" element={student ? <Lesson student={student} /> : <Navigate to="/login" replace />} />
    <Route path="/quiz" element={student ? <Quiz student={student} /> : <Navigate to="/login" replace />} />
    <Route path="/profile" element={student ? <Home student={student} onLogout={logout} profileOnly /> : <Navigate to="/login" replace />} />
    <Route path="*" element={<Navigate to={student ? '/' : '/login'} replace />} />
  </Routes>{requestedSection && <AdminCodeModal section={requestedSection === '/admin' ? 'Admin' : 'Department'} onClose={() => setRequestedSection(null)} onSubmit={submitAdminCode} />}</SecurityContext.Provider>
}
