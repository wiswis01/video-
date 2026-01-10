import { useState, useRef, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { addMessage } from '../store/videoSlice'

function Video() {
  const { videoUrl, messages } = useSelector((state) => state.video)
  const dispatch = useDispatch()
  const [inputValue, setInputValue] = useState('')
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (inputValue.trim()) {
      dispatch(addMessage(inputValue.trim()))
      setInputValue('')
      inputRef.current?.focus()
    }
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
        className="h-12 flex items-center px-4 border-b"
        style={{ 
          backgroundColor: '#252526',
          borderColor: '#3e3e42'
        }}
      >
        <span style={{ color: '#cccccc', fontSize: '14px' }}>
          {videoUrl || 'No video URL'}
        </span>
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
            className="flex-1 p-4 overflow-y-auto"
            style={{ color: '#cccccc' }}
          >
            <div className="space-y-2">
              {videoUrl ? (
                <div>
                  <p className="mb-2" style={{ color: '#4ec9b0' }}>Video URL loaded:</p>
                  <p className="text-sm" style={{ color: '#ce9178' }}>{videoUrl}</p>
                </div>
              ) : (
                <p style={{ color: '#808080' }}>No video URL provided</p>
              )}
            </div>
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
