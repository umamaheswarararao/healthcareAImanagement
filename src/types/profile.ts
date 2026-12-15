export type Profile = {
  id: string
  display_name: string | null
  date_of_birth: string | null
  timezone: string
  preferences: Record<string, unknown>
  created_at: string | null
  updated_at: string | null
  profile_exists: boolean
}

export type HealthCondition = {
  id: string
  name: string
  status: 'active' | 'resolved' | 'historical'
  diagnosed_on: string | null
  notes: string | null
  created_at: string
  updated_at: string
}
