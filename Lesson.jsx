import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Download, ExternalLink, FileText, PlayCircle, Search } from 'lucide-react'
import Layout from '../components/Layout.jsx'
import ClassPicker from '../components/ClassPicker.jsx'
import SubjectCard from '../components/SubjectCard.jsx'
import { DEMO_LESSONS, displayClassName, isSupabaseConfigured, lectureMatchesScope, lectureSubjectName, loadLecturesForClass, loadLecturesForSubject, subjectsForClass, supabase, youtubeEmbedUrl } from '../supabaseClient.js'

function decorateLecture(lecture) {
  return { ...lecture, subject: { title: lectureSubjectName(lecture), color: '#0F2A5C' } }
}

function subjectCardInfo(title, index) {
  const colors = ['#2563EB', '#16A34A', '#D97706', '#0F2A5C', '#DC2626', '#0891B2', '#B45309']
  const icons = ['📘', '📗', '📙', '📕', '📖', '💻', '📚']
  return { title, color: colors[index % colors.length], icon: icons[index % icons.length] }
}

export default function Lesson({ student }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const selectedClass = displayClassName(searchParams.get('class') || '')
  const selectedSubject = searchParams.get('subject') || ''
  const fromHome = searchParams.get('from') === 'home'
  const [search, setSearch] = useState('')
  const [lectures, setLectures] = useState([])
  const [selectedLecture, setSelectedLecture] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    setSearch('')
    setSelectedLecture(null)

    if (!selectedClass) {
      setLectures([])
      setLoading(false)
      return () => { active = false }
    }

    const load = async () => {
      setLoading(true)
      try {
        let rows
        if (isSupabaseConfigured) {
          rows = selectedSubject
            ? await loadLecturesForSubject(selectedClass, selectedSubject)
            : await loadLecturesForClass(selectedClass)
          if (!rows.length) rows = DEMO_LESSONS
        } else {
          rows = DEMO_LESSONS
        }
        const visible = rows.filter((lecture) => selectedSubject
          ? lectureMatchesScope(lecture, selectedClass, selectedSubject)
          : subjectsForClass(selectedClass).some((subject) => lectureMatchesScope(lecture, selectedClass, subject)))
        if (active) setLectures(visible.map(decorateLecture))
      } catch (error) {
        console.warn('Could not load selected class lectures:', error)
        const visible = DEMO_LESSONS.filter((lecture) => selectedSubject
          ? lectureMatchesScope(lecture, selectedClass, selectedSubject)
          : subjectsForClass(selectedClass).some((subject) => lectureMatchesScope(lecture, selectedClass, subject)))
        if (active) setLectures(visible.map(decorateLecture))
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => { active = false }
  }, [selectedClass, selectedSubject])

  const visibleLectures = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return lectures
    return lectures.filter((lecture) => String(lecture.title || '').toLocaleLowerCase().includes(query))
  }, [lectures, search])

  const backToSubjects = () => {
    if (fromHome) navigate(`/?class=${encodeURIComponent(selectedClass)}`)
    else setSearchParams({ class: selectedClass })
  }
  const videoUrl = selectedLecture?.video_url || selectedLecture?.short_video_url || ''
  const pdfUrl = selectedLecture?.pdf_url || ''
  const embedUrl = youtubeEmbedUrl(videoUrl)
  const subjects = subjectsForClass(selectedClass)

  return (
    <Layout active="/lessons">
      <header className="topbar">
        {selectedSubject
          ? <button type="button" className="back-link" onClick={backToSubjects}><ArrowLeft size={20} /><span>Subjects</span></button>
          : selectedClass
            ? <button type="button" className="back-link" onClick={() => setSearchParams({})}><ArrowLeft size={20} /><span>Classes</span></button>
            : <Link to="/" className="back-link"><ArrowLeft size={20} /><span>Home</span></Link>}
        <span className="topbar-title">Lectures</span>
      </header>

      <div className="lesson-page">
        {!selectedClass ? <>
          <div className="lesson-heading"><span className="urdu-text small-urdu">میری جماعت</span><h1>Select Your Class</h1><p>Lectures dekhne ke liye pehle class chunein.</p></div>
          <ClassPicker />
        </> : !selectedSubject ? <>
          <div className="lesson-heading"><span className="class-pill">{selectedClass}</span><h1>Subjects</h1><p>{selectedClass} ke subjects chunein.</p></div>
          <div className="subject-list">{subjects.map((title, index) => <SubjectCard key={title} subject={subjectCardInfo(title, index)} onClick={() => setSearchParams({ class: selectedClass, subject: title })} />)}</div>
        </> : <>
          <div className="lesson-heading"><span className="class-pill">{selectedClass}</span><h1>{selectedSubject}</h1><p>Search optional hai. Saare matching lectures neeche hain.</p></div>
          <label className="lecture-search"><Search size={20} /><input autoComplete="off" value={search} onChange={(event) => { setSearch(event.target.value); setSelectedLecture(null) }} placeholder="Lecture Search Karein..." aria-label="Lecture Search Karein" /></label>
          {loading && <div className="empty-state">Lectures load ho rahe hain...</div>}
          {!loading && search.trim() && visibleLectures.length === 0 && <div className="empty-state">Is naam ka lecture nahi mila.</div>}
          {!loading && !search.trim() && visibleLectures.length === 0 && <div className="empty-state">Is subject ke lectures abhi available nahi hain.</div>}
          {!loading && visibleLectures.map((lecture) => <button className="lesson-row search-result" key={lecture.id} onClick={() => setSelectedLecture(lecture)}><span className="lesson-play"><PlayCircle size={22} /></span><span><strong>{lecture.title}</strong><small>{lecture.subject?.title} · {lecture.class_name}</small></span><span className="row-arrow">›</span></button>)}
          {selectedLecture && <section className="selected-lecture"><div className="section-heading"><h2>{selectedLecture.title}</h2><button className="button button-outline" onClick={() => setSelectedLecture(null)}>Back to Lectures</button></div><p className="muted">{displayClassName(selectedLecture.class_name || selectedClass)} · {selectedLecture.subject?.title}</p>{videoUrl && <section className="video-section"><div className="section-heading"><h2><PlayCircle size={20} /> Lecture Video</h2></div>{embedUrl ? <iframe className="video-frame" src={embedUrl} title={selectedLecture.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /> : <a className="button button-gold" href={videoUrl} target="_blank" rel="noreferrer"><ExternalLink size={17} /> Video link kholein</a>}</section>}{pdfUrl && <section className="long-video-box"><div><span className="eyebrow">Study material</span><h2>PDF Lecture</h2><p>Is sabaq ka PDF dekhein ya download karein.</p></div><div className="long-actions"><a className="button button-gold" href={pdfUrl} target="_blank" rel="noreferrer"><FileText size={17} /> PDF Dekhein</a><a className="button button-outline" href={pdfUrl} target="_blank" rel="noreferrer" download><Download size={17} /> Download Karein</a></div></section>}{!videoUrl && !pdfUrl && <div className="video-missing">Lecture link jald add hoga.</div>}</section>}
        </>}
      </div>
    </Layout>
  )
}
