import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ClipboardCheck } from 'lucide-react'
import Layout from '../components/Layout.jsx'
import { isSupabaseConfigured, saveLectureProgress, saveProgress, supabase } from '../supabaseClient.js'

function optionsFor(question) {
  if (Array.isArray(question.options)) return question.options
  try { return JSON.parse(question.options || '[]') } catch { return [] }
}

export default function Quiz({ student }) {
  const [available, setAvailable] = useState([])
  const [selected, setSelected] = useState('')
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const load = async () => {
      if (!isSupabaseConfigured) return
      const [lectureResult, subjectResult] = await Promise.all([
        supabase.from('lectures').select('id,title,class_name').eq('class_name', student.class_name),
        supabase.from('subjects').select('id').eq('class_name', student.class_name),
      ])
      const classLectures = (lectureResult.data || []).map((item) => ({ ...item, target: `lecture:${item.id}` }))
      let oldLessons = []
      if (subjectResult.data?.length) {
        const { data } = await supabase.from('lessons').select('id,title,subject_id').in('subject_id', subjectResult.data.map((item) => item.id))
        oldLessons = (data || []).map((item) => ({ ...item, target: `lesson:${item.id}` }))
      }
      setAvailable([...classLectures, ...oldLessons])
    }
    load()
  }, [student.class_name])

  useEffect(() => {
    if (!selected || !isSupabaseConfigured) { setQuestions([]); return }
    const [type, id] = selected.split(':')
    const column = type === 'lecture' ? 'lecture_id' : 'lesson_id'
    supabase.from('quizzes').select('id,question,options,correct_answer').eq(column, id)
      .then(({ data }) => setQuestions(data || []))
  }, [selected])

  const submit = async () => {
    if (!questions.length) return
    setBusy(true)
    const score = Math.round(questions.filter((question) => String(answers[question.id]) === String(question.correct_answer)).length / questions.length * 100)
    setResult(score)
    const [type, id] = selected.split(':')
    const error = type === 'lecture'
      ? await saveLectureProgress(student.name, id, score)
      : await saveProgress(student.name, id, score)
    if (error) console.error('Progress save failed:', error)
    setBusy(false)
  }

  return <Layout active="/quiz"><header className="topbar"><Link to="/" className="back-link"><ArrowLeft size={20} /><span>Back</span></Link><span className="topbar-title">Quiz</span></header><div className="quiz-page"><div className="quiz-intro"><span className="large-icon"><ClipboardCheck size={27} /></span><h1>Apna Ilm Aazmayein</h1><p>{student.class_name} ke lecture se quiz select karein.</p></div><label className="select-label">Select a lecture<select value={selected} onChange={(event) => { setSelected(event.target.value); setAnswers({}); setResult(null) }}><option value="">Lecture select karein</option>{available.map((item) => <option key={item.target} value={item.target}>{item.title}</option>)}</select></label>{selected && questions.length === 0 && <div className="empty-state">Is lecture ka quiz abhi available nahi hai.</div>}{questions.map((question, index) => <div key={question.id} className="question-card"><strong>{index + 1}. {question.question}</strong><div className="answer-options">{optionsFor(question).map((option, optionIndex) => <label key={optionIndex}><input type="radio" name={question.id} checked={String(answers[question.id]) === String(option)} onChange={() => setAnswers({ ...answers, [question.id]: option })} />{option}</label>)}</div></div>)}{questions.length > 0 && <button disabled={busy} onClick={submit} className="button button-gold">{busy ? 'Saving...' : 'Quiz Submit Karein'}</button>}{result !== null && <div className="result-banner">Aap ka score: <strong>{result}%</strong></div>}{!available.length && <p className="empty-state">Is class ke lectures ya quizzes jald add honge.</p>}</div></Layout>
}
