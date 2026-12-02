import { BookOpen, GraduationCap, Users } from 'lucide-react'
import Layout from '../components/Layout.jsx'

export default function Department({ onLock }) {
  return (
    <Layout active="/department">
      <header className="topbar"><span className="topbar-title">Department</span><button type="button" className="admin-lock-button" onClick={onLock}>Logout / Lock</button></header>
      <div className="admin-content">
        <div className="admin-welcome"><h1>Department</h1><p>Advance Innovator School · Staff Area</p></div>
        <section className="admin-panel"><h2><GraduationCap size={19} /> School Sections</h2><div className="admin-row"><span><Users size={17} /> Students & Classes</span><strong>View</strong></div><div className="admin-row"><span><BookOpen size={17} /> Lectures & Learning</span><strong>View</strong></div><div className="admin-row"><span><BookOpen size={17} /> Quizzes</span><strong>View</strong></div></section>
      </div>
    </Layout>
  )
}
