import { useEffect, useMemo, useState } from 'react'
import { getAuth, getProfile } from '../../lib/storage.js'
import { getJson, postJson } from '../../lib/api.js'

function Plan() {
  const auth = getAuth()
  const profile = getProfile()
  const [age, setAge] = useState(profile.age || '')
  const [status, setStatus] = useState('')
  const [planData, setPlanData] = useState(null)
  const [loading, setLoading] = useState(false)

  const predictions = useMemo(() => profile.predictions || {}, [profile])

  const canSubmit = Boolean(
    predictions.hypertension &&
    predictions.ischemia &&
    predictions.myocardial &&
    predictions.stroke
  )

  const loadPlan = async () => {
    if (!auth?.userId) return
    setLoading(true)
    try {
      const data = await getJson(`/user/plan/${auth.userId}`)
      setPlanData(data)
    } catch (error) {
      setPlanData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPlan()
  }, [])

  const submitPlan = async () => {
    setStatus('')
    if (!auth?.userId) return
    if (!canSubmit) {
      setStatus('Сначала получите результаты по всем моделям.')
      return
    }
    const payload = {
      user_id: auth.userId,
      age: Number(age || profile.age || 0),
      myocardial_prob: predictions.myocardial?.probability_yes ?? 0,
      ischemia_prob: predictions.ischemia?.probability_yes ?? 0,
      hypertension_prob: predictions.hypertension?.probability_yes ?? 0,
      stroke_prob: predictions.stroke?.probability_yes ?? 0,
      metabolic_prob: 0,
      arrhythmia_class: predictions.arrhythmia?.class_id ?? null,
      arrhythmia_confidence: predictions.arrhythmia?.confidence ?? null,
      bmi: profile.bmi,
      cholesterol: profile.cholesterol,
    }
    try {
      await postJson('/submit', payload)
      setStatus('План отправлен врачу. Статус обновится после проверки.')
      await loadPlan()
    } catch (error) {
      setStatus('Не удалось отправить план. Попробуйте позже.')
    }
  }

  const summary = planData?.summary
  const summaryLabels = {
    hypertension: 'Гипертония',
    stroke: 'Инсульт',
    myocardial: 'Инфаркт',
    ischemia: 'Ишемия',
    metabolic: 'Метаболический риск',
    arrhythmia: 'Аритмия',
  }

  return (
    <div className="fade-in">
      <h1 className="page-title">Персональный план</h1>
      <p className="page-subtitle">
        План формируется по результатам моделей и подтверждается врачом.
      </p>

      <div className="split">
        <div className="card">
          <h3>Отправить на проверку</h3>
          <div className="form-grid">
            <label className="field">
              Возраст
              <input value={age} onChange={(event) => setAge(event.target.value)} />
            </label>
          </div>
          <div className="panel-grid" style={{ marginTop: '16px' }}>
            <div className="card" style={{ boxShadow: 'none' }}>
              <div className="badge">ИМТ</div>
              <div style={{ fontSize: '20px', fontWeight: 700 }}>{profile.bmi ? profile.bmi.toFixed(1) : '—'}</div>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <div className="badge">Холестерин</div>
              <div style={{ fontSize: '20px', fontWeight: 700 }}>{profile.cholesterol ?? '—'}</div>
            </div>
          </div>
          <div style={{ marginTop: '16px' }}>
            <button className="button" onClick={submitPlan}>Сформировать план</button>
            {status && <div className="muted" style={{ marginTop: '8px' }}>{status}</div>}
          </div>
        </div>

        <div className="card">
          <h3>Статус плана</h3>
          {loading && <div className="muted">Загружаем...</div>}
          {!loading && planData?.status && (
            <div className="muted">{planData.message || 'План на проверке у врача.'}</div>
          )}
          {!loading && !planData?.status && summary && (
            <div className="panel-grid" style={{ marginTop: '12px' }}>
              {Object.entries(summary).map(([key, value]) => (
                <div key={key} className="card" style={{ boxShadow: 'none' }}>
                  <div className="badge">{summaryLabels[key] || key}</div>
                  {value?.prob !== undefined && (
                    <div style={{ fontSize: '18px', fontWeight: 700 }}>
                      {(value.prob * 100).toFixed(0)}%
                    </div>
                  )}
                  {value?.class_label && (
                    <div style={{ fontWeight: 600 }}>
                      {value.class_label} · {(value.confidence * 100).toFixed(0)}%
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {!planData?.status && planData && (
        <div className="card" style={{ marginTop: '24px' }}>
          <h3>Ваш подтвержденный план</h3>
          <div className="panel-grid">
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Питание</h4>
              <ul className="list">
                {(planData.diet || []).map((item, index) => (
                  <li key={`diet-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Тренировки</h4>
              <ul className="list">
                {(planData.training || []).map((item, index) => (
                  <li key={`training-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Сон</h4>
              <ul className="list">
                {(planData.sleep || []).map((item, index) => (
                  <li key={`sleep-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="panel-grid" style={{ marginTop: '20px' }}>
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Анализы и тесты</h4>
              <ul className="list">
                {(planData.tests || []).map((item, index) => (
                  <li key={`test-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Посещения врача</h4>
              <ul className="list">
                {(planData.doctor_visits || []).map((visit, index) => (
                  <li key={`visit-${index}`}>{visit.specialist} — {visit.frequency}</li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Медикаменты для обсуждения</h4>
              <ul className="list">
                {(planData.medications_to_discuss || []).map((item, index) => (
                  <li key={`med-${index}`}>{item.name}: {item.note}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="card" style={{ boxShadow: 'none', marginTop: '16px' }}>
            <h4>Заметки и безопасность</h4>
            <ul className="list">
              {(planData.notes || []).map((item, index) => (
                <li key={`note-${index}`}>{item}</li>
              ))}
              {(planData.safety || []).map((item, index) => (
                <li key={`safe-${index}`}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}

export default Plan
