import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { mockPatients } from '../../data/mockPatients.js'
import { supabase, isSupabaseReady } from '../../lib/supabase.js'

function DoctorDashboard() {
  const navigate = useNavigate()
  const [cards, setCards] = useState(mockPatients)
  const [status, setStatus] = useState(isSupabaseReady ? 'loading' : 'missing')
  const formatRisk = (value) => (value === null || value === undefined ? '—' : (value * 100).toFixed(0))

  useEffect(() => {
    const loadSupabase = async () => {
      if (!supabase) return
      try {
        const { data } = await supabase
          .from('risk_profiles')
          .select('*')
          .order('id', { ascending: false })
          .limit(40)
        const mapped = (data || []).map((row) => ({
          user_id: row.user_id,
          name: `Пользователь #${row.user_id}`,
          age: row.age,
          risks: {
            hypertension: row.hypertension_prob,
            myocardial: row.myocardial_prob,
            ischemia: row.ischemia_prob,
            stroke: row.stroke_prob,
          },
          updated: 'Supabase',
        }))
        setCards([...mockPatients, ...mapped])
        setStatus('ready')
      } catch (error) {
        setStatus('error')
      }
    }
    loadSupabase()
  }, [])

  return (
    <div className="fade-in">
      <h1 className="page-title">Карточки пациентов</h1>
      <p className="page-subtitle">
        Выберите карточку пациента, чтобы просмотреть диагностику и подтвердить план.
      </p>
      <div className="card" style={{ marginBottom: '20px' }}>
        <div className="muted">
          Источник Supabase: {status === 'ready' ? 'подключено' : status === 'loading' ? 'загрузка...' : 'нет ключа/ошибка'}
        </div>
      </div>
      <div className="panel-grid">
        {cards.map((patient) => (
          <div key={patient.user_id} className="card">
            <div className="badge">ID {patient.user_id}</div>
            <h3>{patient.name}</h3>
            <p className="muted">Возраст: {patient.age ?? '—'} · {patient.updated}</p>
            <ul className="list">
              <li>Гипертония: {formatRisk(patient.risks.hypertension)}%</li>
              <li>Инфаркт: {formatRisk(patient.risks.myocardial)}%</li>
              <li>Ишемия: {formatRisk(patient.risks.ischemia)}%</li>
              <li>Инсульт: {formatRisk(patient.risks.stroke)}%</li>
            </ul>
            <div style={{ marginTop: '12px' }}>
              <button className="button" onClick={() => navigate(`/doctor/case/${patient.user_id}`)}>
                Открыть карточку
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default DoctorDashboard
