export type Medication = {
  id: string
  name: string
  strength: string | null
  dosage_amount: number | null
  dosage_unit: string | null
  route: string | null
  instructions: string | null
  prescriber: string | null
  start_date: string | null
  end_date: string | null
  is_active: boolean
  created_at: string
  schedule_id: string | null
  schedule_details: string | null
  local_times: string[]
}

export type DoseLog = {
  id: string
  medication_id: string
  schedule_id: string | null
  medication_name: string
  scheduled_for: string
  status: 'taken' | 'missed' | 'skipped'
  responded_at: string | null
  notes: string | null
}
