import { useNavigate } from 'react-router-dom'
import { ArrowRight, GraduationCap } from 'lucide-react'
import { CLASS_OPTIONS } from '../supabaseClient.js'

export default function ClassPicker({ onSelect }) {
  const navigate = useNavigate()
  const selectClass = onSelect || ((className) => navigate(`/lessons?class=${encodeURIComponent(className)}`))

  return <div className="class-choice-grid">{CLASS_OPTIONS.map((item, index) => <button className="class-choice-card" key={item.label} onClick={() => selectClass(item.label)}><span className="class-choice-icon"><GraduationCap size={21} /></span><span className="class-choice-name">{item.label}</span><ArrowRight size={18} className="class-choice-arrow" /><span className="class-choice-number">{String(index + 1).padStart(2, '0')}</span></button>)}</div>
}
