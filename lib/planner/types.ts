/** One of the built-in ids, or the generated id of a category the user made. */
export type CategoryId = string

export type CategoryTone = 'forest' | 'sage' | 'peach' | 'sand' | 'clay'

export interface Category {
  id: CategoryId
  label: string
  tone: CategoryTone
}

export type Priority = 'low' | 'medium' | 'high'

/** `day` may not exist in every month; then the month's last day is used. `month` (1-12) counts for yearly events. */
export interface Repeat {
  every: 'month' | 'year'
  day: number
  month: number
  /** Last possible date. */
  until?: string
  /** Dates the user deleted. */
  skip?: string[]
}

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
  repeat?: Repeat
  /** Set on the single dates of a repeating event: the id of the saved event. Never saved. */
  seriesId?: string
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

export interface DailySong { title: string; subtitle: string; uri: string; url?: string; artwork?: string }
export interface DailyEntry { goals?: string[]; notes?: string; weather?: string; checked?: string[]; song?: DailySong }

/** A Spotify playlist the user chose. The name is kept so it shows without asking Spotify. */
export interface PlaylistPick { uri: string; name: string }
export interface MusicPreferences {
  workMinutes?: number
  breakMinutes?: number
  focus?: PlaylistPick
  categories?: Partial<Record<CategoryId, PlaylistPick>>
  /** Keyed by theme and time of day, such as "forest-morning". */
  scenes?: Record<string, PlaylistPick>
}

export interface Preferences {
  glassOpacity?: number
  music?: MusicPreferences
  /** Categories the user made. */
  categories?: Category[]
  surface?: 'solid' | 'glass'
  appStyle?: 'cozy' | 'minimal'
  appearance?: 'auto' | 'light' | 'dark'
  theme?: 'forest' | 'coast' | 'orchard' | 'sakura' | 'dunes' | 'winter'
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
