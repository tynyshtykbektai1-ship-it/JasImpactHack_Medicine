import { useEffect, useState } from 'react'
import { postJson, postForm } from '../../lib/api.js'
import { setPrediction, updateProfile } from '../../lib/storage.js'

const INPUTS_STORAGE_KEY = 'medguide_predictions_inputs'

function readSavedInputs() {
  try {
    const raw = localStorage.getItem(INPUTS_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const arrhythmiaIdMap = {
  N: 0,
  S: 1,
  V: 2,
  F: 3,
  Q: 4,
}

const arrhythmiaDescriptions = {
  N: 'Норма',
  S: 'Суправентрикулярная экстрасистолия',
  V: 'Желудочковая экстрасистолия',
  F: 'Фьюжн-ритм',
  Q: 'Неопределенный ритм',
}

const toNumber = (value) => Number(value || 0)

const calculateBmi = (heightCm, weightKg) => {
  const height = Number(heightCm)
  const weight = Number(weightKg)
  if (!height || !weight) return null
  const meters = height / 100
  return weight / (meters * meters)
}

function ResultBlock({ result }) {
  if (!result) return null
  return (
    <div className="card" style={{ boxShadow: 'none', marginTop: '12px' }}>
      <div className="badge">Результат</div>
      <div style={{ fontSize: '18px', fontWeight: 700 }}>
        {result.prediction === 1 ? 'Риск обнаружен' : 'Риск не обнаружен'}
      </div>
      <div className="muted">
        Уверенность «да»: {(result.probability_yes * 100).toFixed(1)}%
      </div>
    </div>
  )
}

function Predictions() {
  const savedInputs = readSavedInputs() || {}

  const defaultHyper = {
    male: '1',
    age: '',
    currentSmoker: '0',
    cigsPerDay: '',
    BPMeds: '0',
    diabetes: '0',
    totChol: '',
    sysBP: '',
    diaBP: '',
    height: '',
    weight: '',
    heartRate: '',
    glucose: '',
  }

  const defaultIschemia = {
    age: '',
    sex: '1',
    cp: '1',
    trestbps: '',
    chol: '',
    fbs: '0',
    restecg: '0',
    thalach: '',
    exang: '0',
    oldpeak: '',
    slope: '0',
    ca: '0',
    thal: '1',
  }

  const defaultStroke = {
    gender: 'Male',
    age: '',
    hypertension: '0',
    heart_disease: '0',
    ever_married: 'No',
    work_type: 'Private',
    Residence_type: 'Urban',
    avg_glucose_level: '',
    height: '',
    weight: '',
    smoking_status: 'never smoked',
  }

  const [hyper, setHyper] = useState(() => ({ ...defaultHyper, ...(savedInputs.hyper || {}) }))
  const [hyperResult, setHyperResult] = useState(null)
  const [hyperStatus, setHyperStatus] = useState('')

  const [ischemia, setIschemia] = useState(() => ({ ...defaultIschemia, ...(savedInputs.ischemia || {}) }))
  const [ischemiaResult, setIschemiaResult] = useState(null)
  const [ischemiaStatus, setIschemiaStatus] = useState('')

  const [myocardial, setMyocardial] = useState(() => ({ ...defaultIschemia, ...(savedInputs.myocardial || {}) }))
  const [myocardialResult, setMyocardialResult] = useState(null)
  const [myocardialStatus, setMyocardialStatus] = useState('')

  const [stroke, setStroke] = useState(() => ({ ...defaultStroke, ...(savedInputs.stroke || {}) }))
  const [strokeResult, setStrokeResult] = useState(null)
  const [strokeStatus, setStrokeStatus] = useState('')

  const [arrhythmiaFile, setArrhythmiaFile] = useState(null)
  const [arrhythmiaResult, setArrhythmiaResult] = useState(null)
  const [arrhythmiaStatus, setArrhythmiaStatus] = useState('')

  useEffect(() => {
    const payload = {
      hyper,
      ischemia,
      myocardial,
      stroke,
    }
    localStorage.setItem(INPUTS_STORAGE_KEY, JSON.stringify(payload))
  }, [hyper, ischemia, myocardial, stroke])

  const submitHypertension = async () => {
    setHyperStatus('')
    const bmiValue = calculateBmi(hyper.height, hyper.weight)
    if (!bmiValue) {
      setHyperStatus('Введите рост и вес для расчета ИМТ.')
      return
    }
    try {
      const payload = {
        male: toNumber(hyper.male),
        age: toNumber(hyper.age),
        currentSmoker: toNumber(hyper.currentSmoker),
        cigsPerDay: toNumber(hyper.cigsPerDay),
        BPMeds: toNumber(hyper.BPMeds),
        diabetes: toNumber(hyper.diabetes),
        totChol: toNumber(hyper.totChol),
        sysBP: toNumber(hyper.sysBP),
        diaBP: toNumber(hyper.diaBP),
        BMI: Number(bmiValue.toFixed(2)),
        heartRate: toNumber(hyper.heartRate),
        glucose: toNumber(hyper.glucose),
      }
      const data = await postJson('/hypertension/predict', payload)
      setHyperResult(data)
      setPrediction('hypertension', data)
      updateProfile({
        age: payload.age,
        bmi: payload.BMI,
        cholesterol: payload.totChol,
      })
    } catch (error) {
      setHyperStatus('Ошибка при запросе. Проверьте данные.')
    }
  }

  const submitIschemia = async () => {
    setIschemiaStatus('')
    try {
      const payload = {
        age: toNumber(ischemia.age),
        sex: toNumber(ischemia.sex),
        cp: toNumber(ischemia.cp),
        trestbps: toNumber(ischemia.trestbps),
        chol: toNumber(ischemia.chol),
        fbs: toNumber(ischemia.fbs),
        restecg: toNumber(ischemia.restecg),
        thalach: toNumber(ischemia.thalach),
        exang: toNumber(ischemia.exang),
        oldpeak: Number(ischemia.oldpeak || 0),
        slope: toNumber(ischemia.slope),
        ca: toNumber(ischemia.ca),
        thal: toNumber(ischemia.thal),
      }
      const data = await postJson('/ischemia/predict', payload)
      setIschemiaResult(data)
      setPrediction('ischemia', data)
      updateProfile({ age: payload.age, cholesterol: payload.chol })
    } catch (error) {
      setIschemiaStatus('Ошибка при запросе. Проверьте данные.')
    }
  }

  const submitMyocardial = async () => {
    setMyocardialStatus('')
    try {
      const payload = {
        age: toNumber(myocardial.age),
        sex: toNumber(myocardial.sex),
        cp: toNumber(myocardial.cp),
        trestbps: toNumber(myocardial.trestbps),
        chol: toNumber(myocardial.chol),
        fbs: toNumber(myocardial.fbs),
        restecg: toNumber(myocardial.restecg),
        thalach: toNumber(myocardial.thalach),
        exang: toNumber(myocardial.exang),
        oldpeak: Number(myocardial.oldpeak || 0),
        slope: toNumber(myocardial.slope),
        ca: toNumber(myocardial.ca),
        thal: toNumber(myocardial.thal),
      }
      const data = await postJson('/myocardial_infarction/predict', payload)
      setMyocardialResult(data)
      setPrediction('myocardial', data)
      updateProfile({ age: payload.age, cholesterol: payload.chol })
    } catch (error) {
      setMyocardialStatus('Ошибка при запросе. Проверьте данные.')
    }
  }

  const submitStroke = async () => {
    setStrokeStatus('')
    const bmiValue = calculateBmi(stroke.height, stroke.weight)
    if (!bmiValue) {
      setStrokeStatus('Введите рост и вес для расчета ИМТ.')
      return
    }
    try {
      const payload = {
        gender: stroke.gender,
        age: toNumber(stroke.age),
        hypertension: toNumber(stroke.hypertension),
        heart_disease: toNumber(stroke.heart_disease),
        ever_married: stroke.ever_married,
        work_type: stroke.work_type,
        Residence_type: stroke.Residence_type,
        avg_glucose_level: Number(stroke.avg_glucose_level || 0),
        bmi: Number(bmiValue.toFixed(2)),
        smoking_status: stroke.smoking_status,
      }
      const data = await postJson('/stroke_disease/predict', payload)
      setStrokeResult(data)
      setPrediction('stroke', data)
      updateProfile({ age: payload.age, bmi: payload.bmi })
    } catch (error) {
      setStrokeStatus('Ошибка при запросе. Проверьте данные.')
    }
  }

  const submitArrhythmia = async () => {
    setArrhythmiaStatus('')
    if (!arrhythmiaFile) {
      setArrhythmiaStatus('Загрузите изображение ЭКГ.')
      return
    }
    try {
      const formData = new FormData()
      formData.append('file', arrhythmiaFile)
      const data = await postForm('/models/arrhythmias', formData)
      const classId = arrhythmiaIdMap[data.class]
      const payload = {
        class_label: data.class,
        class_id: classId,
        confidence: data.confidence,
      }
      setArrhythmiaResult(payload)
      setPrediction('arrhythmia', payload)
    } catch (error) {
      setArrhythmiaStatus('Ошибка при анализе изображения.')
    }
  }

  const hyperBmi = calculateBmi(hyper.height, hyper.weight)
  const strokeBmi = calculateBmi(stroke.height, stroke.weight)

  return (
    <div className="fade-in">
      <h1 className="page-title">Диагностика по пяти моделям</h1>
      <p className="page-subtitle">
        Заполните формы, чтобы получить прогнозы по каждому риску.
      </p>

      <div className="card" style={{ marginBottom: '24px' }}>
        <h3>Гипертония (Random Forest)</h3>
        <div className="form-grid">
          <label className="field">
            Пол (1 - мужчина, 0 - женщина)
            <select value={hyper.male} onChange={(event) => setHyper({ ...hyper, male: event.target.value })}>
              <option value="1">Мужчина</option>
              <option value="0">Женщина</option>
            </select>
          </label>
          <label className="field">
            Возраст
            <input value={hyper.age} onChange={(event) => setHyper({ ...hyper, age: event.target.value })} />
          </label>
          <label className="field">
            Курите сейчас?
            <select value={hyper.currentSmoker} onChange={(event) => setHyper({ ...hyper, currentSmoker: event.target.value })}>
              <option value="1">Да</option>
              <option value="0">Нет</option>
            </select>
          </label>
          <label className="field">
            Сигарет в день
            <input value={hyper.cigsPerDay} onChange={(event) => setHyper({ ...hyper, cigsPerDay: event.target.value })} />
          </label>
          <label className="field">
            Принимаете препараты от давления?
            <select value={hyper.BPMeds} onChange={(event) => setHyper({ ...hyper, BPMeds: event.target.value })}>
              <option value="1">Да</option>
              <option value="0">Нет</option>
            </select>
          </label>
          <label className="field">
            Диабет
            <select value={hyper.diabetes} onChange={(event) => setHyper({ ...hyper, diabetes: event.target.value })}>
              <option value="1">Да</option>
              <option value="0">Нет</option>
            </select>
          </label>
          <label className="field">
            Общий холестерин
            <input value={hyper.totChol} onChange={(event) => setHyper({ ...hyper, totChol: event.target.value })} />
          </label>
          <label className="field">
            Систолическое давление
            <input value={hyper.sysBP} onChange={(event) => setHyper({ ...hyper, sysBP: event.target.value })} />
          </label>
          <label className="field">
            Диастолическое давление
            <input value={hyper.diaBP} onChange={(event) => setHyper({ ...hyper, diaBP: event.target.value })} />
          </label>
          <label className="field">
            Рост (см)
            <input value={hyper.height} onChange={(event) => setHyper({ ...hyper, height: event.target.value })} />
          </label>
          <label className="field">
            Вес (кг)
            <input value={hyper.weight} onChange={(event) => setHyper({ ...hyper, weight: event.target.value })} />
          </label>
          <label className="field">
            ИМТ (расчет)
            <input value={hyperBmi ? hyperBmi.toFixed(1) : ''} readOnly />
          </label>
          <label className="field">
            Частота сердцебиения
            <input value={hyper.heartRate} onChange={(event) => setHyper({ ...hyper, heartRate: event.target.value })} />
          </label>
          <label className="field">
            Глюкоза
            <input value={hyper.glucose} onChange={(event) => setHyper({ ...hyper, glucose: event.target.value })} />
          </label>
        </div>
        <div style={{ marginTop: '16px' }}>
          <button className="button" onClick={submitHypertension}>Получить прогноз</button>
          {hyperStatus && <div className="muted" style={{ marginTop: '8px' }}>{hyperStatus}</div>}
          <ResultBlock result={hyperResult} />
        </div>
      </div>

      <div className="split">
        <div className="card">
          <h3>Ишемия (Random Forest)</h3>
          <div className="form-grid">
            <label className="field">Возраст
              <input value={ischemia.age} onChange={(event) => setIschemia({ ...ischemia, age: event.target.value })} />
            </label>
            <label className="field">Пол (1 - мужчина, 0 - женщина)
              <select value={ischemia.sex} onChange={(event) => setIschemia({ ...ischemia, sex: event.target.value })}>
                <option value="1">Мужчина</option>
                <option value="0">Женщина</option>
              </select>
            </label>
            <label className="field">Тип боли в груди (cp)
              <select value={ischemia.cp} onChange={(event) => setIschemia({ ...ischemia, cp: event.target.value })}>
                <option value="1">1 - типичная стенокардия (все критерии присутствуют)</option>
                <option value="2">2 - атипичная стенокардия (выполняются 2 из 3 критериев)</option>
                <option value="3">3 - неангинозная боль (выполняется меньше 1 критерия)</option>
              </select>
            </label>
            <label className="field">Давление в покое (trestbps)
              <input value={ischemia.trestbps} onChange={(event) => setIschemia({ ...ischemia, trestbps: event.target.value })} />
            </label>
            <label className="field">Холестерин (chol)
              <input value={ischemia.chol} onChange={(event) => setIschemia({ ...ischemia, chol: event.target.value })} />
            </label>
            <label className="field">Сахар натощак &gt; 120
              <select value={ischemia.fbs} onChange={(event) => setIschemia({ ...ischemia, fbs: event.target.value })}>
                <option value="1">Да</option>
                <option value="0">Нет</option>
              </select>
            </label>
            <label className="field">ЭКГ (restecg)
              <input value={ischemia.restecg} onChange={(event) => setIschemia({ ...ischemia, restecg: event.target.value })} />
            </label>
            <label className="field">Макс пульс (thalach)
              <input value={ischemia.thalach} onChange={(event) => setIschemia({ ...ischemia, thalach: event.target.value })} />
            </label>
            <label className="field">Боль при нагрузке (exang)
              <select value={ischemia.exang} onChange={(event) => setIschemia({ ...ischemia, exang: event.target.value })}>
                <option value="1">Да</option>
                <option value="0">Нет</option>
              </select>
            </label>
            <label className="field">Изменение сердца при нагрузке
              <input value={ischemia.oldpeak} onChange={(event) => setIschemia({ ...ischemia, oldpeak: event.target.value })} />
            </label>
            <label className="field">Наклон линии ST
              <select value={ischemia.slope} onChange={(event) => setIschemia({ ...ischemia, slope: event.target.value })}>
                <option value="0">0 - нисходящий</option>
                <option value="1">1 - ровный</option>
                <option value="2">2 - восходящий</option>
              </select>
            </label>
            <label className="field">Количество сосудов (ca)
              <input value={ischemia.ca} onChange={(event) => setIschemia({ ...ischemia, ca: event.target.value })} />
            </label>
            <label className="field">Кровоснабжение сердца
              <select value={ischemia.thal} onChange={(event) => setIschemia({ ...ischemia, thal: event.target.value })}>
                <option value="1">1 - нормально</option>
                <option value="2">2 - есть проблема (исправимая)</option>
                <option value="3">3 - серьёзная проблема</option>
              </select>
            </label>
          </div>
          <div style={{ marginTop: '16px' }}>
            <button className="button" onClick={submitIschemia}>Получить прогноз</button>
            {ischemiaStatus && <div className="muted" style={{ marginTop: '8px' }}>{ischemiaStatus}</div>}
            <ResultBlock result={ischemiaResult} />
          </div>
        </div>

        <div className="card">
          <h3>Инфаркт миокарда (Random Forest)</h3>
          <div className="form-grid">
            <label className="field">Возраст
              <input value={myocardial.age} onChange={(event) => setMyocardial({ ...myocardial, age: event.target.value })} />
            </label>
            <label className="field">Пол (1 - мужчина, 0 - женщина)
              <select value={myocardial.sex} onChange={(event) => setMyocardial({ ...myocardial, sex: event.target.value })}>
                <option value="1">Мужчина</option>
                <option value="0">Женщина</option>
              </select>
            </label>
            <label className="field">Тип боли в груди (cp)
              <select value={myocardial.cp} onChange={(event) => setMyocardial({ ...myocardial, cp: event.target.value })}>
                <option value="1">1 - типичная стенокардия (все критерии присутствуют)</option>
                <option value="2">2 - атипичная стенокардия (выполняются 2 из 3 критериев)</option>
                <option value="3">3 - неангинозная боль (выполняется меньше 1 критерия)</option>
              </select>
            </label>
            <label className="field">Давление в покое (trestbps)
              <input value={myocardial.trestbps} onChange={(event) => setMyocardial({ ...myocardial, trestbps: event.target.value })} />
            </label>
            <label className="field">Холестерин (chol)
              <input value={myocardial.chol} onChange={(event) => setMyocardial({ ...myocardial, chol: event.target.value })} />
            </label>
            <label className="field">Сахар натощак &gt; 120
              <select value={myocardial.fbs} onChange={(event) => setMyocardial({ ...myocardial, fbs: event.target.value })}>
                <option value="1">Да</option>
                <option value="0">Нет</option>
              </select>
            </label>
            <label className="field">ЭКГ (restecg)
              <input value={myocardial.restecg} onChange={(event) => setMyocardial({ ...myocardial, restecg: event.target.value })} />
            </label>
            <label className="field">Макс пульс (thalach)
              <input value={myocardial.thalach} onChange={(event) => setMyocardial({ ...myocardial, thalach: event.target.value })} />
            </label>
            <label className="field">Боль при нагрузке (exang)
              <select value={myocardial.exang} onChange={(event) => setMyocardial({ ...myocardial, exang: event.target.value })}>
                <option value="1">Да</option>
                <option value="0">Нет</option>
              </select>
            </label>
            <label className="field">Изменение сердца при нагрузке
              <input value={myocardial.oldpeak} onChange={(event) => setMyocardial({ ...myocardial, oldpeak: event.target.value })} />
            </label>
            <label className="field">Наклон линии ST
              <select value={myocardial.slope} onChange={(event) => setMyocardial({ ...myocardial, slope: event.target.value })}>
                <option value="0">0 - нисходящий</option>
                <option value="1">1 - ровный</option>
                <option value="2">2 - восходящий</option>
              </select>
            </label>
            <label className="field">Количество сосудов (ca)
              <input value={myocardial.ca} onChange={(event) => setMyocardial({ ...myocardial, ca: event.target.value })} />
            </label>
            <label className="field">Кровоснабжение сердца
              <select value={myocardial.thal} onChange={(event) => setMyocardial({ ...myocardial, thal: event.target.value })}>
                <option value="1">1 - нормально</option>
                <option value="2">2 - есть проблема (исправимая)</option>
                <option value="3">3 - серьёзная проблема</option>
              </select>
            </label>
          </div>
          <div style={{ marginTop: '16px' }}>
            <button className="button" onClick={submitMyocardial}>Получить прогноз</button>
            {myocardialStatus && <div className="muted" style={{ marginTop: '8px' }}>{myocardialStatus}</div>}
            <ResultBlock result={myocardialResult} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <h3>Инсульт (Random Forest)</h3>
        <div className="form-grid">
          <label className="field">Пол
            <select value={stroke.gender} onChange={(event) => setStroke({ ...stroke, gender: event.target.value })}>
              <option value="Male">Мужчина</option>
              <option value="Female">Женщина</option>
            </select>
          </label>
          <label className="field">Возраст
            <input value={stroke.age} onChange={(event) => setStroke({ ...stroke, age: event.target.value })} />
          </label>
          <label className="field">Гипертония
            <select value={stroke.hypertension} onChange={(event) => setStroke({ ...stroke, hypertension: event.target.value })}>
              <option value="1">Да</option>
              <option value="0">Нет</option>
            </select>
          </label>
          <label className="field">Болезнь сердца
            <select value={stroke.heart_disease} onChange={(event) => setStroke({ ...stroke, heart_disease: event.target.value })}>
              <option value="1">Да</option>
              <option value="0">Нет</option>
            </select>
          </label>
          <label className="field">Состоит в браке
            <select value={stroke.ever_married} onChange={(event) => setStroke({ ...stroke, ever_married: event.target.value })}>
              <option value="Yes">Да</option>
              <option value="No">Нет</option>
            </select>
          </label>
          <label className="field">Тип занятости
            <select value={stroke.work_type} onChange={(event) => setStroke({ ...stroke, work_type: event.target.value })}>
              <option value="Private">Частный сектор</option>
              <option value="Self-employed">Самозанятый</option>
              <option value="Govt_job">Госслужба</option>
              <option value="children">Дети</option>
              <option value="Never_worked">Не работал</option>
            </select>
          </label>
          <label className="field">Тип проживания
            <select value={stroke.Residence_type} onChange={(event) => setStroke({ ...stroke, Residence_type: event.target.value })}>
              <option value="Urban">Город</option>
              <option value="Rural">Село</option>
            </select>
          </label>
          <label className="field">Средний уровень глюкозы
            <input value={stroke.avg_glucose_level} onChange={(event) => setStroke({ ...stroke, avg_glucose_level: event.target.value })} />
          </label>
          <label className="field">Рост (см)
            <input value={stroke.height} onChange={(event) => setStroke({ ...stroke, height: event.target.value })} />
          </label>
          <label className="field">Вес (кг)
            <input value={stroke.weight} onChange={(event) => setStroke({ ...stroke, weight: event.target.value })} />
          </label>
          <label className="field">ИМТ (расчет)
            <input value={strokeBmi ? strokeBmi.toFixed(1) : ''} readOnly />
          </label>
          <label className="field">Статус курения
            <select value={stroke.smoking_status} onChange={(event) => setStroke({ ...stroke, smoking_status: event.target.value })}>
              <option value="never smoked">Никогда</option>
              <option value="formerly smoked">Ранее курил</option>
              <option value="smokes">Курит</option>
              <option value="Unknown">Неизвестно</option>
            </select>
          </label>
        </div>
        <div style={{ marginTop: '16px' }}>
          <button className="button" onClick={submitStroke}>Получить прогноз</button>
          {strokeStatus && <div className="muted" style={{ marginTop: '8px' }}>{strokeStatus}</div>}
          <ResultBlock result={strokeResult} />
        </div>
      </div>

      <div className="card" style={{ marginTop: '24px' }}>
        <h3>Аритмии по фото ЭКГ (CNN)</h3>
        <p className="muted">
          Классы: N - норма, S - суправентрикулярная, V - желудочковая,
          F - фьюжн-ритм, Q - неопределенный.
        </p>
        <div className="form-grid">
          <label className="field">
            Загрузите изображение ЭКГ
            <input type="file" accept="image/*" onChange={(event) => setArrhythmiaFile(event.target.files?.[0] || null)} />
          </label>
        </div>
        <div style={{ marginTop: '16px' }}>
          <button className="button" onClick={submitArrhythmia}>Получить прогноз</button>
          {arrhythmiaStatus && <div className="muted" style={{ marginTop: '8px' }}>{arrhythmiaStatus}</div>}
          {arrhythmiaResult && (
            <div className="card" style={{ boxShadow: 'none', marginTop: '12px' }}>
              <div className="badge">Результат</div>
              <div style={{ fontSize: '18px', fontWeight: 700 }}>
                {arrhythmiaResult.class_label} — {arrhythmiaDescriptions[arrhythmiaResult.class_label]}
              </div>
              <div className="muted">Уверенность: {(arrhythmiaResult.confidence * 100).toFixed(1)}%</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Predictions
