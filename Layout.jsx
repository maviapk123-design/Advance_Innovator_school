import { BookOpen, Home as HomeIcon, UserRound, ClipboardCheck, Shield, Building2 } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useSecurity } from './SecurityContext.jsx'

const links = [{ to: '/', label: 'Home', icon: HomeIcon }, { to: '/lessons', label: 'Lectures', icon: BookOpen }, { to: '/quiz', label: 'Quiz', icon: ClipboardCheck }, { to: '/profile', label: 'Profile', icon: UserRound }, { to: '/admin', label: 'Admin', icon: Shield }, { to: '/department', label: 'Department', icon: Building2 }]
export default function Layout({ children, active }) {
  const location = useLocation()
  const security = useSecurity()
  return <div className="app-shell"><main className="page-content">{children}</main><nav className="bottom-nav" aria-label="Main navigation">{links.map(({ to, label, icon: Icon }) => <Link key={to} to={to} onClick={(event) => { if ((to === '/admin' || to === '/department') && security?.requestAccess) { event.preventDefault(); security.requestAccess(to) } }} className={(active || location.pathname) === to || (to === '/lessons' && location.pathname.startsWith('/lessons/')) ? 'nav-link active' : 'nav-link'}><Icon size={20} strokeWidth={2} /><span>{label}</span></Link>)}</nav></div>
}
