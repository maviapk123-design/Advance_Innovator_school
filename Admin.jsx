import { useEffect, useState } from 'react'
import { ArrowLeft, BookOpen, ClipboardCheck, FilePlus2, GraduationCap, LogOut, Plus, Users } from 'lucide-react'
import Layout from '../components/Layout.jsx'
import { CLASSES, isSupabaseConfigured, STANDARD_SUBJECTS, supabase } from '../supabaseClient.js'

const blankLecture = { title: '', class_name: 'Class 5', subject: 'Computer', video_url: '', pdf_url: '' }
const blankStudent = { name: '', class_name: 'Class 5', fees_status: 'pending' }

export default function Admin({ onLock }) {
  const [screen, setScreen] = useState('overview')
  const [lecture, setLecture] = useState(blankLecture)
  const [pdfFile, setPdfFile] = useState(null)
  const [newClass, setNewClass] = useState('Nursery')
  const [student, setStudent] = useState(blankStudent)
  const [quiz, setQuiz] = useState({ target: '', question: '', options: '', correct_answer: '' })
  const [lessons, setLessons] = useState([])
  const [students, setStudents] = useState([])
  const [classes, setClasses] = useState([])
  const [lectures, setLectures] = useState([])
  const [progress, setProgress] = useState([])
  const [notice, setNotice] = useState('')

  const load = async () => {
    let localLogins = []
    try { localLogins = JSON.parse(localStorage.getItem('ais_recent_logins') || '[]') } catch { localLogins = [] }

    const mergeLogins = (databaseStudents = []) => {
      const keyed = new Map(databaseStudents.map((item) => [`${item.name.toLowerCase()}|${item.class_name.toLowerCase()}`, item]))
      localLogins.forEach((entry, index) => {
        const key = `${entry.name.toLowerCase()}|${entry.class_name.toLowerCase()}`
        const existing = keyed.get(key)
        keyed.set(key, existing ? { ...existing, last_login: entry.last_login } : { ...entry, id: entry.id || `local-${index}`, fees_status: entry.fees_status || 'not_checked' })
      })
      return [...keyed.values()]
    }

    if (!isSupabaseConfigured) {
      setStudents(mergeLogins())
      return
    }

    const [studentResult, classResult, lectureResult, lessonResult, progressResult] = await Promise.all([
      supabase.from('students').select('id,name,class_name,fees_status').order('name'),
      supabase.from('classes').select('id,class_name').order('class_name'),
      supabase.from('lectures').select('*').order('created_at', { ascending: false }),
      supabase.from('lessons').select('id,title,subject_id').order('title'),
      supabase.from('progress').select('id,student_name,lesson_id,lecture_id,is_completed,score'),
    ])
    setStudents(mergeLogins(studentResult.data || []))
    setClasses(classResult.data || [])
    setLectures(lectureResult.data || [])
    setLessons(lessonResult.data || [])
    setProgress(progressResult.data || [])
  }

  useEffect(() => { load() }, [])

  const saveRow = async (table, row) => {
    setNotice('')
    if (!isSupabaseConfigured) {
      setNotice('Supabase env set nahi hai; database mein save nahi hua.')
      return false
    }
    const { error: saveError } = await supabase.from(table).insert(row)
    if (saveError) {
      setNotice(`Save nahi hua: ${saveError.message}. Supabase SQL setup/policies check karein.`)
      return false
    }
    setNotice('Kamiyabi se save ho gaya.')
    await load()
    return true
  }

  const saveLecture = async (event) => {
    event.preventDefault()
    if (!isSupabaseConfigured) {
      setNotice('Supabase env set nahi hai; database mein save nahi hua.')
      return
    }
    if (!lecture.video_url.trim() && !lecture.pdf_url.trim() && !pdfFile) {
      setNotice('Video link ya PDF link mein se ek zaroor dein.')
      return
    }
    let pdfUrl = lecture.pdf_url.trim() || null
    if (pdfFile) {
      const safeName = pdfFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const filePath = `${Date.now()}-${safeName}`
      const { error: uploadError } = await supabase.storage.from('ais-lecture-pdfs').upload(filePath, pdfFile, { contentType: 'application/pdf' })
      if (uploadError) {
        setNotice(`PDF upload nahi hua: ${uploadError.message}. Supabase SQL setup check karein.`)
        return
      }
      pdfUrl = supabase.storage.from('ais-lecture-pdfs').getPublicUrl(filePath).data.publicUrl
    }
    const saved = await saveRow('lectures', {
      title: lecture.title.trim(),
      class_name: lecture.class_name,
      subject_name: lecture.subject,
      subject: lecture.subject,
      video_url: lecture.video_url.trim() || null,
      pdf_url: pdfUrl,
    })
    if (saved) {
      setLecture({ ...blankLecture, class_name: lecture.class_name, subject: lecture.subject })
      setPdfFile(null)
    }
  }

  const addClass = async (event) => {
    event.preventDefault()
    setNotice('')
    if (!isSupabaseConfigured) {
      setNotice('Supabase env set nahi hai; database mein save nahi hua.')
      return
    }
    const { error: saveError } = await supabase.from('classes').upsert({ class_name: newClass }, { onConflict: 'class_name', ignoreDuplicates: true })
    if (saveError) {
      setNotice(`Class save nahi hui: ${saveError.message}. Supabase SQL setup check karein.`)
      return
    }
    setNotice('Class list mein confirm ho gayi.')
    await load()
  }

  const addStudent = async (event) => {
    event.preventDefault()
    const saved = await saveRow('students', student)
    if (saved) setStudent(blankStudent)
  }

  const addQuiz = async (event) => {
    event.preventDefault()
    const [targetType, targetId] = quiz.target.split(':')
    const saved = await saveRow('quizzes', {
      ...(targetType === 'lecture' ? { lesson_id: null, lecture_id: targetId } : { lesson_id: targetId }),
      question: quiz.question,
      options: quiz.options.split(',').map((option) => option.trim()).filter(Boolean),
      correct_answer: quiz.correct_answer,
    })
    if (saved) setQuiz({ target: '', question: '', options: '', correct_answer: '' })
  }

  const pendingStudents = students.filter((item) => String(item.fees_status).toLowerCase() === 'pending')
  const screenTitles = { overview: 'School Management', upload: 'Upload Lecture', classes: 'Add Class', students: 'View Students', addStudent: 'Add New Student', quiz: 'Add Quiz', progress: 'Student Progress' }

  return (
    <Layout active="/admin">
      <header className="topbar">{screen !== 'overview' ? <button className="back-link" onClick={() => setScreen('overview')}><ArrowLeft size={20} /><span>Admin Home</span></button> : <span className="topbar-title">Admin</span>}<span className="topbar-title">{screenTitles[screen]}</span><button type="button" className="admin-lock-button" onClick={onLock}><LogOut size={15} /> Logout / Lock</button></header>
      <div className="admin-content">
        <div className="admin-welcome"><h1>{screenTitles[screen]}</h1><p>Advance Innovator School · Admin Panel</p></div>
        {!isSupabaseConfigured && <div className="form-error">Supabase env set nahi hai. Database actions available nahi honge.</div>}
        {notice && <div className={notice.startsWith('Save nahi') || notice.includes('zaroor') ? 'form-error' : 'success-message'}>{notice}</div>}

        {screen === 'overview' && <>
          <div className="admin-actions">
            <button className="admin-action-card" onClick={() => { setNotice(''); setScreen('upload') }}><span className="large-icon"><FilePlus2 size={24} /></span><strong>Upload Lecture</strong><small>Video link ya PDF add karein</small></button>
            <button className="admin-action-card" onClick={() => { setNotice(''); setScreen('classes') }}><span className="large-icon"><GraduationCap size={24} /></span><strong>Add Class</strong><small>School classes manage karein</small></button>
            <button className="admin-action-card" onClick={() => { setNotice(''); setScreen('students') }}><span className="large-icon"><Users size={24} /></span><strong>View Students</strong><small>{students.length} students / logins</small></button>
          </div>
          <div className="admin-tabs"><button onClick={() => setScreen('addStudent')}><Plus size={17} /> Add Student</button><button onClick={() => setScreen('quiz')}><ClipboardCheck size={17} /> Add Quiz</button><button onClick={() => setScreen('progress')}><BookOpen size={17} /> Progress</button></div>
          <section className="admin-panel"><h2><BookOpen size={19} /> Recent Lectures <span className="count-label">{lectures.length}</span></h2>{lectures.slice(0, 5).map((item) => <div className="admin-row" key={item.id}><span>{item.title}<small>{item.class_name} · {item.subject_name || item.subject}</small></span><strong>{item.pdf_url ? 'PDF' : 'Video'}</strong></div>)}{!lectures.length && <p className="muted">Abhi lectures add nahi hue.</p>}</section>
        </>}

        {screen === 'upload' && <section className="admin-panel"><h2><FilePlus2 size={19} /> Lecture details</h2><form className="admin-form admin-form-grid" onSubmit={saveLecture}><label>Lecture Title<input value={lecture.title} onChange={(event) => setLecture({ ...lecture, title: event.target.value })} required /></label><label>Class<select value={lecture.class_name} onChange={(event) => setLecture({ ...lecture, class_name: event.target.value })}>{CLASSES.map((item) => <option key={item}>{item}</option>)}</select></label><label>Subject<select value={lecture.subject} onChange={(event) => setLecture({ ...lecture, subject: event.target.value })}>{STANDARD_SUBJECTS.map((item) => <option key={item}>{item}</option>)}</select></label><label>Video Link (optional)<input type="url" value={lecture.video_url} onChange={(event) => setLecture({ ...lecture, video_url: event.target.value })} placeholder="https://youtube.com/..." /></label><label>PDF File (optional)<input type="file" accept="application/pdf,.pdf" onChange={(event) => setPdfFile(event.target.files?.[0] || null)} /></label><label className="admin-full">PDF Link (optional)<input type="url" value={lecture.pdf_url} onChange={(event) => setLecture({ ...lecture, pdf_url: event.target.value })} placeholder="https://.../lesson.pdf" /></label><button className="button button-gold admin-full">Lecture Save Karein</button></form></section>}

        {screen === 'classes' && <div className="admin-columns"><section className="admin-panel"><h2><Plus size={19} /> Add Class</h2><form className="admin-form" onSubmit={addClass}><label>Class<select value={newClass} onChange={(event) => setNewClass(event.target.value)}>{CLASSES.map((item) => <option key={item}>{item}</option>)}</select></label><button className="button button-gold">Class Add Karein</button></form></section><section className="admin-panel"><h2><GraduationCap size={19} /> Classes <span className="count-label">{classes.length || CLASSES.length}</span></h2>{(classes.length ? classes : CLASSES.map((class_name) => ({ class_name }))).map((item) => <div className="admin-row" key={item.class_name}><span>{item.class_name}</span><strong>7 subjects</strong></div>)}</section></div>}

        {screen === 'students' && <div className="admin-columns"><section className="admin-panel"><h2><Users size={19} /> Student List <span className="count-label">{students.length}</span></h2>{students.map((item) => <div className="admin-row" key={item.id}><span>{item.name}<small>{item.class_name}{item.last_login && ` · Login: ${new Date(item.last_login).toLocaleString()}`}</small></span><strong>{item.last_login ? 'Logged in' : item.fees_status || 'Student'}</strong></div>)}{!students.length && <p className="muted">Abhi student records nahi hain.</p>}</section><section className="admin-panel"><h2><Users size={19} /> Fees Pending <span className="count-label">{pendingStudents.length}</span></h2>{pendingStudents.map((item) => <div className="admin-row" key={item.id}><span>{item.name}<small>{item.class_name}</small></span><strong className="status-pending">Pending</strong></div>)}{!pendingStudents.length && <p className="muted">Pending fee records nahi hain.</p>}</section></div>}

        {screen === 'addStudent' && <section className="admin-panel"><h2><Plus size={19} /> Add New Student</h2><form className="admin-form" onSubmit={addStudent}><label>Student Name<input value={student.name} onChange={(event) => setStudent({ ...student, name: event.target.value })} required /></label><label>Class<select value={student.class_name} onChange={(event) => setStudent({ ...student, class_name: event.target.value })}>{CLASSES.map((item) => <option key={item}>{item}</option>)}</select></label><label>Fees Status<select value={student.fees_status} onChange={(event) => setStudent({ ...student, fees_status: event.target.value })}><option value="paid">Paid</option><option value="pending">Pending</option></select></label><button className="button button-gold">Student Add Karein</button></form></section>}

        {screen === 'quiz' && <section className="admin-panel"><h2><ClipboardCheck size={19} /> Add Quiz Question</h2><form className="admin-form" onSubmit={addQuiz}><label>Lecture<select value={quiz.target} onChange={(event) => setQuiz({ ...quiz, target: event.target.value })} required><option value="">Lecture select karein</option><optgroup label="New class lectures">{lectures.map((item) => <option value={`lecture:${item.id}`} key={`lecture-${item.id}`}>{item.class_name} · {item.title}</option>)}</optgroup><optgroup label="Existing lessons">{lessons.map((item) => <option value={`lesson:${item.id}`} key={`lesson-${item.id}`}>{item.title}</option>)}</optgroup></select></label><label>Question<input value={quiz.question} onChange={(event) => setQuiz({ ...quiz, question: event.target.value })} required /></label><label>Options (comma separated)<input value={quiz.options} onChange={(event) => setQuiz({ ...quiz, options: event.target.value })} required /></label><label>Correct Answer<input value={quiz.correct_answer} onChange={(event) => setQuiz({ ...quiz, correct_answer: event.target.value })} required /></label><button className="button button-gold">Quiz Add Karein</button></form></section>}

        {screen === 'progress' && <section className="admin-panel"><h2><BookOpen size={19} /> All Students Progress <span className="count-label">{progress.length}</span></h2>{progress.map((item) => <div className="admin-row" key={item.id}><span>{item.student_name}<small>{lectures.find((lectureItem) => lectureItem.id === item.lecture_id)?.title || lessons.find((lesson) => lesson.id === item.lesson_id)?.title || 'Lesson'}</small></span><strong>{item.is_completed ? 'Complete' : 'In progress'} · {item.score ?? 0}%</strong></div>)}</section>}
      </div>
    </Layout>
  )
}
