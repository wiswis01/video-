import { useState, useRef, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { addMessage, addOutput } from '../store/videoSlice'

function Video() {
  const { videoUrl, messages, outputs } = useSelector((state) => state.video)
  const dispatch = useDispatch()
  const [inputValue, setInputValue] = useState('')
  const messagesEndRef = useRef(null)
  const outputEndRef = useRef(null)
  const inputRef = useRef(null)
  const videoAddedRef = useRef(false)

  // Extract YouTube video ID from URL
  const getYouTubeVideoId = (url) => {
    if (!url) return null
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
    const match = url.match(regExp)
    return (match && match[2].length === 11) ? match[2] : null
  }

  const videoId = getYouTubeVideoId(videoUrl)

  const scrollToBottom = (ref) => {
    ref?.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom(messagesEndRef)
  }, [messages])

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

  const handleSubmit = (e) => {
    e.preventDefault()
    if (inputValue.trim()) {
      const userMessage = inputValue.trim()
      dispatch(addMessage(userMessage))
      
      // Simulate adding an output response (you can replace this with actual API call)
      setTimeout(() => {
        dispatch(addOutput({ 
          type: 'text', 
          content: `Response to: "${userMessage}"`,
          timestamp: new Date().toISOString()
        }))
      }, 500)
      
      setInputValue('')
      inputRef.current?.focus()
    }
  }

  const handleExport = () => {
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
    link.download = `video-chat-export-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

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
        <button
          onClick={handleExport}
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
            className="flex-1 overflow-y-auto p-4 space-y-4"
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
                    <div className="rounded overflow-hidden" style={{ backgroundColor: '#252526' }}>
                      <div className="p-3 border-b" style={{ borderColor: '#3e3e42' }}>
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
                      <div className="relative" style={{ paddingBottom: '56.25%', height: 0 }}>
                        <iframe
                          className="absolute top-0 left-0 w-full h-full"
                          src={`https://www.youtube.com/embed/${output.videoId}`}
                          title="YouTube video player"
                          frameBorder="0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        ></iframe>
                      </div>
                      <div className="p-2" style={{ borderTop: '1px solid #3e3e42' }}>
                        <p style={{ color: '#808080', fontSize: '11px' }}>
                          {new Date(output.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div 
                      className="p-4 rounded"
                      style={{ 
                        backgroundColor: '#2d2d30',
                        borderLeft: '3px solid #4ec9b0'
                      }}
                    >
                      <div className="flex items-start gap-2">
                        <div 
                          className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: '#4ec9b0' }}
                        >
                          <span style={{ color: '#1e1e1e', fontSize: '10px', fontWeight: 'bold' }}>O</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p style={{ color: '#cccccc', fontSize: '14px', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                            {output.content}
                          </p>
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
                    borderLeft: '3px solid #007acc'
                  }}
                >
                  <div className="flex items-start gap-2">
                    <div 
                      className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: '#007acc' }}
                    >
                      <span style={{ color: '#ffffff', fontSize: '10px' }}>U</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p style={{ color: '#cccccc', fontSize: '14px', wordBreak: 'break-word' }}>
                        {message.text}
                      </p>
                      <p 
                        className="mt-1"
                        style={{ color: '#808080', fontSize: '11px' }}
                      >
                        {new Date(message.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))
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
                  fontFamily: "'Poppins', sans-serif",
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
              />
              <button
                type="submit"
                className="px-6 py-2 rounded font-medium transition-all"
                style={{
                  backgroundColor: '#007acc',
                  color: '#ffffff',
                  fontFamily: "'Poppins', sans-serif",
                  fontSize: '14px',
                  border: 'none'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = '#005a9e'
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = '#007acc'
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
