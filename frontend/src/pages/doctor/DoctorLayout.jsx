import { Outlet } from 'react-router-dom'
import Sidebar from '../../components/Sidebar.jsx'
import ChatbotWidget from '../../components/ChatbotWidget.jsx'

const items = [
  { to: '/doctor', label: 'Карточки пациентов', hint: 'Проверка' },
]

function DoctorLayout() {
  return (
    <div className="app-shell">
      <Sidebar title="MedGuide" subtitle="Медслужащий" items={items} />
      <main className="content">
        <Outlet />
      </main>
      <ChatbotWidget />
    </div>
  )
}

export default DoctorLayout
