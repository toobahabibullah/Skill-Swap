import { initialStudents } from '../data/students'

const keys = {
  students: 'skillswap.students.v1',
  requests: 'skillswap.requests.v1',
  currentUser: 'skillswap.currentUser.v1',
}

function read(key, fallback) {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch (error) {
    console.error(`Could not read SkillSwap data (${key}).`, error)
    return fallback
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.error(`Could not save SkillSwap data (${key}).`, error)
    throw error
  }
}

export function loadStudents() {
  // Seed the demo accounts once; later visits always use the saved profile edits.
  return read(keys.students, initialStudents)
}

export function saveStudents(students) {
  write(keys.students, students)
}

export function loadRequests() {
  return read(keys.requests, [])
}

export function saveRequests(requests) {
  write(keys.requests, requests)
}

export function loadCurrentUserId(students) {
  const saved = read(keys.currentUser, 'student-a')
  return students.some((student) => student.id === saved) ? saved : students[0]?.id
}

export function saveCurrentUserId(id) {
  write(keys.currentUser, id)
}
