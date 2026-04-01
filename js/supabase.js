import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = 'https://eztbtslcpuujofofmsnh.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6dGJ0c2xjcHV1am9mb2Ztc25oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUwNzQ5MDQsImV4cCI6MjA5MDY1MDkwNH0.Bs0WzpWwYlCV8GsPkjY20GxS-JtY1Kb3AaFgmhpJVbQ'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Insert a schedule and its events, return the schedule record
export async function saveSchedule(parsed) {
  const { data: schedule, error: schedError } = await supabase
    .from('schedules')
    .insert({
      school_name: parsed.school_name || '',
      city: parsed.city || '',
      state: parsed.state || '',
      head_coach: parsed.head_coach || '',
      program: parsed.program || '',
      season: parsed.season || '',
      file_name: parsed.file_name || '',
      total_events: parsed.total_events || 0,
      submitted_at: parsed.submitted_at || new Date().toISOString()
    })
    .select()
    .single()

  if (schedError) throw schedError

  if (parsed.schedule && parsed.schedule.length > 0) {
    const rows = parsed.schedule.map(e => ({
      schedule_id: schedule.id,
      date: e.date || '',
      day: e.day || '',
      time: e.time || '',
      type: e.type || 'Practice',
      location: e.location || '',
      notes: e.notes || ''
    }))

    const { error: eventsError } = await supabase
      .from('schedule_events')
      .insert(rows)

    if (eventsError) throw eventsError
  }

  return schedule
}

// Cache school research to avoid repeat AI lookups
export async function getCachedResearch(schoolName, state) {
  const { data } = await supabase
    .from('school_research')
    .select('*')
    .eq('school_name', schoolName)
    .eq('state', state || '')
    .maybeSingle()
  return data
}

export async function saveResearch(research) {
  const { error } = await supabase
    .from('school_research')
    .upsert({
      school_name: research.school_name || '',
      state: research.state || '',
      head_coach: research.head_coach || '',
      school_city: research.school_city || '',
      school_address: research.school_address || '',
      looked_up_at: new Date().toISOString()
    }, { onConflict: 'school_name,state' })
  if (error) console.warn('Research save error:', error)
}

// Get recent submissions
export async function getRecentSubmissions(limit = 6) {
  const { data } = await supabase
    .from('schedules')
    .select('*')
    .order('submitted_at', { ascending: false })
    .limit(limit)
  return data || []
}
