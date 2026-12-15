import { useMemo, useState } from 'react'
import {
  ArrowLeftRight, ArrowRight, Bell, BookOpen, Check, CheckCircle2,
  ChevronDown, ChevronRight, CircleHelp, Compass, GraduationCap, Handshake, Heart,
  Lightbulb, LoaderCircle, Menu, Plus, Search, Send, Sparkles,
  Target, UserRound, Users, X, XCircle,
} from 'lucide-react'
import { categories, findReciprocalMatches, getSkillCategory, getReciprocalMatch, normalizeSkill } from './services/matching'
import { generateIcebreaker, generateMatchInsight } from './services/ai'
import { loadCurrentUserId, loadRequests, loadStudents, saveCurrentUserId, saveRequests, saveStudents } from './services/storage'

const navItems = [
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'marketplace', label: 'Marketplace', icon: Users },
  { id: 'matches', label: 'Your matches', icon: Heart },
  { id: 'exchanges', label: 'Exchanges', icon: ArrowLeftRight },
  { id: 'profile', label: 'My profile', icon: UserRound },
]

const blankStudent = () => ({
  id: `student-${Date.now()}`,
  name: '',
  email: '',
  university: '',
  department: '',
  semester: '',
  bio: '',
  offers: [],
  wants: [],
  color: 'blue',
})

const avatarColors = {
  violet: 'bg-violet-100 text-violet-700', blue: 'bg-blue-100 text-blue-700',
  rose: 'bg-rose-100 text-rose-700', amber: 'bg-amber-100 text-amber-700',
  cyan: 'bg-cyan-100 text-cyan-700', green: 'bg-emerald-100 text-emerald-700',
  pink: 'bg-pink-100 text-pink-700', indigo: 'bg-indigo-100 text-indigo-700',
  teal: 'bg-teal-100 text-teal-700', orange: 'bg-orange-100 text-orange-700',
}

function Avatar({ student, size = 'md' }) {
  const initials = (student?.name || '?').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const dimensions = size === 'lg' ? 'h-14 w-14 text-lg' : size === 'sm' ? 'h-9 w-9 text-xs' : 'h-11 w-11 text-sm'
  return <div className={`student-avatar flex shrink-0 items-center justify-center rounded-2xl font-bold ${dimensions} ${avatarColors[student?.color] || avatarColors.blue}`}>{initials}</div>
}

function SkillTag({ children, tone = 'blue' }) {
  const styles = {
    blue: 'bg-pastel-sky text-blue-700 ring-blue-100',
    purple: 'bg-pastel-lavender text-violet-700 ring-violet-100',
    green: 'bg-pastel-mint text-emerald-700 ring-emerald-100',
    orange: 'bg-pastel-coral text-orange-700 ring-orange-100',
    yellow: 'bg-pastel-yellow text-amber-700 ring-amber-100',
    mauve: 'bg-pastel-mauve text-fuchsia-700 ring-fuchsia-100',
    gray: 'bg-slate-100 text-slate-600 ring-slate-200',
  }
  return <span className={`skill-pill inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[tone] || styles.blue}`}>{children}</span>
}

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1.5 text-xs font-bold uppercase tracking-[.16em] text-blue-600">{eyebrow}</p>}
        <h1 className="display-font text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  )
}

