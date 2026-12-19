import { addDays, differenceInDays, getWeekDays, toISODate } from './date'
import type { PlannerData, PlannerEvent, PlannerTask } from './types'

type EventSeed = Omit<PlannerEvent, 'id' | 'date'> & { offset: number }
type TaskSeed = Omit<PlannerTask, 'id' | 'dueDate'> & { offset: number }

const STUDENT_EVENTS: EventSeed[] = [
  { offset: 0, title: 'Cognitive Psychology', start: '09:00', end: '10:30', categoryId: 'lecture', location: 'Hall B, Room 204', reminderMinutes: 15 },
  { offset: 0, title: 'Statistics Tutorial', start: '11:00', end: '12:00', categoryId: 'tutorial', location: 'Library Study Room 3', reminderMinutes: 10 },
  { offset: 0, title: 'Research Methods', start: '14:00', end: '15:30', categoryId: 'lecture', location: 'Online · Zoom', reminderMinutes: 15 },
  { offset: 1, title: 'Neuroscience Lab', start: '10:00', end: '12:00', categoryId: 'tutorial', location: 'Science Wing 1.12', reminderMinutes: 30 },
  { offset: 1, title: 'Developmental Psychology', start: '13:00', end: '14:30', categoryId: 'lecture', location: 'Hall A', reminderMinutes: 15 },
  { offset: 2, title: 'Statistics Midterm', start: '09:30', end: '11:30', categoryId: 'exam', location: 'Exam Hall 2', reminderMinutes: 60 },
  { offset: 3, title: 'Research Methods', start: '14:00', end: '15:30', categoryId: 'lecture', location: 'Online · Zoom', reminderMinutes: 15 },
  { offset: 4, title: 'Group project check-in', start: '16:00', end: '17:00', categoryId: 'tutorial', location: 'Student Union Café', reminderMinutes: 15 },
  { offset: 6, title: 'Cognitive Psychology', start: '09:00', end: '10:30', categoryId: 'lecture', location: 'Hall B, Room 204', reminderMinutes: 15 },
  { offset: 9, title: 'Neuroscience Final', start: '13:00', end: '15:00', categoryId: 'exam', location: 'Exam Hall 1', reminderMinutes: 120 },
]

const WORKER_EVENTS: EventSeed[] = [
  { offset: 0, title: 'Team stand-up', start: '09:15', end: '09:30', categoryId: 'meeting', location: 'Meet · #product', reminderMinutes: 5 },
  { offset: 0, title: 'Café shift', start: '12:30', end: '16:30', categoryId: 'shift', location: 'Maple & Moss Café', reminderMinutes: 30 },
  { offset: 0, title: 'Q3 roadmap review', start: '17:00', end: '18:00', categoryId: 'meeting', location: 'Room Juniper', reminderMinutes: 15 },
  { offset: 1, title: 'Client onboarding call', start: '10:00', end: '11:00', categoryId: 'meeting', location: 'Zoom', reminderMinutes: 10 },
  { offset: 1, title: 'Website redesign sprint', start: '13:00', end: '16:00', categoryId: 'project', reminderMinutes: null },
  { offset: 2, title: 'Café shift', start: '08:00', end: '13:00', categoryId: 'shift', location: 'Maple & Moss Café', reminderMinutes: 30 },
  { offset: 3, title: '1:1 with Priya', start: '11:30', end: '12:00', categoryId: 'meeting', location: 'Meet', reminderMinutes: 10 },
  { offset: 4, title: 'Proposal hand-off', start: '15:00', end: '15:30', categoryId: 'deadline', reminderMinutes: 60 },
  { offset: 5, title: 'Weekend shift', start: '10:00', end: '15:00', categoryId: 'shift', location: 'Maple & Moss Café', reminderMinutes: 30 },
]

