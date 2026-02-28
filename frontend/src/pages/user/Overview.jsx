import { getProfile } from '../../lib/storage.js'

function Overview() {
  const profile = getProfile()
  const predictions = profile.predictions || {}
  const modelsCount = Object.keys(predictions).length

  return (
    <div className="fade-in">
      <div className="hero">
        <div>
          <div className="badge">Персональная диагностика</div>
          <h1 className="page-title">Ваш кардиопортрет</h1>
          <p className="page-subtitle">
            Используйте пять моделей, чтобы заранее понять риски и получить план,
            подтвержденный врачом.
          </p>
          <div className="tag-grid">
            <span className="status-pill">Ишемия</span>
            <span className="status-pill">Инфаркт</span>
            <span className="status-pill">Гипертония</span>
            <span className="status-pill">Инсульт</span>
            <span className="status-pill">Аритмии (фото)</span>
          </div>
        </div>
        <div className="card hero-card">
          <h3>Текущий прогресс</h3>
          <p className="muted">Соберите результаты моделей и сформируйте план.</p>
          <div className="panel-grid" style={{ marginTop: '16px' }}>
            <div className="card" style={{ boxShadow: 'none' }}>
              <div className="badge">Модели</div>
              <h3>{modelsCount} / 5</h3>
              <div className="muted">Заполнено</div>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <div className="badge">ИМТ</div>
              <h3>{profile.bmi ? profile.bmi.toFixed(1) : '—'}</h3>
              <div className="muted">Последнее значение</div>
            </div>
          </div>
        </div>
      </div>
      <div className="panel-grid">
        <div className="card">
          <h3>Что дальше</h3>
          <ul className="list">
            <li>Пройдите диагностику в разделе «Диагностика»</li>
            <li>Загрузите меддокументы для понятного объяснения</li>
            <li>Отправьте результаты на проверку врачу</li>
          </ul>
        </div>
        <div className="card">
          <h3>Безопасность</h3>
          <p className="muted">
            Это прототип. Результаты не являются медицинским диагнозом.
            При сильной боли в груди, одышке, потере сознания звоните 103/112.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Overview
