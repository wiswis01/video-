import { useState, useRef, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useLocation } from 'react-router-dom'
import { addMessage, addOutput, setThreadId as setStoreThreadId } from '../store/videoSlice'
import ReactMarkdown from 'react-markdown'

function Video() {
  const { videoUrl, threadId: storedThreadId, messages, outputs } = useSelector((state) => state.video)
  const dispatch = useDispatch()
  const location = useLocation()
  const [inputValue, setInputValue] = useState('')
  const [threadId, setThreadId] = useState(storedThreadId)
  const [loading, setLoading] = useState(false)
  const [isResumed, setIsResumed] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)
  const [isDrawing, setIsDrawing] = useState(false)
  const [drawColor, setDrawColor] = useState('#4ec9b0')
  const [brushSize, setBrushSize] = useState(3)
  const messagesEndRef = useRef(null)
  const outputEndRef = useRef(null)
  const inputRef = useRef(null)
  const videoAddedRef = useRef(false)
  const canvasRef = useRef(null)
  const isDrawingRef = useRef(false)
  const videoContainerRef = useRef(null)

  // Extract YouTube video ID from URL
  const getYouTubeVideoId = (url) => {
    if (!url) return null
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
    const match = url.match(regExp)
    return (match && match[2].length === 11) ? match[2] : null
  }

  const videoId = getYouTubeVideoId(videoUrl)

  // Parse markdown bold (**text**) to actual bold elements
  const renderFormattedText = (text) => {
    if (!text) return null
    const parts = text.split(/(\*\*[^*]+\*\*)/g)
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} style={{ fontWeight: 600, color: '#ffffff' }}>{part.slice(2, -2)}</strong>
      }
      return part
    })
  }

  const scrollToBottom = (ref) => {
    ref?.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom(messagesEndRef)
  }, [messages, loading])

  useEffect(() => {
    scrollToBottom(outputEndRef)
  }, [outputs])

  // Add video to outputs when videoUrl is set
  useEffect(() => {
    if (videoUrl && videoId && !videoAddedRef.current) {
      dispatch(addOutput({ type: 'video', videoId, url: videoUrl }))
      videoAddedRef.current = true
    }
    // Reset when videoUrl changes
    if (!videoUrl) {
      videoAddedRef.current = false
    }
  }, [videoUrl, videoId, dispatch])

  // Check for resumed thread from location state
  useEffect(() => {
    const resumeThread = location.state?.resumeThread
    if (resumeThread && !isResumed) {
      setThreadId(resumeThread.thread_id)
      setIsResumed(true)
      dispatch(addOutput({
        type: 'info',
        content: `Resumed session: "${resumeThread.title}"\nYou can continue the conversation from where you left off.`
      }))
    }
  }, [location.state, isResumed, dispatch])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (inputValue.trim()) {
      const message = inputValue.trim()
      dispatch(addMessage({ text: message, type: 'user' }))
      setInputValue('')
      inputRef.current?.focus()

      // If no threadId exists, initialize the conversation first
      if (!threadId) {
        if (!videoUrl) {
          dispatch(addMessage({ text: "Error: No video URL provided.", type: 'ai' }))
          return
        }

        setLoading(true)
        console.group('Video Chat Init Request')
        console.log('Endpoint: /analyze (init)')
        console.log('Prompt:', message)

        try {
          // Initialize with the user's first message as the prompt
          const payload = {
            url: videoUrl,
            user_prompt: message,
          }
          console.log('Payload:', payload)

          const response = await fetch('http://localhost:8000/analyze', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          })

          console.log('Response Status:', response.status)

          let data
          const text = await response.text()
          console.log('Raw Response Body:', text)

          try {
            data = JSON.parse(text)
            console.log('Parsed Response Data:', data)
          } catch (e) {
            console.error('Failed to parse init response JSON:', e)
            throw new Error(`Server returned non-JSON response: ${text.substring(0, 100)}...`)
          }

          console.groupEnd()

          if (response.ok) {
            setThreadId(data.thread_id)
            dispatch(addOutput({ type: 'analysis', content: data.response, prompt: message }))
          } else {
            console.error('Init API Error:', data)
            const errorDetail = data.detail || "Failed to analyze video"
            dispatch(addMessage({ text: `Error (${response.status}): ${errorDetail}`, type: 'ai' }))
          }
        } catch (error) {
          console.groupEnd()
          console.error('Init Fetch Error:', error)
          let errorMessage = `Error: ${error.message}`

          if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
            errorMessage = "Error connecting to server. Please ensure the backend is running on http://localhost:8000"
          }
          dispatch(addMessage({ text: errorMessage, type: 'ai' }))
        } finally {
          setLoading(false)
        }
        return
      }

      setLoading(true)
      console.group('Chat Request')
      console.log('Endpoint: /chat')
      console.log('Thread ID:', threadId)

      try {
        const payload = {
          thread_id: threadId,
          message: message,
        }
        console.log('Payload:', payload)

        const response = await fetch('http://localhost:8000/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        })

        console.log('Response Status:', response.status)

        let data
        const text = await response.text()
        console.log('Raw Response Body:', text)

        try {
          data = JSON.parse(text)
          console.log('Parsed Response Data:', data)
        } catch (e) {
          console.error('Failed to parse chat response JSON:', e)
          throw new Error(`Server returned non-JSON response: ${text.substring(0, 100)}...`)
        }

        console.groupEnd()

        if (response.ok) {
          // Route chat responses to the Output panel as well
          dispatch(addOutput({ type: 'chat_response', content: data.response, prompt: message }))
        } else {
          console.error('Chat API Error:', data)
          const errorDetail = data.detail || "Failed to get response"
          dispatch(addMessage({ text: `Error (${response.status}): ${errorDetail}`, type: 'ai' }))
        }
      } catch (error) {
        console.groupEnd()
        console.error('Chat Fetch Error:', error)
        let errorMessage = `Error: ${error.message}`

        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
          errorMessage = "Error connecting to server. Please ensure the backend is running on http://localhost:8000"
        }
        dispatch(addMessage({ text: errorMessage, type: 'ai' }))
      } finally {
        setLoading(false)
      }
    }
  }

  const handleExportJSON = () => {
    const exportData = {
      videoUrl,
      messages,
      outputs,
      exportedAt: new Date().toISOString()
    }

    const dataStr = JSON.stringify(exportData, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `video-script-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setShowExportModal(false)
  }

  const handleExportPDF = () => {
    startGlobalPDFExport()
    setShowExportModal(false)
  }

  const handleExportSinglePDF = (output) => {
    // Create a temporary container for PDF generation
    const container = document.createElement('div')
    container.style.padding = '20px'
    container.style.color = '#000000'
    container.style.background = '#ffffff'
    document.body.appendChild(container)

    container.style.background = '#ffffff'
    document.body.appendChild(container)

    // Add User Question
    const questionHeader = document.createElement('h3')
    questionHeader.innerText = 'User Question:'
    questionHeader.style.color = '#007acc'
    container.appendChild(questionHeader)

    const questionText = document.createElement('p')
    questionText.innerText = output.prompt || 'Analysis Request'
    questionText.style.marginBottom = '20px'
    container.appendChild(questionText)

    // Add AI Answer
    const answerHeader = document.createElement('h3')
    answerHeader.innerText = 'AI Answer:'
    answerHeader.style.color = '#4ec9b0'
    container.appendChild(answerHeader)

    // Render Markdown content to HTML string (simple approach for now)
    // For better markdown support in PDF, we'd need to render ReactMarkdown to a string/element
    // safely. Here we'll just put the text content for simplicity or clone the existing DOM node if available.

    // Attempt to find the rendered markdown in the DOM
    const renderedContent = document.getElementById(`output-content-${output.id}`)
    if (renderedContent) {
      const clone = renderedContent.cloneNode(true)
      // Fix styles for PDF (white background)
      clone.style.color = '#000000'
      // Adjust any white prose text to black
      const allElements = clone.querySelectorAll('*')
      allElements.forEach(el => {
        el.style.color = '#000000'
      })
      container.appendChild(clone)
    } else {
      const answerText = document.createElement('div')
      answerText.innerText = output.content
      container.appendChild(answerText)
    }

    // Check if html2pdf is loaded dynamically to avoid bundle size increase
    if (!window.html2pdf) {
      const script = document.createElement('script')
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'
      script.onload = () => generateSinglePDF(container, output)
      document.head.appendChild(script)
    } else {
      generateSinglePDF(container, output)
    }
  }

  // Generates a PDF for a single AI response (User Question + AI Answer)
  // Does NOT include the video thumbnail for single exports per user request
  const generateSinglePDF = (container, output) => {
    // Generate PDF using html2pdf
    // Use high quality JPEG for any images, identifying clean white background
    const opt = {
      margin: [0.5, 0.5, 0.5, 0.5],
      filename: `ai-response-${output.id}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true }, // useCORS is critical for loading external images (like YouTube thumbnails if we added them)
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    }

    window.html2pdf().set(opt).from(container).save().then(() => {
      // Clean up the temporary container from the DOM
      document.body.removeChild(container)
    })
  }

  // Entry point for global PDF export (full chat history)
  const startGlobalPDFExport = () => {
    // Load html2pdf from CDN if not already loaded
    if (!window.html2pdf) {
      const script = document.createElement('script')
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'
      script.onload = () => generateGlobalPDF()
      document.head.appendChild(script)
    } else {
      generateGlobalPDF()
    }
  }

  // REFACTORED: Creates a clean, "white paper" style PDF from the state data
  // Instead of cloning the dark UI, we build a fresh white DOM structure
  // This ensures better readability and consistent styling for printing
  const generateGlobalPDF = () => {
    // Create a temporary container for PDF generation
    const container = document.createElement('div')
    container.style.padding = '20px'
    container.style.color = '#000000'
    container.style.background = '#ffffff'
    container.style.width = '800px' // Fixed width for consistency
    document.body.appendChild(container)

    // Add Title
    const title = document.createElement('h1')
    title.innerText = 'Video Script Analysis'
    title.style.textAlign = 'center'
    title.style.color = '#333'
    title.style.marginBottom = '10px'
    container.appendChild(title)

    const subTitle = document.createElement('p')
    subTitle.innerText = `Source: ${videoUrl || 'Unknown'}`
    subTitle.style.textAlign = 'center'
    subTitle.style.color = '#666'
    subTitle.style.fontSize = '12px'
    subTitle.style.marginBottom = '30px'
    container.appendChild(subTitle)

    // Iterate through outputs and build clean DOM
    outputs.forEach(output => {
      const itemContainer = document.createElement('div')
      itemContainer.style.marginBottom = '30px'
      itemContainer.style.borderBottom = '1px solid #eee'
      itemContainer.style.paddingBottom = '20px'

      if (output.type === 'video' && output.videoId) {
        // Video Thumbnail
        const img = document.createElement('img')
        img.src = `https://img.youtube.com/vi/${output.videoId}/hqdefault.jpg`
        img.style.width = '100%'
        img.style.maxWidth = '500px'
        img.style.display = 'block'
        img.style.margin = '0 auto 10px auto'
        itemContainer.appendChild(img)

        const caption = document.createElement('p')
        caption.innerText = `Video: ${output.url}`
        caption.style.textAlign = 'center'
        caption.style.fontSize = '12px'
        caption.style.color = '#666'
        itemContainer.appendChild(caption)
      } else {
        // Q&A
        if (output.prompt) {
          const qHeader = document.createElement('h3')
          qHeader.innerText = 'User Question:'
          qHeader.style.color = '#007acc'
          qHeader.style.fontSize = '14px'
          qHeader.style.marginTop = '0'
          itemContainer.appendChild(qHeader)

          const qText = document.createElement('p')
          qText.innerText = output.prompt
          qText.style.fontSize = '13px'
          qText.style.marginBottom = '10px'
          itemContainer.appendChild(qText)
        }

        const aHeader = document.createElement('h3')
        aHeader.innerText = 'AI Answer:'
        aHeader.style.color = '#4ec9b0'
        aHeader.style.fontSize = '14px'
        aHeader.style.marginTop = '0'
        itemContainer.appendChild(aHeader)

        // Content - Attempting to clone rendered markdown if available for formatting,
        // else falling back to plain text.
        const renderedContent = document.getElementById(`output-content-${output.id}`)
        if (renderedContent) {
          const clone = renderedContent.cloneNode(true)
          // Remove the timestamp if it was cloned
          const timestamp = clone.querySelector('p.text-xs.text-gray-500') || clone.querySelector('p[style*="color: #808080"]')
          if (timestamp) timestamp.remove()

          // Fix styles for PDF (override dark mode)
          const allElements = clone.querySelectorAll('*')
          allElements.forEach(el => {
            el.style.color = '#000000'
          })
          clone.style.color = '#000000'
          itemContainer.appendChild(clone)
        } else {
          const aText = document.createElement('div')
          aText.innerText = output.content
          itemContainer.appendChild(aText)
        }
      }
      container.appendChild(itemContainer)
    })

    const opt = {
      margin: [0.5, 0.5, 0.5, 0.5],
      filename: `video-script-${new Date().toISOString().split('T')[0]}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, backgroundColor: '#ffffff', useCORS: true },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    }

    window.html2pdf().set(opt).from(container).save().then(() => {
      document.body.removeChild(container)
    })
  }

  const handleExportPPT = () => {
    // Load PptxGenJS from CDN if not already loaded
    if (!window.PptxGenJS) {
      const script = document.createElement('script')
      script.src = 'https://cdn.jsdelivr.net/gh/gitbrent/PptxGenJS@3.12.0/dist/pptxgen.bundle.js'
      script.onload = () => generatePPT()
      document.head.appendChild(script)
    } else {
      generatePPT()
    }
    setShowExportModal(false)
  }

  const generatePPT = () => {
    const pptx = new window.PptxGenJS()
    pptx.author = 'Video Script Generator'
    pptx.title = 'Video Script'
    pptx.subject = videoUrl || 'Video Analysis'

    // Get AI outputs (analysis and chat responses)
    // We filter for only the text content, ignoring the video embed blocks for slides
    const aiOutputs = outputs.filter(o => o.type === 'analysis' || o.type === 'chat_response')
    if (aiOutputs.length === 0) {
      alert('No AI responses to export')
      return
    }

    // Title slide
    let slide = pptx.addSlide()
    slide.addText('Video Script', {
      x: 0.5, y: 2, w: 9, h: 1.5,
      fontSize: 44, bold: true, color: '363636',
      align: 'center'
    })
    slide.addText(videoUrl || 'Video Analysis', {
      x: 0.5, y: 3.5, w: 9, h: 0.5,
      fontSize: 14, color: '666666',
      align: 'center'
    })
    slide.addText(new Date().toLocaleDateString(), {
      x: 0.5, y: 4.2, w: 9, h: 0.3,
      fontSize: 12, color: '999999',
      align: 'center'
    })

    // Parse each AI output into slides
    aiOutputs.forEach((output) => {
      const text = output.content || ''
      const lines = text.split('\n').filter(l => l.trim())

      // Split into chunks for multiple slides if needed
      const maxLinesPerSlide = 8
      for (let i = 0; i < lines.length; i += maxLinesPerSlide) {
        const chunk = lines.slice(i, i + maxLinesPerSlide)
        slide = pptx.addSlide()

        // Find title (first line with ** or # or all caps)
        let title = 'Script Content'
        let contentStart = 0
        if (chunk[0]) {
          const firstLine = chunk[0].replace(/[*#]/g, '').trim()
          if (firstLine.length < 60) {
            title = firstLine
            contentStart = 1
          }
        }

        slide.addText(title, {
          x: 0.5, y: 0.3, w: 9, h: 0.8,
          fontSize: 28, bold: true, color: '007acc'
        })

        // Add content as bullet points
        const bullets = chunk.slice(contentStart).map(line => ({
          text: line.replace(/^[-*•]\s*/, '').replace(/\*\*/g, ''),
          options: { bullet: true, fontSize: 16, color: '363636' }
        }))

        if (bullets.length > 0) {
          slide.addText(bullets, {
            x: 0.5, y: 1.3, w: 9, h: 4.5,
            valign: 'top'
          })
        }
      }
    })

    // Save the file
    pptx.writeFile({ fileName: `video-script-${new Date().toISOString().split('T')[0]}.pptx` })
  }

  // Drawing functionality - resize canvas to match container
  useEffect(() => {
    const updateCanvasSize = () => {
      const canvas = canvasRef.current
      const container = videoContainerRef.current
      if (!canvas || !container) return

      const rect = container.getBoundingClientRect()
      canvas.width = rect.width
      canvas.height = rect.height
      
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
      }
    }

    updateCanvasSize()
    window.addEventListener('resize', updateCanvasSize)
    return () => window.removeEventListener('resize', updateCanvasSize)
  }, [outputs, isDrawing])

  const startDrawing = (e) => {
    if (!isDrawing) return
    e.preventDefault()
    isDrawingRef.current = true
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX)
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY)
    if (!clientX || !clientY) return

    const x = clientX - rect.left
    const y = clientY - rect.top

    const ctx = canvas.getContext('2d')
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const draw = (e) => {
    if (!isDrawingRef.current || !isDrawing) return
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX)
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY)
    if (!clientX || !clientY) return

    const x = clientX - rect.left
    const y = clientY - rect.top

    const ctx = canvas.getContext('2d')
    ctx.strokeStyle = drawColor
    ctx.lineWidth = brushSize
    ctx.lineTo(x, y)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(x, y)
  }

  const stopDrawing = (e) => {
    if (e) e.preventDefault()
    isDrawingRef.current = false
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.beginPath()
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  const colors = ['#4ec9b0', '#ff6b6b', '#4dabf7', '#ffd43b', '#51cf66', '#ff922b', '#ffffff', '#000000']

  return (
    <div
      className="h-screen flex flex-col"
      style={{
        backgroundColor: '#1e1e1e',
        fontFamily: "'Poppins', sans-serif"
      }}
    >
      {/* Top Bar */}
      <div
        className="h-12 flex items-center justify-between px-4 border-b"
        style={{
          backgroundColor: '#252526',
          borderColor: '#3e3e42'
        }}
      >
        <span style={{ color: '#cccccc', fontSize: '14px' }}>
          {videoUrl || 'No video URL'}
        </span>
        <div style={{ display: 'flex', flexDirection: 'row', gap: '8px' }}>
          <button
            onClick={() => setShowExportModal(true)}
            className="px-4 py-1.5 rounded text-sm font-medium transition-all flex items-center gap-2"
            style={{
              backgroundColor: '#007acc',
              color: '#ffffff',
              fontFamily: "'Poppins', sans-serif",
              border: 'none',
              fontSize: '13px'
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = '#005a9e'
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = '#007acc'
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
              <polyline points="7 10 12 15 17 10"></polyline>
              <line x1="12" y1="15" x2="12" y2="3"></line>
            </svg>
            Export
          </button>
        </div>
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <div
          onClick={() => setShowExportModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#252526',
              borderRadius: '8px',
              padding: '24px',
              minWidth: '320px',
              border: '1px solid #3e3e42',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ color: '#cccccc', fontSize: '16px', fontWeight: 600, margin: 0 }}>
                Export Options
              </h3>
              <button
                onClick={() => setShowExportModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#808080',
                  cursor: 'pointer',
                  fontSize: '20px',
                  padding: '0',
                  width: '24px',
                  height: '24px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onMouseEnter={(e) => {
                  e.target.style.color = '#cccccc'
                }}
                onMouseLeave={(e) => {
                  e.target.style.color = '#808080'
                }}
              >
                ×
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button
                onClick={handleExportJSON}
                className="px-4 py-3 rounded text-sm font-medium transition-all flex items-center gap-3 w-full"
                style={{
                  backgroundColor: '#007acc',
                  color: '#ffffff',
                  fontFamily: "'Poppins', sans-serif",
                  border: 'none',
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#005a9e'
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = '#007acc'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                Export as JSON
              </button>
              <button
                onClick={handleExportPDF}
                className="px-4 py-3 rounded text-sm font-medium transition-all flex items-center gap-3 w-full"
                style={{
                  backgroundColor: '#d63384',
                  color: '#ffffff',
                  fontFamily: "'Poppins', sans-serif",
                  border: 'none',
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#a61e5c'
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = '#d63384'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                </svg>
                Export as PDF
              </button>
              <button
                onClick={handleExportPPT}
                className="px-4 py-3 rounded text-sm font-medium transition-all flex items-center gap-3 w-full"
                style={{
                  backgroundColor: '#d35400',
                  color: '#ffffff',
                  fontFamily: "'Poppins', sans-serif",
                  border: 'none',
                  fontSize: '14px',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#a04000'
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = '#d35400'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                  <line x1="8" y1="21" x2="16" y2="21"></line>
                  <line x1="12" y1="17" x2="12" y2="21"></line>
                </svg>
                Export as PPT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side - Output Box */}
        <div
          className="flex-1 flex flex-col border-r"
          style={{
            backgroundColor: '#1e1e1e',
            borderColor: '#3e3e42'
          }}
        >
          <div
            className="h-8 flex items-center px-4 border-b"
            style={{
              backgroundColor: '#252526',
              borderColor: '#3e3e42'
            }}
          >
            <span style={{ color: '#cccccc', fontSize: '12px', fontWeight: 500 }}>
              OUTPUT
            </span>
          </div>
          <div
            id="script-output"
            className="flex-1 p-4 overflow-y-auto space-y-4"
            style={{ color: '#cccccc' }}
          >
            {outputs.length === 0 ? (
              <p style={{ color: '#808080', fontSize: '14px', textAlign: 'center', marginTop: '2rem' }}>
                No outputs yet. Enter a video URL to get started!
              </p>
            ) : (
              outputs.map((output) => (
                <div key={output.id} className="space-y-3">
                  {output.type === 'video' && output.videoId ? (
                    // Video embed fills container with drawing overlay
                    <div className="rounded overflow-hidden w-full" style={{ backgroundColor: '#252526' }}>
                      <div className="p-3 border-b flex items-center justify-between" style={{ borderColor: '#3e3e42' }}>
                        <div className="flex-1 min-w-0">
                          <p style={{ color: '#4ec9b0', fontSize: '12px', fontWeight: 500 }}>
                            VIDEO EMBED
                          </p>
                          <p
                            className="mt-1 text-xs truncate"
                            style={{ color: '#808080' }}
                          >
                            {output.url}
                          </p>
                        </div>
                        <button
                          onClick={() => setIsDrawing(!isDrawing)}
                          className="ml-3 px-3 py-1.5 rounded text-xs font-medium transition-all"
                          style={{
                            backgroundColor: isDrawing ? '#4ec9b0' : '#3e3e42',
                            color: isDrawing ? '#1e1e1e' : '#cccccc',
                            border: 'none',
                            cursor: 'pointer'
                          }}
                          onMouseEnter={(e) => {
                            if (!isDrawing) {
                              e.target.style.backgroundColor = '#4e4e52'
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!isDrawing) {
                              e.target.style.backgroundColor = '#3e3e42'
                            }
                          }}
                        >
                          {isDrawing ? '✏️ Drawing' : '✏️ Draw'}
                        </button>
                      </div>
                      <div 
                        ref={videoContainerRef}
                        className="relative" 
                        style={{ paddingBottom: '56.25%', height: 0 }}
                      >
                        <iframe
                          className="absolute top-0 left-0 w-full h-full"
                          src={`https://www.youtube.com/embed/${output.videoId}`}
                          title="YouTube video player"
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          style={{ pointerEvents: isDrawing ? 'none' : 'auto' }}
                        ></iframe>
                        <canvas
                          ref={canvasRef}
                          className="absolute top-0 left-0 w-full h-full"
                          style={{
                            cursor: isDrawing ? 'crosshair' : 'default',
                            pointerEvents: isDrawing ? 'auto' : 'none',
                            zIndex: 10
                          }}
                          onMouseDown={startDrawing}
                          onMouseMove={draw}
                          onMouseUp={stopDrawing}
                          onMouseLeave={stopDrawing}
                          onTouchStart={startDrawing}
                          onTouchMove={draw}
                          onTouchEnd={stopDrawing}
                        />
                      </div>
                      {isDrawing && (
                        <div className="p-3 border-t flex items-center gap-3 flex-wrap" style={{ borderColor: '#3e3e42', backgroundColor: '#2d2d30' }}>
                          <div className="flex items-center gap-2">
                            <span style={{ color: '#cccccc', fontSize: '11px', fontWeight: 500 }}>Color:</span>
                            <div className="flex gap-1.5">
                              {colors.map((color) => (
                                <button
                                  key={color}
                                  onClick={() => setDrawColor(color)}
                                  className="w-6 h-6 rounded-full border-2 transition-all"
                                  style={{
                                    backgroundColor: color,
                                    borderColor: drawColor === color ? '#4ec9b0' : '#3e3e42',
                                    cursor: 'pointer',
                                    boxShadow: drawColor === color ? '0 0 0 2px rgba(78, 201, 176, 0.3)' : 'none'
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span style={{ color: '#cccccc', fontSize: '11px', fontWeight: 500 }}>Size:</span>
                            <input
                              type="range"
                              min="1"
                              max="10"
                              value={brushSize}
                              onChange={(e) => setBrushSize(parseInt(e.target.value))}
                              className="w-20"
                              style={{ cursor: 'pointer' }}
                            />
                            <span style={{ color: '#808080', fontSize: '11px', minWidth: '20px' }}>{brushSize}px</span>
                          </div>
                          <button
                            onClick={clearCanvas}
                            className="px-3 py-1.5 rounded text-xs font-medium transition-all"
                            style={{
                              backgroundColor: '#3e3e42',
                              color: '#cccccc',
                              border: 'none',
                              cursor: 'pointer',
                              marginLeft: 'auto'
                            }}
                            onMouseEnter={(e) => {
                              e.target.style.backgroundColor = '#4e4e52'
                            }}
                            onMouseLeave={(e) => {
                              e.target.style.backgroundColor = '#3e3e42'
                            }}
                          >
                            Clear
                          </button>
                        </div>
                      )}
                      <div className="p-2" style={{ borderTop: '1px solid #3e3e42' }}>
                        <p style={{ color: '#808080', fontSize: '11px' }}>
                          {new Date(output.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="p-4 rounded group relative"
                      style={{
                        backgroundColor: '#2d2d30',
                        borderLeft: '3px solid #4ec9b0'
                      }}
                    >
                      <button
                        onClick={() => handleExportSinglePDF(output)}
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded bg-[#3e3e42] hover:bg-[#4e4e52]"
                        title="Export this response as PDF"
                        style={{ border: 'none', cursor: 'pointer' }}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#cccccc" strokeWidth="2">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                          <polyline points="14 2 14 8 20 8"></polyline>
                          <line x1="16" y1="13" x2="8" y2="13"></line>
                          <line x1="16" y1="17" x2="8" y2="17"></line>
                        </svg>
                      </button>
                      <div className="flex items-start gap-2">
                        <div
                          className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: '#4ec9b0' }}
                        >
                          <span style={{ color: '#1e1e1e', fontSize: '10px', fontWeight: 'bold' }}>O</span>
                        </div>
                        <div className="flex-1 min-w-0" id={`output-content-${output.id}`}>
                          {/* Use ReactMarkdown to render structured AI responses (headers, lists, etc.) */}
                          <div style={{ color: '#cccccc', fontSize: '14px', wordBreak: 'break-word' }}>
                            <ReactMarkdown>{output.content}</ReactMarkdown>
                          </div>
                          <p
                            className="mt-2"
                            style={{ color: '#808080', fontSize: '11px' }}
                          >
                            {new Date(output.timestamp).toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
            {/* Show loading spinner while analysis is in progress */}
            {loading && (
              <div className="flex items-center justify-center p-4">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
                <span className="ml-3 text-gray-400">Analyzing...</span>
              </div>
            )}
            <div ref={outputEndRef} />
          </div>
        </div>

        {/* Right Side - Chat */}
        <div
          className="w-96 flex flex-col"
          style={{
            backgroundColor: '#252526'
          }}
        >
          {/* Chat History Header */}
          <div
            className="h-8 flex items-center px-4 border-b"
            style={{
              backgroundColor: '#2d2d30',
              borderColor: '#3e3e42'
            }}
          >
            <span style={{ color: '#cccccc', fontSize: '12px', fontWeight: 500 }}>
              CHAT HISTORY
            </span>
          </div>

          {/* Messages Area */}
          <div
            className="flex-1 overflow-y-auto p-4 space-y-3"
            style={{ backgroundColor: '#1e1e1e' }}
          >
            {messages.length === 0 ? (
              <p style={{ color: '#808080', fontSize: '14px', textAlign: 'center', marginTop: '2rem' }}>
                No messages yet. Start a conversation!
              </p>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className="p-3 rounded"
                  style={{
                    backgroundColor: '#2d2d30',
                    borderLeft: `3px solid ${message.type === 'user' ? '#007acc' : '#4ec9b0'}`
                  }}
                >
                  <div className="flex items-start gap-2">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: message.type === 'user' ? '#007acc' : '#4ec9b0' }}
                    >
                      <span style={{ color: '#ffffff', fontSize: '10px' }}>
                        {message.type === 'user' ? 'U' : 'AI'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p style={{ color: '#cccccc', fontSize: '14px', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                        {renderFormattedText(message.text)}
                      </p>
                      <p
                        className="mt-1"
                        style={{ color: '#808080', fontSize: '11px' }}
                      >
                        {message.timestamp ? new Date(message.timestamp).toLocaleTimeString() : ''}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="p-3 rounded" style={{ backgroundColor: '#2d2d30', borderLeft: '3px solid #4ec9b0' }}>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#4ec9b0' }}>
                    <span style={{ color: '#ffffff', fontSize: '10px' }}>...</span>
                  </div>
                  <p style={{ color: '#cccccc', fontSize: '14px' }}>Analyzing...</p>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Box */}
          <div
            className="border-t p-4"
            style={{
              backgroundColor: '#252526',
              borderColor: '#3e3e42'
            }}
          >
            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2 rounded focus:outline-none"
                style={{
                  backgroundColor: '#3c3c3c',
                  border: '1px solid #3e3e42',
                  color: '#cccccc',
                  fontFamily: "'Poppins', sans-serif', sans-serif",
                  fontSize: '14px'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#007acc'
                  e.target.style.backgroundColor = '#1e1e1e'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#3e3e42'
                  e.target.style.backgroundColor = '#3c3c3c'
                }}
                disabled={loading}
              />
              <button
                type="submit"
                className="px-6 py-2 rounded font-medium transition-all"
                style={{
                  backgroundColor: loading ? '#444' : '#007acc',
                  color: '#ffffff',
                  fontFamily: "'Poppins', sans-serif",
                  fontSize: '14px',
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer'
                }}
                disabled={loading}
                onMouseEnter={(e) => {
                  if (!loading) e.target.style.backgroundColor = '#005a9e'
                }}
                onMouseLeave={(e) => {
                  if (!loading) e.target.style.backgroundColor = '#007acc'
                }}
              >
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Video
