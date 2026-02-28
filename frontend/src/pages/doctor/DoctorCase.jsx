import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getJson, postJson } from '../../lib/api.js'
import { supabase } from '../../lib/supabase.js'

function DoctorCase() {
  const { userId } = useParams()
  const [risk, setRisk] = useState(null)
  const [plan, setPlan] = useState(null)
  const [status, setStatus] = useState('')

  const loadRisk = async () => {
    if (!supabase) return
    const { data } = await supabase
      .from('risk_profiles')
      .select('*')
      .eq('user_id', userId)
      .order('id', { ascending: false })
      .limit(1)
    setRisk(data?.[0] || null)
  }

  const loadPlan = async () => {
    try {
      const data = await getJson(`/doctor/plan/${userId}`)
      setPlan(data)
    } catch (error) {
      setPlan(null)
    }
  }

  useEffect(() => {
    loadRisk()
    loadPlan()
  }, [userId])

  const approve = async () => {
    setStatus('')
    try {
      await postJson(`/doctor/approve/${userId}`, {})
      setStatus('План подтвержден.')
      await loadPlan()
    } catch (error) {
      setStatus('Не удалось подтвердить план.')
    }
  }

  const reject = async () => {
    setStatus('')
    try {
      await postJson(`/doctor/reject/${userId}`, {})
      setStatus('План отклонен.')
      await loadPlan()
    } catch (error) {
      setStatus('Не удалось отклонить план.')
    }
  }

  const planJson = plan?.plan_json || plan

  return (
    <div className="fade-in">
      <h1 className="page-title">Карточка пациента #{userId}</h1>
      <p className="page-subtitle">Проверьте результаты и подтвердите план.</p>

      <div className="panel-grid">
        <div className="card">
          <h3>Диагностика</h3>
          {risk ? (
            <ul className="list">
              <li>Возраст: {risk.age}</li>
              <li>Гипертония: {(risk.hypertension_prob * 100).toFixed(0)}%</li>
              <li>Инфаркт: {(risk.myocardial_prob * 100).toFixed(0)}%</li>
              <li>Ишемия: {(risk.ischemia_prob * 100).toFixed(0)}%</li>
              <li>Инсульт: {(risk.stroke_prob * 100).toFixed(0)}%</li>
            </ul>
          ) : (
            <div className="muted">Нет данных из Supabase.</div>
          )}
        </div>
        <div className="card">
          <h3>Статус плана</h3>
          {plan?.status && <div className="muted">{plan.message || `Статус: ${plan.status}`}</div>}
          {!plan?.status && planJson && <div className="muted">План готов к проверке.</div>}
          <div style={{ marginTop: '16px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button className="button" onClick={approve}>Подтвердить</button>
            <button className="button secondary" onClick={reject}>Отклонить</button>
          </div>
          {status && <div className="muted" style={{ marginTop: '10px' }}>{status}</div>}
        </div>
      </div>

      {planJson?.diet && (
        <div className="card" style={{ marginTop: '24px' }}>
          <h3>План пациента</h3>
          <div className="panel-grid">
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Питание</h4>
              <ul className="list">
                {(planJson.diet || []).map((item, index) => (
                  <li key={`diet-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Тренировки</h4>
              <ul className="list">
                {(planJson.training || []).map((item, index) => (
                  <li key={`training-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Тесты и обследования</h4>
              <ul className="list">
                {(planJson.tests || []).map((item, index) => (
                  <li key={`test-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="panel-grid" style={{ marginTop: '18px' }}>
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Визиты к врачу</h4>
              <ul className="list">
                {(planJson.doctor_visits || []).map((visit, index) => (
                  <li key={`visit-${index}`}>{visit.specialist} — {visit.frequency}</li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Безопасность</h4>
              <ul className="list">
                {(planJson.safety || []).map((item, index) => (
                  <li key={`safety-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DoctorCase