const PERSONAL_EVENTS: EventSeed[] = [
  { offset: 0, title: 'Evening walk', start: '18:30', end: '19:15', categoryId: 'personal', location: 'Riverside trail', reminderMinutes: null },
  { offset: 2, title: 'Yoga class', start: '18:00', end: '19:00', categoryId: 'personal', location: 'Fern Studio', reminderMinutes: 30 },
  { offset: 5, title: 'Farmers market', start: '09:00', end: '10:30', categoryId: 'personal', reminderMinutes: null },
  { offset: -1, title: 'Call Mum', start: '19:00', end: '19:30', categoryId: 'personal', reminderMinutes: 10 },
]

const STUDENT_TASKS: TaskSeed[] = [
  { offset: 0, title: 'Read chapter 6: Memory', categoryId: 'lecture', priority: 'medium', completed: true },
  { offset: 0, title: 'Finish stats problem set', categoryId: 'assignment', priority: 'high', completed: false },
  { offset: 0, title: 'Email tutor about extension', categoryId: 'tutorial', priority: 'low', completed: false },
  { offset: 1, title: 'Revise for statistics midterm', categoryId: 'exam', priority: 'high', completed: false },
  { offset: 3, title: 'Submit lab report draft', categoryId: 'assignment', priority: 'high', completed: false },
  { offset: 5, title: 'Literature review outline', categoryId: 'assignment', priority: 'medium', completed: false },
  { offset: 8, title: 'Essay: Attention & perception', categoryId: 'assignment', priority: 'medium', completed: false },
  { offset: -1, title: 'Annotate lecture slides', categoryId: 'lecture', priority: 'low', completed: true },
  { offset: -2, title: 'Quiz 3 prep', categoryId: 'exam', priority: 'medium', completed: true },
]

const WORKER_TASKS: TaskSeed[] = [
  { offset: 0, title: 'Prep roadmap slides', categoryId: 'meeting', priority: 'high', completed: false },
  { offset: 0, title: 'Reply to vendor emails', categoryId: 'project', priority: 'medium', completed: true },
  { offset: 0, title: 'Update sprint board', categoryId: 'project', priority: 'low', completed: false },
  { offset: 1, title: 'Draft onboarding checklist', categoryId: 'project', priority: 'medium', completed: false },
  { offset: 2, title: 'Invoice for March', categoryId: 'deadline', priority: 'high', completed: false },
  { offset: 4, title: 'Send client proposal', categoryId: 'deadline', priority: 'high', completed: false },
  { offset: 7, title: 'Performance self-review', categoryId: 'deadline', priority: 'medium', completed: false },
  { offset: -1, title: 'Swap Thursday shift', categoryId: 'shift', priority: 'medium', completed: true },
]

const PERSONAL_TASKS: TaskSeed[] = [
  { offset: 0, title: 'Water the plants', categoryId: 'personal', priority: 'low', completed: false },
  { offset: 2, title: 'Book dentist appointment', categoryId: 'personal', priority: 'medium', completed: false },
  { offset: -1, title: 'Grocery run', categoryId: 'personal', priority: 'low', completed: true },
]

let idCounter = 0
export function createId(prefix: string) {
  idCounter += 1
  return `${prefix}_${Date.now().toString(36)}_${idCounter}`
}

export function createMockPlannerData(now = new Date()): PlannerData {
  const today = toISODate(now)
  const weekStart = getWeekDays(today)[0]
  // Earlier-this-week completed items make the weekly overview feel lived-in.
  const pastWeekTasks: TaskSeed[] = []
  for (let day = weekStart; day < today; day = addDays(day, 1)) {
    pastWeekTasks.push({
      offset: differenceInDays(day, today),
      title: 'Morning planning session',
      categoryId: 'personal',
      priority: 'low',
      completed: true,
    })
  }

  const events = [...STUDENT_EVENTS, ...WORKER_EVENTS, ...PERSONAL_EVENTS].map(
    ({ offset, ...rest }) => ({ ...rest, id: createId('evt'), date: addDays(today, offset) }),
  )
  const tasks = [...STUDENT_TASKS, ...WORKER_TASKS, ...PERSONAL_TASKS, ...pastWeekTasks].map(
    ({ offset, ...rest }) => ({ ...rest, id: createId('tsk'), dueDate: addDays(today, offset) }),
  )

  return {
    preferences: { name: '' },
    events,
    tasks,
  }
}
