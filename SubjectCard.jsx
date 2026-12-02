import { BookOpen, ChevronRight } from 'lucide-react'

export default function SubjectCard({ subject, count = 0, completed = 0, onClick }) {
  const title = subject?.title || subject?.name || 'Subject'
  const color = subject?.color || '#0F2A5C'
  const progress = count ? Math.min(100, Math.round((completed / count) * 100)) : 0
  return <button onClick={onClick} className="subject-card" style={{ '--subject-color': color }}>
    <span className="subject-icon">{subject?.icon || <BookOpen size={21} />}</span>
    <span className="subject-info"><span className="subject-title">{title}</span><span className="subject-meta">{count} lessons · {progress}% complete</span><span className="progress-track"><span style={{ width: `${progress}%` }} /></span></span>
    <ChevronRight size={18} className="subject-arrow" />
  </button>
}
