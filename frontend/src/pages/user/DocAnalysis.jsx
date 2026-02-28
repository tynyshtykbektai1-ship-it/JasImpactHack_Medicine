import { useState } from 'react'
import { postForm } from '../../lib/api.js'
import { Document, Packer, Paragraph, HeadingLevel } from 'docx'

function DocAnalysis() {
  const [file, setFile] = useState(null)
  const [result, setResult] = useState(null)
  const [status, setStatus] = useState('')

  const handleAnalyze = async () => {
    setStatus('')
    if (!file) {
      setStatus('Пожалуйста, загрузите файл.')
      return
    }
    try {
      const formData = new FormData()
      formData.append('file', file)
      const data = await postForm('/doc/analyzedocuments', formData)
      setResult(data)
    } catch (error) {
      setStatus('Не удалось выполнить анализ. Попробуйте позже.')
    }
  }

  const downloadDoc = async () => {
    if (!result?.analysis) return
    const analysis = result.analysis
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              text: 'MedGuide AI · Анализ документа',
              heading: HeadingLevel.HEADING_1,
            }),
            new Paragraph(`Файл: ${result.filename || '—'}`),
            new Paragraph(`Тип: ${result.mime_type || '—'}`),
            new Paragraph(''),
            new Paragraph({ text: 'Краткое резюме', heading: HeadingLevel.HEADING_2 }),
            new Paragraph(analysis.short_summary || '—'),
            new Paragraph(''),
            new Paragraph({ text: 'Ключевые выводы', heading: HeadingLevel.HEADING_2 }),
            ...(analysis.key_findings || []).map((item) => new Paragraph(`• ${item}`)),
            new Paragraph(''),
            new Paragraph({ text: 'Возможные риски', heading: HeadingLevel.HEADING_2 }),
            ...(analysis.possible_risks || []).map((item) => new Paragraph(`• ${item}`)),
            new Paragraph(''),
            new Paragraph({ text: 'Следующие шаги', heading: HeadingLevel.HEADING_2 }),
            ...(analysis.recommended_next_steps || []).map((item) => new Paragraph(`• ${item}`)),
            new Paragraph(''),
            new Paragraph(`Уверенность: ${analysis.confidence || '—'}`),
          ],
        },
      ],
    })
    const blob = await Packer.toBlob(doc)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'medical-analysis.docx'
    link.click()
    URL.revokeObjectURL(url)
  }

  const analysis = result?.analysis

  return (
    <div className="fade-in">
      <h1 className="page-title">Понятный анализ документов</h1>
      <p className="page-subtitle">
        Загрузите снимок или PDF, чтобы получить понятное объяснение.
      </p>
      <div className="card">
        <div className="form-grid">
          <label className="field">
            Файл (PDF, JPEG, PNG)
            <input type="file" onChange={(event) => setFile(event.target.files?.[0] || null)} />
          </label>
        </div>
        <div style={{ marginTop: '16px' }}>
          <button className="button" onClick={handleAnalyze}>Анализировать документ</button>
          {status && <div className="muted" style={{ marginTop: '8px' }}>{status}</div>}
        </div>
      </div>

      {analysis && (
        <div className="card" style={{ marginTop: '24px' }}>
          <h3>Результат</h3>
          <p className="muted">Краткое резюме: {analysis.short_summary}</p>
          <div className="panel-grid">
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Ключевые выводы</h4>
              <ul className="list">
                {(analysis.key_findings || []).map((item, index) => (
                  <li key={`finding-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Риски</h4>
              <ul className="list">
                {(analysis.possible_risks || []).map((item, index) => (
                  <li key={`risk-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="card" style={{ boxShadow: 'none' }}>
              <h4>Рекомендации</h4>
              <ul className="list">
                {(analysis.recommended_next_steps || []).map((item, index) => (
                  <li key={`step-${index}`}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
          <div style={{ marginTop: '16px' }}>
            <button className="button secondary" onClick={downloadDoc}>Скачать Word-отчет</button>
          </div>
        </div>
      )}
    </div>
  )
}

export default DocAnalysis
