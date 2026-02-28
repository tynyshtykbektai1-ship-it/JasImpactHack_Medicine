import { Outlet } from 'react-router-dom'
import Sidebar from '../../components/Sidebar.jsx'
import ChatbotWidget from '../../components/ChatbotWidget.jsx'

const items = [
  { to: '/user', label: 'Обзор', hint: 'Главная' },
  { to: '/user/predictions', label: 'Диагностика', hint: '5 моделей' },
  { to: '/user/documents', label: 'Документы', hint: 'Анализ' },
  { to: '/user/plan', label: 'План', hint: 'Персональный' },
]

function UserLayout() {
  return (
    <div className="app-shell">
      <Sidebar title="MedGuide" subtitle="Пациент" items={items} />
      <main className="content">
        <Outlet />
      </main>
      <ChatbotWidget />
    </div>
  )
}

export default UserLayout
