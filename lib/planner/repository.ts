import { readState, writeState } from '../device-storage'
import { createId, createMockPlannerData } from './mock-data'
import type {
  NewPlannerEvent,
  NewPlannerTask,
  PlannerData,
  PlannerEvent,
  PlannerTask,
  Preferences,
} from './types'

/**
 * Data-access boundary for the planner. Components never touch this directly;
 * they go through the PlannerProvider. Swap these implementations for real
 * API calls when a backend is introduced.
 */
export interface PlannerRepository {
  load(): Promise<PlannerData>
  save(data: PlannerData): Promise<void>
  createEvent(input: NewPlannerEvent): Promise<PlannerEvent>
  updateEvent(event: PlannerEvent): Promise<PlannerEvent>
  deleteEvent(id: string): Promise<void>
  createTask(input: NewPlannerTask): Promise<PlannerTask>
  updateTask(task: PlannerTask): Promise<PlannerTask>
  deleteTask(id: string): Promise<void>
  updatePreferences(preferences: Preferences): Promise<Preferences>
}


const STORAGE_KEY = 'cozyquest-planner-v1'

export const mockPlannerRepository: PlannerRepository = {
  async save(data) {
    await writeState(STORAGE_KEY, JSON.stringify(data))
  },
  async load() {
    if (typeof window !== 'undefined') {
      const stored = await readState(STORAGE_KEY)
      {
        if (stored) {
          const data: unknown = JSON.parse(stored)
          if (data && typeof data === 'object' && 'events' in data && 'tasks' in data && 'preferences' in data && Array.isArray(data.events) && Array.isArray(data.tasks)) return data as PlannerData
        }
      }
    }
    return createMockPlannerData()
  },
  async createEvent(input) {
    return { ...input, id: createId('evt') }
  },
  async updateEvent(event) {
    return event
  },
  async deleteEvent() {},
  async createTask(input) {
    return { ...input, id: createId('tsk'), completed: false }
  },
  async updateTask(task) {
    return task
  },
  async deleteTask() {},
  async updatePreferences(preferences) {
    return preferences
  },
}
