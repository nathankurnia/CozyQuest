export type CategoryId =
  | 'work'
  | 'lecture'
  | 'tutorial'
  | 'exam'
  | 'assignment'
  | 'meeting'
  | 'shift'
  | 'project'
  | 'deadline'
  | 'personal'

export type CategoryTone = 'forest' | 'sage' | 'peach' | 'sand' | 'clay'

export interface Category {
  id: CategoryId
  label: string
  tone: CategoryTone
}

export type Priority = 'low' | 'medium' | 'high'

/** Dates are local ISO dates (YYYY-MM-DD); times are 24h (HH:mm). */
export interface PlannerEvent {
  id: string
  title: string
  date: string
  start: string
  end: string
  categoryId: CategoryId
  location?: string
  notes?: string
  reminderMinutes: number | null
}

export interface PlannerTask {
  id: string
  title: string
  dueDate: string
  categoryId: CategoryId
  priority: Priority
  completed: boolean
  notes?: string
}

export interface DailyEntry { goals?: string[]; notes?: string; weather?: string; checked?: string[] }

export interface Preferences {
  theme?: 'forest' | 'coast' | 'orchard'
  days?: Record<string, DailyEntry>
  profileComplete?: boolean
  birthday?: string
  role?: '' | 'student' | 'working' | 'working-student' | 'other'
  occupation?: string
  university?: string
  bio?: string
  name: string
}

export interface PlannerData {
  preferences: Preferences
  events: PlannerEvent[]
  tasks: PlannerTask[]
}

export type NewPlannerEvent = Omit<PlannerEvent, 'id'>
export type NewPlannerTask = Omit<PlannerTask, 'id' | 'completed'>