function EmptyState({ icon: Icon = BookOpen, title, text, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Icon size={22} /></div>
      <h3 className="font-bold text-slate-800">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-6 text-slate-500">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

function App() {
  const [students, setStudents] = useState(loadStudents)
  const [requests, setRequests] = useState(loadRequests)
  const [currentUserId, setCurrentUserId] = useState(() => loadCurrentUserId(loadStudents()))
  const [page, setPage] = useState('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All categories')
  const [profileDraft, setProfileDraft] = useState(null)
  const [isCreatingProfile, setIsCreatingProfile] = useState(false)
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')
  const [toastTimer, setToastTimer] = useState(null)
  const [aiLoading, setAiLoading] = useState('')
  const [insights, setInsights] = useState({})

  const me = students.find((student) => student.id === currentUserId) || students[0]
  const others = students.filter((student) => student.id !== me?.id)
  const matches = useMemo(() => findReciprocalMatches(me, students), [me, students])
  const incoming = requests.filter((request) => request.toId === me?.id && request.status === 'pending')
  const outgoing = requests.filter((request) => request.fromId === me?.id && request.status === 'pending')
  const accepted = requests.filter((request) => (request.fromId === me?.id || request.toId === me?.id) && request.status === 'accepted')
  const completed = requests.filter((request) => (request.fromId === me?.id || request.toId === me?.id) && request.status === 'completed')

  const notify = (message) => {
    setToast(message)
    if (toastTimer) clearTimeout(toastTimer)
    setToastTimer(setTimeout(() => setToast(''), 3000))
  }

  const persistRequests = (next) => {
    saveRequests(next)
    setRequests(next)
  }

  const switchUser = (id) => {
    setCurrentUserId(id)
    saveCurrentUserId(id)
    setProfileDraft(null)
    setIsCreatingProfile(false)
    setPage('overview')
    setMobileNavOpen(false)
  }

  const startNewProfile = () => {
    setProfileDraft(blankStudent())
    setIsCreatingProfile(true)
    setPage('profile')
    setMobileNavOpen(false)
  }

  const saveProfile = () => {
    const draft = { ...profileDraft, name: profileDraft.name.trim(), email: profileDraft.email.trim(), university: profileDraft.university.trim(), department: profileDraft.department.trim(), semester: profileDraft.semester.trim(), bio: profileDraft.bio.trim() }
    if (!draft.name || !draft.university || !draft.department || !draft.semester || !draft.bio) {
      notify('Please complete your name, university, department, semester, and bio.')
      return
    }
    let updated
    if (isCreatingProfile) {
      updated = [...students, draft]
      setCurrentUserId(draft.id)
      saveCurrentUserId(draft.id)
      setIsCreatingProfile(false)
    } else {
      updated = students.map((student) => student.id === draft.id ? draft : student)
    }
    saveStudents(updated)
    setStudents(updated)
    setProfileDraft(null)
    notify(isCreatingProfile ? 'Your student profile is ready!' : 'Profile updated successfully.')
  }

  const addSkill = (kind, rawValue) => {
    const values = rawValue.split(',').map((skill) => skill.trim()).filter(Boolean)
    if (!values.length) return
    setProfileDraft((draft) => {
      const base = draft || me
      const current = base[kind] || []
      const additions = values.filter((skill) => !current.some((item) => normalizeSkill(item) === normalizeSkill(skill)))
      return { ...base, [kind]: [...current, ...additions] }
    })
  }

  const removeSkill = (kind, skillToRemove) => {
    setProfileDraft((draft) => {
      const base = draft || me
      return { ...base, [kind]: base[kind].filter((skill) => skill !== skillToRemove) }
    })
  }

  const viewStudent = (student) => setModal({ type: 'student', student })
  const openRequest = (student) => setModal({ type: 'request', student, skillFrom: me.offers?.[0] || '', skillTo: student.offers?.[0] || '', message: '', aiGenerated: false })

  const sendRequest = () => {
    if (!modal?.student || modal.student.id === me.id) {
      notify('You cannot request an exchange with yourself.')
      return
    }
    if (!modal.skillFrom || !modal.skillTo) {
      notify('Choose one skill each to exchange.')
      return
    }
    const nextRequest = {
      id: `request-${Date.now()}`,
      fromId: me.id,
      toId: modal.student.id,
      skillFrom: modal.skillFrom,
      skillTo: modal.skillTo,
      message: modal.message.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    }
    const pairSkills = (request) => {
      const sorted = [request.fromId, request.toId].sort()
      const skillsByUser = new Map([[request.fromId, normalizeSkill(request.skillFrom)], [request.toId, normalizeSkill(request.skillTo)]])
      return `${sorted[0]}|${skillsByUser.get(sorted[0])}|${sorted[1]}|${skillsByUser.get(sorted[1])}`
    }
    const duplicate = requests.some((request) => request.status === 'pending' && pairSkills(request) === pairSkills(nextRequest))
    if (duplicate) {
      notify('A matching request is already pending for these skills.')
      return
    }
    persistRequests([...requests, nextRequest])
    setModal(null)
    notify(`Exchange request sent to ${modal.student.name}.`)
  }

  const updateRequestStatus = (requestId, status) => {
    const request = requests.find((entry) => entry.id === requestId)
    if (!request || request.toId !== me.id || request.status !== 'pending') return
    persistRequests(requests.map((entry) => entry.id === requestId ? { ...entry, status } : entry))
    notify(status === 'accepted' ? 'Exchange accepted! Partner contact details are now available.' : 'Exchange request declined.')
  }

  const markCompleted = (requestId) => {
    const request = requests.find((entry) => entry.id === requestId)
    if (!request || request.status !== 'accepted' || (request.fromId !== me.id && request.toId !== me.id)) return
    persistRequests(requests.map((entry) => entry.id === requestId ? { ...entry, status: 'completed', completedAt: new Date().toISOString() } : entry))
    notify('Exchange marked as completed. Nice work!')
  }

  const generateInsight = async (student, match) => {
    setAiLoading(`insight-${student.id}`)
    try {
      const text = await generateMatchInsight(me, student, match)
      setInsights((current) => ({ ...current, [student.id]: text }))
    } finally {
      setAiLoading('')
    }
  }

  const generateMessage = async () => {
    const { student, skillFrom, skillTo } = modal
    setAiLoading('message')
    try {
      const message = await generateIcebreaker(me, student, skillTo, skillFrom)
      setModal((current) => current ? { ...current, message, aiGenerated: true } : current)
    } finally {
      setAiLoading('')
    }
  }

  const filteredStudents = others.filter((student) => {
    const skills = [...(student.offers || []), ...(student.wants || [])]
    const matchesQuery = !query.trim() || [student.name, student.university, ...skills].some((value) => value.toLowerCase().includes(query.trim().toLowerCase()))
    const matchesCategory = category === 'All categories' || skills.some((skill) => getSkillCategory(skill) === category)
    return matchesQuery && matchesCategory
  })

  const pageTitle = navItems.find((item) => item.id === page)?.label || 'Overview'

  return (
    <div className="app-shell flex text-slate-800">
      <aside className={`sidebar fixed inset-y-0 left-0 z-30 flex flex-col overflow-y-auto border-r border-slate-200/80 bg-white/90 px-5 py-6 shadow-soft backdrop-blur-xl transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-1">
          <button className="flex items-center gap-2.5" onClick={() => { setPage('overview'); setMobileNavOpen(false) }} aria-label="SkillSwap home">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-violet-200"><ArrowLeftRight size={21} strokeWidth={2.5} /></span>
            <span className="display-font text-lg font-extrabold tracking-tight text-slate-900">Skill<span className="text-blue-600">Swap</span></span>
          </button>
          <button className="rounded-lg p-2 text-slate-500 lg:hidden" onClick={() => setMobileNavOpen(false)} aria-label="Close menu"><X size={19} /></button>
        </div>

        <div className="mt-9">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">Workspace</p>
          <nav className="space-y-1">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => { setPage(id); setProfileDraft(null); setMobileNavOpen(false) }} className={`nav-item flex w-full items-center gap-3 rounded-full px-3.5 py-3 text-left text-sm font-semibold ${page === id ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-violet-200' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}>
                <Icon size={18} strokeWidth={page === id ? 2.4 : 1.9} />
                <span>{label}</span>
                {id === 'exchanges' && incoming.length > 0 && <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">{incoming.length}</span>}
              </button>
            ))}
          </nav>
        </div>

        <div className="mt-8 rounded-3xl border border-violet-100 bg-gradient-to-br from-pastel-sky to-pastel-lavender p-4">
          <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm"><Sparkles size={16} /></div>
          <p className="text-sm font-bold text-slate-800">Learn by sharing</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">The best way to learn is together. Find your next skill partner.</p>
          <button onClick={() => setPage('matches')} className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900">Explore matches <ArrowRight size={13} /></button>
        </div>

        <div className="mt-auto border-t border-slate-100 pt-4">
          <button onClick={startNewProfile} className="flex w-full items-center justify-center gap-2 rounded-full border border-dashed border-blue-200 py-2.5 text-xs font-bold text-blue-700 transition hover:border-blue-400 hover:bg-blue-50"><Plus size={14} /> Create student profile</button>
          <div className="mt-4 flex items-center justify-between px-1 text-[11px] text-slate-400"><span>Made for campus, with care</span><CircleHelp size={14} /></div>
        </div>
      </aside>

      {mobileNavOpen && <button className="modal-backdrop fixed inset-0 z-20 lg:hidden" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <main className="main-content min-w-0 flex-1 px-4 pb-10 pt-4 sm:px-7 sm:pt-6 lg:mx-auto lg:px-10 lg:pt-8">
        <header className="mb-7 flex items-center justify-between gap-3 rounded-3xl border border-white/80 bg-white/75 px-4 py-3 shadow-soft backdrop-blur-xl sm:px-5">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileNavOpen(true)} className="rounded-2xl border border-slate-200 bg-white p-2.5 text-slate-600 lg:hidden" aria-label="Open menu"><Menu size={19} /></button>
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400"><span>Workspace</span><ChevronRight size={12} /><span className="text-slate-600">{pageTitle}</span></div>
              <p className="mt-1 text-sm font-semibold text-slate-700">Good to see you, {me?.name?.startsWith('Student ') ? me.name : me?.name?.split(' ')[0] || 'there'} <span aria-hidden="true">✦</span></p>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button onClick={() => { setPage('exchanges'); setMobileNavOpen(false) }} className="relative rounded-2xl border border-slate-200 bg-white p-2.5 text-slate-500 transition hover:border-blue-200 hover:text-blue-600" aria-label="View requests">
              <Bell size={18} />{incoming.length > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />}
            </button>
            <label htmlFor="account-switcher" className="flex min-w-0 items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 pr-3 shadow-sm sm:gap-2.5">
              <Avatar student={me} size="sm" />
              <select id="account-switcher" value={currentUserId} onChange={(event) => switchUser(event.target.value)} className="w-24 min-w-0 appearance-none bg-transparent text-xs font-bold text-slate-700 outline-none sm:w-36" aria-label="Switch account">
                {students.map((student) => <option key={student.id} value={student.id}>{student.name || 'New student'}</option>)}
              </select>
              <ChevronDown size={14} className="hidden shrink-0 text-slate-400 sm:block" />
            </label>
          </div>
        </header>

        {page === 'overview' && <Overview me={me} matches={matches} students={others} requests={{ incoming, outgoing, accepted, completed }} insights={insights} aiLoading={aiLoading} onInsight={generateInsight} onNavigate={setPage} onView={viewStudent} onRequest={openRequest} onNewProfile={startNewProfile} />}
        {page === 'marketplace' && <Marketplace students={filteredStudents} query={query} setQuery={setQuery} category={category} setCategory={setCategory} onView={viewStudent} onRequest={openRequest} />}
        {page === 'matches' && <Matches matches={matches} insights={insights} aiLoading={aiLoading} onInsight={generateInsight} onRequest={openRequest} />}
        {page === 'exchanges' && <Exchanges me={me} students={students} incoming={incoming} outgoing={outgoing} accepted={accepted} completed={completed} onStatus={updateRequestStatus} onComplete={markCompleted} />}
        {page === 'profile' && <ProfileEditor key={profileDraft?.id || me.id} student={profileDraft || me} isCreating={isCreatingProfile} onChange={setProfileDraft} onSave={saveProfile} onAddSkill={addSkill} onRemoveSkill={removeSkill} />}
      </main>

      {modal && <Modal onClose={() => setModal(null)}>
        {modal.type === 'student' && <StudentModal student={modal.student} currentUser={me} onRequest={() => openRequest(modal.student)} onClose={() => setModal(null)} />}
        {modal.type === 'request' && <RequestModal modal={modal} setModal={setModal} currentUser={me} onSend={sendRequest} onGenerate={generateMessage} aiLoading={aiLoading === 'message'} />}
      </Modal>}
      {toast && <div role="status" className="toast-in fixed bottom-5 right-5 z-50 flex max-w-[calc(100vw-2.5rem)] items-center gap-2.5 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl"><CheckCircle2 size={18} className="shrink-0 text-emerald-400" />{toast}</div>}
    </div>
  )
}

function Overview({ me, matches, students, requests, insights, aiLoading, onInsight, onNavigate, onView, onRequest, onNewProfile }) {
  const stats = [
    { label: 'Potential matches', value: matches.length, icon: Heart, color: 'text-violet-600 bg-violet-50' },
    { label: 'Pending requests', value: requests.incoming.length + requests.outgoing.length, icon: Send, color: 'text-blue-600 bg-blue-50' },
    { label: 'Active exchanges', value: requests.accepted.length, icon: ArrowLeftRight, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Completed', value: requests.completed.length, icon: CheckCircle2, color: 'text-amber-600 bg-amber-50' },
  ]
  const statusCounts = [
    { label: 'Pending', value: requests.incoming.length + requests.outgoing.length, color: 'bg-blue-500' },
    { label: 'Accepted', value: requests.accepted.length, color: 'bg-emerald-400' },
    { label: 'Completed', value: requests.completed.length, color: 'bg-violet-500' },
  ]
  const statusTotal = statusCounts.reduce((total, status) => total + status.value, 0)
  const floatingSkills = students.slice(0, 3)
    .map((student, index) => ({ student, skill: student.offers?.[0], tone: ['bg-pastel-mint', 'bg-pastel-yellow', 'bg-pastel-lavender'][index] }))
    .filter(({ skill }) => skill)
  return (
    <>
      <section className="relative mb-7 overflow-hidden rounded-3xl border border-white bg-white p-6 text-slate-900 shadow-soft ring-1 ring-violet-100/70 sm:p-8 lg:min-h-[330px] lg:p-10">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border-[42px] border-violet-100/70" />
        <div className="absolute bottom-[-110px] right-[26%] h-64 w-64 rounded-full bg-blue-200/35 blur-3xl" />
        <div className="relative z-10 max-w-2xl lg:max-w-[58%]">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-pastel-lavender px-3 py-1.5 text-xs font-semibold text-violet-700"><Sparkles size={14} /> Your campus, connected</div>
          <h1 className="display-font text-3xl font-extrabold leading-[1.13] tracking-tight sm:text-4xl lg:text-5xl">Trade Skills,<br className="sm:hidden" /> <span className="gradient-text">Not Money.</span></h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-slate-500 sm:text-base">Share what you know, discover what you love, and find your people along the way.</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <button onClick={() => onNavigate('marketplace')} className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700">Explore skills <ArrowRight size={16} /></button>
            <button onClick={() => onNavigate('matches')} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-violet-200 hover:bg-violet-50">See my matches</button>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-4 gap-y-2 text-[10px] font-semibold text-slate-500 sm:gap-x-5 sm:text-xs">
            {['100% Free', 'Verified Students', 'Real Skill Matches', 'No Payments'].map((badge) => <span key={badge} className="inline-flex items-center gap-1.5"><CheckCircle2 size={13} className="text-emerald-500" />{badge}</span>)}
          </div>
        </div>
        <div className="relative mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:absolute lg:bottom-8 lg:right-8 lg:mt-0 lg:w-[34%] lg:grid-cols-2">
          {floatingSkills.map(({ student, skill, tone }, index) => <div key={student.id} className={`flex min-w-0 items-center gap-2.5 rounded-2xl ${tone} p-3 text-slate-800 shadow-lg ${index === 2 ? 'col-span-2 sm:col-span-1 lg:col-span-2 lg:ml-8' : ''}`}>
            <Avatar student={student} size="sm" />
            <div className="min-w-0"><p className="truncate text-[10px] font-semibold text-slate-500">{student.name}</p><p className="truncate text-xs font-extrabold sm:text-sm">{skill}</p></div>
          </div>)}
        </div>
      </section>

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, color }) => <div key={label} className="card-hover soft-shadow rounded-3xl border border-slate-100 bg-white p-4 sm:p-5"><div className="flex items-center justify-between"><span className={`flex h-10 w-10 items-center justify-center rounded-2xl ${color}`}><Icon size={19} /></span><span className="hidden text-[10px] font-semibold uppercase tracking-wide text-slate-400 sm:inline">Your activity</span></div><p className="display-font mt-4 text-3xl font-extrabold text-slate-900 sm:text-4xl">{value}</p><p className="mt-1 text-xs font-semibold text-slate-500 sm:text-sm">{label}</p></div>)}
      </div>

      <section className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-[1.05fr_.95fr]">
        <div className="soft-shadow rounded-3xl border border-slate-100 bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3"><div><p className="mb-1 text-[10px] font-bold uppercase tracking-[.15em] text-blue-600">Your activity</p><h2 className="display-font text-xl font-extrabold text-slate-900">Exchange progress</h2></div><span className="rounded-full bg-pastel-lavender px-3 py-1 text-[10px] font-bold text-violet-700">{statusTotal} total</span></div>
          <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
            {statusCounts.map((status) => <span key={status.label} className={`${status.color} transition-all duration-500`} style={{ width: `${statusTotal ? (status.value / statusTotal) * 100 : 0}%` }} />)}
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {statusCounts.map((status) => <div key={status.label} className="min-w-0"><div className="flex items-center gap-1.5"><span className={`h-2 w-2 shrink-0 rounded-full ${status.color}`} /><span className="truncate text-[10px] font-semibold text-slate-500 sm:text-xs">{status.label}</span></div><p className="display-font mt-1.5 pl-3.5 text-xl font-extrabold text-slate-900">{status.value}</p></div>)}
          </div>
        </div>
        {matches.length ? <article className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5b4dff] to-[#7c3aed] p-5 text-white shadow-lg shadow-violet-200/60 sm:p-6">
          <div className="absolute -right-10 -top-12 h-36 w-36 rounded-full border-[22px] border-white/10" />
          <div className="relative flex items-start justify-between gap-3">
            <div><p className="mb-1 text-[10px] font-bold uppercase tracking-[.16em] text-violet-100">Top recommended match</p><h2 className="display-font text-xl font-extrabold">{matches[0].student.name}</h2><p className="mt-1 line-clamp-1 text-xs text-violet-100">{matches[0].student.university}</p></div>
            <div className="shrink-0 rounded-2xl bg-white/15 px-3 py-2 text-center ring-1 ring-white/20"><p className="display-font text-2xl font-extrabold">{matches[0].match.score}%</p><p className="text-[9px] font-bold uppercase tracking-wide text-violet-100">match</p></div>
          </div>
          <div className="relative my-5 rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-violet-100">A fair exchange</p>
            <div className="flex flex-wrap items-center gap-2"><SkillTag tone="yellow">{matches[0].match.youCanTeach[0]}</SkillTag><ArrowLeftRight size={15} className="text-white/80" /><SkillTag tone="mint">{matches[0].match.theyCanTeach[0]}</SkillTag></div>
          </div>
          <button onClick={() => onRequest(matches[0].student)} className="relative inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-violet-800 transition hover:bg-violet-50">Connect with {matches[0].student.name.split(' ')[0]} <ArrowRight size={14} /></button>
        </article> : <div className="flex items-center rounded-3xl border border-slate-100 bg-white p-5 shadow-soft"><EmptyState icon={Target} title="Let's find your first skill match" text="Add skills you want to learn and offer to find a student with a reciprocal match." action={<button onClick={onNewProfile} className="rounded-full bg-blue-600 px-4 py-2 text-sm font-bold text-white">Complete my profile</button>} /></div>}
      </section>

      {matches.length > 1 && <section className="mb-8">
        <div className="mb-4 flex items-end justify-between gap-3"><div><p className="mb-1 text-xs font-bold uppercase tracking-[.15em] text-blue-600">A great place to start</p><h2 className="display-font text-xl font-extrabold text-slate-900">More matches for you</h2></div><button onClick={() => onNavigate('matches')} className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900">All matches <ArrowRight size={14} /></button></div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">{matches.slice(1, 3).map(({ student, match }) => <MatchCard key={student.id} student={student} match={match} compact insights={insights} aiLoading={aiLoading} onInsight={onInsight} onRequest={() => onRequest(student)} />)}</div>
      </section>}

      <section>
        <div className="mb-4 flex items-end justify-between gap-3"><div><p className="mb-1 text-xs font-bold uppercase tracking-[.15em] text-blue-600">Meet your community</p><h2 className="display-font text-xl font-extrabold text-slate-900">New around campus</h2></div><button onClick={() => onNavigate('marketplace')} className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900">Explore all <ArrowRight size={14} /></button></div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{students.slice(0, 3).map((student) => <StudentCard key={student.id} student={student} onView={() => onView(student)} onRequest={() => onView(student)} />)}</div>
      </section>
    </>
  )
}

