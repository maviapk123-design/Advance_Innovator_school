import { createClient } from '@supabase/supabase-js'

// supabase-js expects the project URL, so remove /rest/v1 if it was supplied.
const configuredUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseUrl = configuredUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '')
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

export const CLASS_OPTIONS = [
  { label: 'Nursery', value: 'Nursery', dbNames: ['Nursery'] },
  { label: 'KG', value: 'KG', dbNames: ['KG'] },
  { label: 'Class 1', value: 'Class 1', dbNames: ['Class 1'] },
  { label: 'Class 2', value: 'Class 2', dbNames: ['Class 2'] },
  { label: 'Class 3', value: 'Class 3', dbNames: ['Class 3'] },
  { label: 'Class 4', value: 'Class 4', dbNames: ['Class 4'] },
  { label: 'Class 5', value: 'Class 5', dbNames: ['Class 5'] },
  { label: 'Class 6', value: 'Class 6', dbNames: ['Class 6'] },
  { label: 'Class 7', value: 'Class 7', dbNames: ['Class 7'] },
  { label: 'Class 8', value: 'Class 8', dbNames: ['Class 8'] },
  { label: 'General', value: 'General Class', dbNames: ['General', 'General Class'] },
  { label: 'English Daily', value: 'English General Class', dbNames: ['English Daily', 'English General Class'] },
]

export const CLASSES = CLASS_OPTIONS.map((item) => item.value)

export const STANDARD_SUBJECTS = [
  'Urdu',
  'English',
  'Mathematics',
  'Science',
  'Islamiat',
  'Computer',
  'General Knowledge',
]

export function subjectsForClass(className) {
  const selectedClass = CLASS_OPTIONS.find((item) => item.label === className || item.value === className)
  if (selectedClass?.label === 'General') return ['General Knowledge']
  if (selectedClass?.label === 'English Daily') return ['English']
  return STANDARD_SUBJECTS
}

export function classDatabaseNames(className) {
  const selectedClass = CLASS_OPTIONS.find((item) => item.label === className || item.value === className)
  return selectedClass?.dbNames || [className]
}

export function displayClassName(className) {
  const selectedClass = CLASS_OPTIONS.find((item) => item.value === className || item.dbNames.includes(className))
  return selectedClass?.label || className
}

export function lectureSubjectName(lecture) {
  const value = lecture?.subject_name ?? lecture?.subject
  if (typeof value === 'string') return value.trim()
  return String(value?.title ?? value?.name ?? '').trim()
}

export function lectureMatchesScope(lecture, className, subjectName) {
  const sameSubject = lectureSubjectName(lecture).toLocaleLowerCase() === subjectName.trim().toLocaleLowerCase()
  if (!sameSubject) return false
  const selectedClass = CLASS_OPTIONS.find((item) => item.label === className || item.value === className)
  const isSpecialClass = selectedClass?.label === 'General' || selectedClass?.label === 'English Daily'
  const isGlobalSubject = ['English', 'General Knowledge'].some((name) => name.toLocaleLowerCase() === subjectName.trim().toLocaleLowerCase())
  const classMatches = classDatabaseNames(className).some((name) => name.toLocaleLowerCase() === String(lecture?.class_name ?? '').trim().toLocaleLowerCase())
  return isGlobalSubject && !isSpecialClass ? true : classMatches
}

async function queryLecturesBySubject(subjectName, className, classRestricted) {
  const run = (column) => {
    let query = supabase.from('lectures').select('*').eq(column, subjectName)
    if (classRestricted) query = query.in('class_name', classDatabaseNames(className))
    return query
  }
  let result = await run('subject_name')
  if (result.error) result = await run('subject')
  if (result.error) throw result.error
  return result.data || []
}

