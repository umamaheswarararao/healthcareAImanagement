export type DDInterRelease = {
  source_version: string
  release_date: string
  retrieved_at: string
  license: string
  attribution: string
  download_page: string
  included_categories: string[]
  is_complete: boolean
  exported_row_count: number
  unique_interaction_count: number
  unique_drug_count: number
}

export type DDInterDrug = {
  ddinter_id: string
  generic_name: string
}

export type DDInterInteraction = {
  ddinter_id_a: string
  ddinter_id_b: string
  drug_a_name: string
  drug_b_name: string
  severity: 'Major' | 'Moderate' | 'Minor' | 'Unknown'
  description: string | null
  mechanism_category: string | null
  mechanism_description: string | null
  management_recommendation: string | null
  source_references: unknown[]
  source_url: string | null
}

export type DDInterMedicationMatch = {
  medication_id: string
  medication_name: string
  ddinter_id: string
  matched_name: string
}

export type DDInterUnmatchedMedication = {
  medication_id: string
  medication_name: string
  reason: 'no_exact_name_match' | 'ambiguous_name'
}

export type DDInterMedicationCheck = {
  release: DDInterRelease
  matched_medications: DDInterMedicationMatch[]
  unmatched_medications: DDInterUnmatchedMedication[]
  interactions: DDInterInteraction[]
}

export type DDInterSelectedCheck = {
  release: DDInterRelease
  selected_drugs: DDInterDrug[]
  interactions: DDInterInteraction[]
}
