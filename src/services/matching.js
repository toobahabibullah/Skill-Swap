const aliases = new Map([
  ['python', 'python programming'],
  ['python programming', 'python programming'],
  ['graphic design', 'graphic designing'],
  ['graphic designing', 'graphic designing'],
  ['ui ux', 'ui/ux design'],
  ['ui/ux', 'ui/ux design'],
  ['ui/ux design', 'ui/ux design'],
  ['javascript programming', 'javascript'],
])

export const normalizeSkill = (skill = '') => {
  const key = skill.trim().toLowerCase().replace(/\s+/g, ' ')
  return aliases.get(key) || key
}

export const categories = ['Programming', 'Design', 'Marketing', 'Business', 'Academic', 'Creative']

const categoryTerms = {
  Programming: ['python', 'javascript', 'react', 'html', 'css', 'machine learning', 'arduino'],
  Design: ['design', 'canva', 'illustration'],
  Marketing: ['marketing', 'content writing'],
  Business: ['excel', 'presentation'],
  Academic: ['tutoring', 'calculus', 'biology', 'research writing', 'data analysis'],
  Creative: ['video editing', 'photography', 'music production', 'public speaking'],
}

export function getSkillCategory(skill) {
  const normalized = normalizeSkill(skill)
  return categories.find((category) => categoryTerms[category].some((term) => normalized.includes(term))) || 'Creative'
}

// Compare canonical skill names so capitalization and common aliases still match.
export function getReciprocalMatch(me, other) {
  if (!me || !other || me.id === other.id) return null
  const meWants = new Set((me.wants || []).map(normalizeSkill))
  const otherWants = new Set((other.wants || []).map(normalizeSkill))
  const theyCanTeach = (other.offers || []).filter((skill) => meWants.has(normalizeSkill(skill)))
  const youCanTeach = (me.offers || []).filter((skill) => otherWants.has(normalizeSkill(skill)))
  if (!theyCanTeach.length || !youCanTeach.length) return null
  const matchedDirections = theyCanTeach.length + youCanTeach.length
  const possibleDirections = Math.max(2, (me.wants || []).length + (other.wants || []).length)
  const score = Math.min(99, Math.max(72, Math.round((matchedDirections / possibleDirections) * 100)))
  return { theyCanTeach, youCanTeach, score }
}

export function findReciprocalMatches(me, students) {
  return students
    .map((student) => ({ student, match: getReciprocalMatch(me, student) }))
    .filter((entry) => entry.match)
    .sort((a, b) => b.match.score - a.match.score || a.student.name.localeCompare(b.student.name))
}