export async function loadLecturesForClass(className) {
  const selectedClass = CLASS_OPTIONS.find((item) => item.label === className || item.value === className)
  const isSpecialClass = selectedClass?.label === 'General' || selectedClass?.label === 'English Daily'
  const { data: classRows, error: classError } = await supabase
    .from('lectures')
    .select('*')
    .in('class_name', classDatabaseNames(className))

  if (classError) throw classError
  if (isSpecialClass) return classRows || []

  const globalSubjects = ['English', 'General Knowledge']
  let globalResult = await supabase.from('lectures').select('*').in('subject_name', globalSubjects)
  if (globalResult.error) globalResult = await supabase.from('lectures').select('*').in('subject', globalSubjects)
  if (globalResult.error) throw globalResult.error
  return [...new Map([...(classRows || []), ...(globalResult.data || [])].map((row) => [String(row.id), row])).values()]
}

export async function loadLecturesForSubject(className, subjectName) {
  const selectedClass = CLASS_OPTIONS.find((item) => item.label === className || item.value === className)
  const isSpecialClass = selectedClass?.label === 'General' || selectedClass?.label === 'English Daily'
  const isGlobalSubject = ['English', 'General Knowledge'].includes(subjectName)
  const classRestricted = isSpecialClass || !isGlobalSubject
  return queryLecturesBySubject(subjectName, className, classRestricted)
}

export async function saveProgress(studentName, lessonId, score) {
  const { data: existing, error: lookupError } = await supabase
    .from('progress')
    .select('id')
    .eq('student_name', studentName)
    .eq('lesson_id', lessonId)
    .maybeSingle()

  if (lookupError) return lookupError

  const progressRow = {
    student_name: studentName,
    lesson_id: lessonId,
    is_completed: true,
    score,
  }

  const result = existing
    ? await supabase.from('progress').update(progressRow).eq('id', existing.id)
    : await supabase.from('progress').insert(progressRow)

  return result.error
}

export async function saveLectureProgress(studentName, lectureId, score) {
  const { data: existing, error: lookupError } = await supabase
    .from('progress')
    .select('id')
    .eq('student_name', studentName)
    .eq('lecture_id', lectureId)
    .maybeSingle()

  if (lookupError) return lookupError

  const progressRow = {
    student_name: studentName,
    lesson_id: null,
    lecture_id: lectureId,
    is_completed: true,
    score,
  }

  const result = existing
    ? await supabase.from('progress').update(progressRow).eq('id', existing.id)
    : await supabase.from('progress').insert(progressRow)

  return result.error
}

export const DEMO_LESSONS = [
  {
    id: 'demo-class-5',
    class_name: 'Class 5',
    subject_name: 'Science',
    title: 'Plants and Their Life',
    video_url: '',
    pdf_url: '',
    short_video_url: '',
    long_video_url: '',
    video_type: 'youtube',
    description_urdu: 'Pauday apni ghiza kaise banatay hain? Is sabaq mein seekhein.',
    teacher_name: 'Science Teacher',
    is_female_teacher: false,
    subject: {
      title: 'Science',
      icon: 'Science',
      color: '#16A34A',
    },
  },
  {
    id: 'demo-general',
    class_name: 'General Class',
    subject_name: 'General Knowledge',
    title: 'General Knowledge',
    video_url: '',
    pdf_url: '',
    short_video_url: '',
    long_video_url: '',
    video_type: 'youtube',
    description_urdu: 'Adab, izzat aur narmi achay akhlaq ka hissa hain.',
    teacher_name: 'Class Teacher',
    is_female_teacher: false,
    subject: {
      title: 'General Knowledge',
      icon: 'General Knowledge',
      color: '#16A34A',
    },
  },
]

export function youtubeEmbedUrl(url) {
  if (!url) return ''

  try {
    const parsedUrl = new URL(url)
    let videoId = parsedUrl.searchParams.get('v')

    if (!videoId && parsedUrl.hostname === 'youtu.be') {
      videoId = parsedUrl.pathname.slice(1)
    }

    if (!videoId && parsedUrl.pathname.includes('/embed/')) {
      videoId = parsedUrl.pathname.split('/embed/')[1].split('/')[0]
    }

    return videoId
      ? `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`
      : ''
  } catch {
    return ''
  }
}
