import { useState } from 'react'
import { postJson } from '../lib/api.js'

const starterMessages = [
  {
    role: 'bot',
    text: 'Здравствуйте! Я MedGuide AI. Спросите про анализы, симптомы или как подготовиться к визиту к врачу.',
  },
]

function ChatbotWidget() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState(starterMessages)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const sendMessage = async () => {
    const trimmed = input.trim()
    if (!trimmed) return
    const nextMessages = [...messages, { role: 'user', text: trimmed }]
    setMessages(nextMessages)
    setInput('')
    setLoading(true)
    try {
      const data = await postJson('/chat', { message: trimmed })
      setMessages((prev) => [...prev, { role: 'bot', text: data.response }])
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        { role: 'bot', text: 'Не удалось получить ответ. Попробуйте еще раз.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chatbot">
      {open && (
        <div className="chatbot-panel">
          <div className="chatbot-header">MedGuide AI</div>
          <div className="chatbot-messages">
            {messages.map((msg, index) => (
              <div
                key={`${msg.role}-${index}`}
                className={`chatbot-bubble ${msg.role === 'user' ? 'user' : ''}`}
              >
                {msg.text}
              </div>
            ))}
            {loading && <div className="chatbot-bubble">Печатает...</div>}
          </div>
          <div className="chatbot-input">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ваш вопрос"
            />
            <button className="button" onClick={sendMessage}>Отправить</button>
          </div>
        </div>
      )}
      <button className="chatbot-button" onClick={() => setOpen((prev) => !prev)}>
        {open ? '×' : '💬'}
      </button>
    </div>
  )
}

export default ChatbotWidget