function StudentCard({ student, onView, onRequest, onSwap }) {
  return (
    <article className="card-hover soft-shadow rounded-3xl border border-slate-100 bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3"><Avatar student={student} /><div className="min-w-0 flex-1"><h3 className="truncate font-bold text-slate-900">{student.name}</h3><p className="mt-0.5 truncate text-xs text-slate-500">{student.department} · {student.semester}</p></div><button onClick={onView} aria-label={`View ${student.name}'s profile`} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-blue-600"><ChevronRight size={18} /></button></div>
      <p className="mt-3 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">{student.bio}</p>
      <div className="mt-4"><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Offers</p><div className="flex flex-wrap gap-1.5">{student.offers.slice(0, 3).map((skill) => <SkillTag key={skill}>{skill}</SkillTag>)}</div></div>
      <div className="mt-3"><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Wants</p><div className="flex flex-wrap gap-1.5">{student.wants.slice(0, 3).map((skill) => <SkillTag key={skill} tone="orange">{skill}</SkillTag>)}</div></div>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <button onClick={onRequest} className="flex flex-1 items-center justify-center gap-2 rounded-full border border-slate-200 py-2.5 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700">View Profile</button>
        {onSwap && <button onClick={onSwap} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-blue-600 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"><ArrowLeftRight size={14} /> Request Swap</button>}
      </div>
    </article>
  )
}

function Marketplace({ students, query, setQuery, category, setCategory, onView, onRequest }) {
  return (
    <>
      <SectionHeading eyebrow="Find your people" title="Skill marketplace" description="Explore students who are ready to teach what they know and learn something new from you." />
      <div className="sticky top-3 z-10 mb-5 rounded-3xl border border-white/80 bg-white/90 p-3 shadow-soft backdrop-blur-xl sm:p-4">
        <label className="flex w-full items-center gap-3 rounded-full border border-slate-100 bg-slate-50/80 px-5 py-3.5"><Search size={18} className="shrink-0 text-violet-500" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search students or skills..." className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" /></label>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by skill category">
          {['All categories', ...categories].map((item) => <button key={item} type="button" onClick={() => setCategory(item)} aria-pressed={category === item} className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${category === item ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-violet-200' : 'border border-slate-200 bg-white text-slate-600 hover:border-violet-200 hover:text-violet-700'}`}>{item}</button>)}
        </div>
      </div>
      <div className="mb-4 flex items-center justify-between"><p className="text-sm font-semibold text-slate-700">{students.length} student{students.length !== 1 ? 's' : ''} found</p>{(query || category !== 'All categories') && <button onClick={() => { setQuery(''); setCategory('All categories') }} className="text-xs font-bold text-blue-700 hover:underline">Clear filters</button>}</div>
      {students.length ? <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{students.map((student) => <StudentCard key={student.id} student={student} onView={() => onView(student)} onRequest={() => onView(student)} onSwap={() => onRequest(student)} />)}</div> : <EmptyState icon={Search} title="No students found" text="Try another skill name or category. Changing both search and category can help you discover more people." />}
    </>
  )
}

function MatchCard({ student, match, insights, aiLoading, onInsight, onRequest, compact = false }) {
  const insight = insights?.[student.id]
  return (
    <article className={`card-hover soft-shadow rounded-3xl border border-slate-100 bg-white p-5 ${compact ? '' : 'sm:p-6'}`}>
      <div className="flex items-center gap-3">
        <Avatar student={student} />
        <div className="min-w-0 flex-1"><h3 className="font-bold text-slate-900">{student.name}</h3><p className="mt-0.5 truncate text-xs text-slate-500">{student.university}</p></div>
        <div className="match-score-ring relative flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full" style={{ '--match-score': `${match.score}%` }}>
          <div className="relative z-10 text-center"><p className="text-sm font-extrabold text-slate-900">{match.score}%</p><p className="text-[8px] font-bold uppercase tracking-wide text-slate-500">match</p></div>
        </div>
      </div>
      <div className="my-4 rounded-2xl bg-slate-50/80 p-4">
        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-pastel-mint px-2.5 py-1 text-[10px] font-bold text-emerald-800"><Sparkles size={12} /> Perfect Match</div>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <div className="min-w-0"><p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">You teach</p><div className="flex flex-wrap gap-1.5">{match.youCanTeach.map((skill) => <SkillTag key={skill} tone="yellow">{skill}</SkillTag>)}</div></div>
          <ArrowLeftRight size={17} className="hidden text-violet-400 sm:block" />
          <div className="min-w-0"><p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">They teach</p><div className="flex flex-wrap gap-1.5">{match.theyCanTeach.map((skill) => <SkillTag key={skill} tone="mauve">{skill}</SkillTag>)}</div></div>
        </div>
      </div>
      {insight && <div className="mb-3 rounded-xl border border-violet-100 bg-violet-50/70 p-3 text-xs leading-5 text-violet-900"><span className="mb-1 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-violet-700"><Sparkles size={11} /> AI-generated</span><p>{insight}</p></div>}
      <div className="flex flex-wrap gap-2">
        <button onClick={onRequest} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-blue-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"><Handshake size={15} /> Send exchange request</button>
        {onInsight && <button onClick={() => onInsight(student, match)} disabled={aiLoading === `insight-${student.id}`} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 disabled:opacity-60">{aiLoading === `insight-${student.id}` ? <LoaderCircle size={14} className="animate-spin" /> : <Sparkles size={14} />} AI insight</button>}
      </div>
    </article>
  )
}

function Matches({ matches, insights, aiLoading, onInsight, onRequest }) {
  return (
    <>
      <SectionHeading eyebrow="Made for you" title="Your reciprocal matches" description="These students offer something you want—and want something you offer. That's a two-way match." />
      <div className="mb-5 flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs leading-5 text-blue-800"><Lightbulb size={17} className="shrink-0 text-blue-600" /><p>We only recommend genuine two-way matches. The score reflects how much of both students' wish lists line up.</p></div>
      {matches.length ? <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">{matches.map(({ student, match }) => <MatchCard key={student.id} student={student} match={match} insights={insights} aiLoading={aiLoading} onInsight={onInsight} onRequest={() => onRequest(student)} />)}</div> : <EmptyState icon={Heart} title="No reciprocal matches just yet" text="Add more skills to your profile, or check back as other students update theirs. Reciprocal means you can both teach and learn from each other." />}
    </>
  )
}

function Exchanges({ me, students, incoming, outgoing, accepted, completed, onStatus, onComplete }) {
  const [tab, setTab] = useState('pending')
  const tabs = [
    { id: 'pending', label: 'Pending', count: incoming.length + outgoing.length },
    { id: 'accepted', label: 'Accepted', count: accepted.length },
    { id: 'completed', label: 'Completed', count: completed.length },
  ]
  const records = tab === 'pending' ? [...incoming.map((r) => ({ ...r, direction: 'incoming' })), ...outgoing.map((r) => ({ ...r, direction: 'outgoing' }))] : tab === 'accepted' ? accepted : completed
  return (
    <>
      <SectionHeading eyebrow="Keep it moving" title="Exchange dashboard" description="Track requests, coordinate your skill swaps, and celebrate what you've learned together." />
      <div className="mb-5 grid grid-cols-3 gap-3">{[{ label: 'Pending', value: incoming.length + outgoing.length, icon: Send }, { label: 'Accepted', value: accepted.length, icon: ArrowLeftRight }, { label: 'Completed', value: completed.length, icon: CheckCircle2 }].map(({ label, value, icon: Icon }) => <div key={label} className="rounded-2xl border border-slate-100 bg-white p-4"><div className="flex items-center gap-2 text-slate-400"><Icon size={16} /><span className="text-xs font-semibold">{label}</span></div><p className="display-font mt-2 text-2xl font-extrabold text-slate-900">{value}</p></div>)}</div>
      <div className="mb-4 flex gap-1 rounded-xl bg-slate-100 p-1">{tabs.map((item) => <button key={item.id} onClick={() => setTab(item.id)} className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-2 py-2.5 text-xs font-bold transition sm:text-sm ${tab === item.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>{item.label}<span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === item.id ? 'bg-blue-50 text-blue-700' : 'bg-white/70 text-slate-500'}`}>{item.count}</span></button>)}</div>
      {records.length ? <div className="space-y-3">{records.map((request) => {
        const incomingRequest = request.direction === 'incoming'
        const partner = students.find((student) => student.id === (request.fromId === me.id ? request.toId : request.fromId))
        const teaches = request.fromId === me.id ? request.skillFrom : request.skillTo
        const learns = request.fromId === me.id ? request.skillTo : request.skillFrom
        return <article key={request.id} className="soft-shadow rounded-2xl border border-slate-100 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-start gap-3"><Avatar student={partner} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-slate-900">{partner?.name || 'Student'}</h3><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold capitalize ${request.status === 'accepted' ? 'bg-emerald-50 text-emerald-700' : request.status === 'completed' ? 'bg-violet-50 text-violet-700' : incomingRequest ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>{request.status === 'pending' ? (incomingRequest ? 'Received' : 'Sent') : request.status}</span></div><p className="mt-1 text-xs text-slate-500">{partner?.department} · {partner?.university}</p></div><span className="text-[11px] text-slate-400">{new Date(request.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span></div>
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 p-3 text-xs"><SkillTag>{me.name} teaches: {teaches}</SkillTag><ArrowLeftRight size={14} className="text-slate-400" /><SkillTag tone="purple">{partner?.name?.split(' ')[0] || 'Partner'} teaches: {learns}</SkillTag></div>
          {request.message && <p className="mt-3 rounded-lg border-l-2 border-blue-200 pl-3 text-xs italic leading-5 text-slate-500">“{request.message}”</p>}
          {request.status === 'accepted' && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2.5"><p className="text-xs font-semibold text-emerald-800">Your partner's email: <a className="underline decoration-emerald-300 underline-offset-2" href={`mailto:${partner?.email}`}>{partner?.email}</a></p>{tab === 'accepted' && <button onClick={() => onComplete(request.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"><Check size={14} /> Mark completed</button>}</div>}
          {request.status === 'completed' && <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700"><CheckCircle2 size={14} /> Exchange completed{request.completedAt ? ` on ${new Date(request.completedAt).toLocaleDateString()}` : ''}</p>}
          {incomingRequest && request.status === 'pending' && <div className="mt-4 flex justify-end gap-2"><button onClick={() => onStatus(request.id, 'rejected')} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"><XCircle size={15} /> Decline</button><button onClick={() => { onStatus(request.id, 'accepted'); setTab('accepted') }} className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700"><Check size={15} /> Accept exchange</button></div>}
        </article>
      })}</div> : <EmptyState icon={tab === 'pending' ? Send : tab === 'accepted' ? Handshake : CheckCircle2} title={tab === 'pending' ? 'Nothing waiting for you' : tab === 'accepted' ? 'No accepted exchanges yet' : 'Your completed exchanges will be here'} text={tab === 'pending' ? 'When someone reaches out—or you send a request—you can keep track of it here.' : tab === 'accepted' ? 'Once both students agree to an exchange, it will show up here with partner contact details.' : 'Finish an accepted exchange to celebrate your progress here.'} />}
    </>
  )
}

function SkillEditorSection({ student, title, kind, color, input, setInput, onAddSkill, onRemoveSkill, description }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
      <div className="mb-1 flex items-center gap-2"><span className={`flex h-8 w-8 items-center justify-center rounded-xl ${color}`}><Sparkles size={16} /></span><h3 className="font-bold text-slate-900">{title}</h3></div>
      <p className="mb-4 pl-10 text-xs text-slate-500">{description}</p>
      <div className="mb-4 flex flex-wrap gap-2">{student[kind].map((skill) => <span key={skill} className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 py-1 pl-3 pr-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">{skill}<button onClick={() => onRemoveSkill(kind, skill)} aria-label={`Remove ${skill}`} className="rounded-full p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><X size={12} /></button></span>)}{student[kind].length === 0 && <p className="text-xs italic text-slate-400">Add at least one skill to get started.</p>}</div>
      <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); onAddSkill(kind, input); setInput('') }}><input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Add a skill (comma-separated)" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-blue-400" /><button className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-700"><Plus size={14} /> Add</button></form>
    </div>
  )
}

function ProfileEditor({ student, isCreating, onChange, onSave, onAddSkill, onRemoveSkill }) {
  const [offerInput, setOfferInput] = useState('')
  const [wantInput, setWantInput] = useState('')
  const update = (key, value) => onChange({ ...student, [key]: value })
  const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-50'
  return (
    <>
      <SectionHeading eyebrow="Your campus identity" title={isCreating ? 'Create a student profile' : 'My profile'} description="Help other students get to know you, your campus, and the skills you can share." action={<button onClick={onSave} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700">Save profile</button>} />
      <div className="grid gap-5 xl:grid-cols-[1.05fr_.95fr]">
        <section className="soft-shadow rounded-2xl border border-slate-100 bg-white p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3"><Avatar student={student} size="lg" /><div><h2 className="font-bold text-slate-900">Personal details</h2><p className="text-xs text-slate-500">Fields marked with * are required.</p></div></div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[['name', 'Full name *', 'e.g. Ayesha Khan'], ['university', 'University *', 'Your university'], ['department', 'Department *', 'e.g. Computer Science'], ['semester', 'Semester *', 'e.g. 5th semester'], ['email', 'Contact email', 'name@university.edu.pk']].map(([key, label, placeholder]) => <label key={key} className={`text-xs font-bold text-slate-600 ${key === 'university' || key === 'email' ? 'sm:col-span-2' : ''}`}>{label}<input type={key === 'email' ? 'email' : 'text'} value={student[key] || ''} onChange={(event) => update(key, event.target.value)} placeholder={placeholder} className={fieldClass} /></label>)}
            <label className="text-xs font-bold text-slate-600 sm:col-span-2">A little about you *<textarea rows="3" maxLength="240" value={student.bio} onChange={(event) => update('bio', event.target.value)} placeholder="What are you studying, and what do you enjoy sharing?" className={`${fieldClass} resize-y`} /><span className="mt-1 block text-right text-[10px] font-medium text-slate-400">{student.bio.length}/240</span></label>
          </div>
          <button onClick={onSave} className="mt-4 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700 sm:w-auto">Save changes</button>
        </section>
        <div className="space-y-5">
          <SkillEditorSection student={student} title="Skills I can teach" kind="offers" color="bg-blue-50 text-blue-700" input={offerInput} setInput={setOfferInput} onAddSkill={onAddSkill} onRemoveSkill={onRemoveSkill} description="Share skills you'd be happy to help another student learn." />
          <SkillEditorSection student={student} title="Skills I want to learn" kind="wants" color="bg-violet-50 text-violet-700" input={wantInput} setInput={setWantInput} onAddSkill={onAddSkill} onRemoveSkill={onRemoveSkill} description="What would you love to learn from someone on campus?" />
        </div>
      </div>
    </>
  )
}

function Modal({ children, onClose }) {
  return <div className="modal-backdrop fixed inset-0 z-40 flex items-center justify-center overflow-y-auto p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><div role="dialog" aria-modal="true" className="soft-shadow my-auto w-full max-w-lg rounded-3xl bg-white p-5 sm:p-7">{children}</div></div>
}

function StudentModal({ student, currentUser, onRequest, onClose }) {
  const match = getReciprocalMatch(currentUser, student)
  return (
    <>
      <div className="flex items-start justify-between"><div className="flex items-center gap-3"><Avatar student={student} size="lg" /><div><h2 className="display-font text-lg font-extrabold text-slate-900">{student.name}</h2><p className="mt-1 text-xs text-slate-500">{student.department} · {student.semester}</p></div></div><button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close"><X size={18} /></button></div>
      <p className="mt-4 text-sm leading-6 text-slate-600">{student.bio}</p>
      <div className="mt-3 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-5 text-slate-600"><GraduationCap size={15} className="mr-1.5 inline text-blue-600" />{student.university}<br /><span className="ml-6">{student.department} · {student.semester}</span></div>
      <div className="mt-5"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Can teach</p><div className="flex flex-wrap gap-2">{student.offers.map((skill) => <SkillTag key={skill}>{skill}</SkillTag>)}</div></div>
      <div className="mt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Wants to learn</p><div className="flex flex-wrap gap-2">{student.wants.map((skill) => <SkillTag key={skill} tone="purple">{skill}</SkillTag>)}</div></div>
      {match && <p className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2.5 text-xs font-semibold text-emerald-800"><Heart size={14} className="mr-1 inline" />You're a reciprocal match — {match.score}% aligned.</p>}
      <div className="mt-6 flex gap-2"><button onClick={onClose} className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Close</button><button onClick={onRequest} className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-bold text-white transition hover:bg-blue-700"><Send size={15} className="mr-1.5 inline" />Send a request</button></div>
    </>
  )
}

function RequestModal({ modal, setModal, currentUser, onSend, onGenerate, aiLoading }) {
  const { student } = modal
  return (
    <>
      <div className="flex items-start justify-between"><div><p className="mb-1 text-xs font-bold uppercase tracking-[.15em] text-blue-600">Start learning together</p><h2 className="display-font text-xl font-extrabold text-slate-900">Request an exchange</h2><p className="mt-1 text-sm text-slate-500">Send a thoughtful note to {student.name}.</p></div><button onClick={() => setModal(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" aria-label="Close"><X size={18} /></button></div>
      <div className="mt-5 rounded-2xl bg-slate-50 p-4">
        <label className="block text-xs font-bold text-slate-600">You can teach them<select value={modal.skillFrom} onChange={(event) => setModal((current) => ({ ...current, skillFrom: event.target.value, aiGenerated: false }))} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium outline-none focus:border-blue-400">{currentUser.offers.map((skill) => <option key={skill}>{skill}</option>)}</select></label>
        <div className="my-3 flex items-center justify-center text-blue-500"><ArrowLeftRight size={17} /></div>
        <label className="block text-xs font-bold text-slate-600">They can teach you<select value={modal.skillTo} onChange={(event) => setModal((current) => ({ ...current, skillTo: event.target.value, aiGenerated: false }))} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-medium outline-none focus:border-blue-400">{student.offers.map((skill) => <option key={skill}>{skill}</option>)}</select></label>
      </div>
      <label className="mt-4 block text-xs font-bold text-slate-600">Add a message <span className="font-normal text-slate-400">(optional)</span><textarea rows="3" value={modal.message} onChange={(event) => setModal((current) => ({ ...current, message: event.target.value, aiGenerated: false }))} placeholder="Say hello and suggest how you'd like to exchange skills..." className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 text-sm font-normal outline-none focus:border-blue-400" /></label>
      <div className="mt-2 flex items-center justify-between gap-2"><button onClick={onGenerate} disabled={aiLoading || !modal.skillFrom || !modal.skillTo} className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-100 disabled:opacity-60">{aiLoading ? <LoaderCircle size={14} className="animate-spin" /> : <Sparkles size={14} />}{aiLoading ? 'Writing...' : 'Write with AI'}</button>{modal.aiGenerated && <span className="inline-flex items-center gap-1 text-[10px] font-bold text-violet-700"><Sparkles size={12} /> AI-generated</span>}</div>
      <button onClick={onSend} disabled={!currentUser.offers.length || !student.offers.length} className="mt-5 w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"><Send size={15} className="mr-2 inline" />Send exchange request</button>
    </>
  )
}

export default App
