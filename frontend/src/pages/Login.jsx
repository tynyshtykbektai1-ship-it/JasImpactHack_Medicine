import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { setAuth } from '../lib/storage.js'

const DEMO_USERS = [
  {
    login: 'Dair',
    password: 'Dair123',
    role: 'user',
    name: 'Дайр',
    userId: 1,
  },
  {
    login: 'Doctor',
    password: 'Doctor123',
    role: 'doctor',
    name: 'Доктор',
    userId: 900,
  },
]

function Login() {
  const navigate = useNavigate()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const found = DEMO_USERS.find(
      (user) => user.login === login && user.password === password
    )
    if (!found) {
      setError('Неверный логин или пароль')
      return
    }
    setAuth({ role: found.role, name: found.name, userId: found.userId })
    navigate(found.role === 'doctor' ? '/doctor' : '/user')
  }

  return (
    <div className="content" style={{ minHeight: '100vh' }}>
      <div className="hero">
        <div>
          <div className="badge">Кейс 3 · Предиктивная диагностика</div>
          <h1 className="page-title">MedGuide AI</h1>
          <p className="page-subtitle">
            Прототип системы раннего выявления сердечно-сосудистых рисков с помощью
            пяти моделей и медицинского анализа.
          </p>
          <div className="card hero-card">
            <strong>Демо доступ</strong>
            <ul className="list">
              <li>Пациент: Dair / Dair123</li>
              <li>Медслужащий: Doctor / Doctor123</li>
            </ul>
          </div>
        </div>
        <div className="card">
          <h3>Войти в систему</h3>
          <p className="muted">Для прототипа используйте демо-учетные данные.</p>
          <form className="form-grid" onSubmit={handleSubmit}>
            <label className="field">
              Логин
              <input value={login} onChange={(event) => setLogin(event.target.value)} />
            </label>
            <label className="field">
              Пароль
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {error && <div className="muted" style={{ color: '#b84c4c' }}>{error}</div>}
            <button className="button" type="submit">Войти</button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Login
