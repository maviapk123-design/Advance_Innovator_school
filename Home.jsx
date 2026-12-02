import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BookOpen, CheckCircle2, LogOut, MessageCircle } from 'lucide-react'
import Layout from '../components/Layout.jsx'
import ClassPicker from '../components/ClassPicker.jsx'
import SubjectCard from '../components/SubjectCard.jsx'
import { DEMO_LESSONS, displayClassName, isSupabaseConfigured, lectureMatchesScope, lectureSubjectName, loadLecturesForClass, subjectsForClass, supabase } from '../supabaseClient.js'

function subjectCardInfo(title, index) {
  const colors = ['#2563EB', '#16A34A', '#D97706', '#0F2A5C', '#DC2626', '#0891B2', '#B45309']
  const icons = ['📘', '📗', '📙', '📕', '📖', '💻', '📚']
  return { title, color: colors[index % colors.length], icon: icons[index % icons.length] }
}

export default function Home({ student, onLogout, profileOnly = false }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedClass = displayClassName(searchParams.get('class') || '')
  const [lectures, setLectures] = useState([])
  const [progressRows, setProgressRows] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    const load = async () => {
      if (!isSupabaseConfigured) {
        setLectures(selectedClass ? DEMO_LESSONS.filter((item) => lectureMatchesScope(item, selectedClass, lectureSubjectName(item))) : [])
        return
      }

      const { data: progress } = await supabase.from('progress').select('lesson_id,lecture_id,is_completed,score').eq('student_name', student.name)
      if (active) setProgressRows(progress || [])

      if (!selectedClass) {
        if (active) setLectures([])
        return
      }

      try {
        const rows = await loadLecturesForClass(selectedClass)
        if (active) setLectures(rows.map((row) => ({ ...row, subject: { title: lectureSubjectName(row), color: '#0F2A5C' } })))
      } catch (error) {
        console.warn('Could not load class lectures:', error)
        if (active) setLectures(DEMO_LESSONS.filter((item) => lectureMatchesScope(item, selectedClass, lectureSubjectName(item))))
      }
    }
    load()
    return () => { active = false }
  }, [student.name, selectedClass])

  const completed = progressRows.filter((row) => row.is_completed).length
  const scores = progressRows.map((row) => Number(row.score)).filter(Number.isFinite)
  const average = scores.length ? Math.round(scores.reduce((total, score) => total + score, 0) / scores.length) : 0
  const subjects = useMemo(() => subjectsForClass(selectedClass), [selectedClass])
  const subjectCounts = useMemo(() => subjects.map((title) => ({
    title,
    count: lectures.filter((lecture) => lectureMatchesScope(lecture, selectedClass, title)).length,
    completed: lectures.filter((lecture) => lectureMatchesScope(lecture, selectedClass, title) && progressRows.some((row) => (row.lesson_id === lecture.id || row.lecture_id === lecture.id) && row.is_completed)).length,
  })), [lectures, progressRows, selectedClass, subjects])

  if (profileOnly) {
    return <Layout active="/profile"><header className="topbar"><Link to="/" className="topbar-title">My Profile</Link></header><section className="profile-card"><h2>{student.name}</h2><p>{student.class_name}</p><div className="profile-row">Student Access <strong className="status-paid">Active</strong></div><button className="button button-outline" onClick={onLogout}><LogOut size={18} /> Logout</button></section></Layout>
  }

  return (
    <Layout active="/">
      <header className="school-header"><div className="header-brand"><img src="/logo.jpg" alt="School logo" onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.nextElementSibling.style.display = 'grid' }} /><div className="logo-placeholder">Logo Yahan<br />Lagayein</div><div><div className="header-school-name">Advance Innovator School</div><div className="header-location">Near Jawad Khan Colony, Lund Khwar</div></div></div><a className="header-whatsapp" href="https://wa.me/923437845293" target="_blank" rel="noreferrer"><MessageCircle size={17} /> WhatsApp</a><div className="tagline">Seekhna, Samajhna, Aage Barhna</div></header>
      <div className="home-body">
        <section className="principal-card"><img className="principal-photo" src="/principal.jpg" alt="Principal" onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.nextElementSibling.style.display = 'grid' }} /><div className="principal-placeholder">Principal<br />Photo</div><div className="principal-copy"><span className="eyebrow">Principal Message</span><h1>Assalam-o-Alaikum</h1><p>Welcome to Advance Innovator School</p><strong>Principal - Advance Innovator School</strong></div></section>
        <div className="welcome-line"><div><span className="muted">Assalam-o-Alaikum,</span><h2>{student.name}</h2></div><span className="class-pill">{selectedClass || displayClassName(student.class_name)}</span></div>
        <section className="progress-panel"><div className="section-heading"><div><span className="urdu-text small-urdu">میری کارکردگی</span><h2>My Progress</h2></div><Link to="/quiz">View quiz</Link></div><div className="stats-row"><div className="stat"><span className="stat-icon green"><CheckCircle2 size={19} /></span><div><strong>{completed}</strong><span>Lessons completed</span></div></div><div className="stat"><span className="stat-icon gold"><BookOpen size={19} /></span><div><strong>{average}%</strong><span>Quiz average</span></div></div></div></section>
        <section className="subjects-section">
          <div className="section-heading"><div><span className="urdu-text small-urdu">میری جماعت</span><h2>{selectedClass ? `${selectedClass} · Subjects` : 'Select Your Class'}</h2></div>{selectedClass && <button className="button button-outline flow-back-button" onClick={() => setSearchParams({})}>Back to Classes</button>}</div>
          {selectedClass ? <div className="subject-list">{subjectCounts.map((item, index) => <SubjectCard key={item.title} subject={subjectCardInfo(item.title, index)} count={item.count} completed={item.completed} onClick={() => navigate(`/lessons?class=${encodeURIComponent(selectedClass)}&subject=${encodeURIComponent(item.title)}&from=home`)} />)}</div> : <ClassPicker onSelect={(className) => setSearchParams({ class: className })} />}
        </section>
      </div>
    </Layout>
  )
}
