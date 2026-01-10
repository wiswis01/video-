import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { setVideoUrl, setThreadId } from '../store/videoSlice'
import backgroundImage from '../assets/background.jpg'

function Landing() {
  const [url, setUrl] = useState('')
  const [threads, setThreads] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const navigate = useNavigate()
  const dispatch = useDispatch()

  // Fetch thread history on mount
  useEffect(() => {
    fetchThreadHistory()
  }, [])

  const fetchThreadHistory = async () => {
    try {
      const response = await fetch('http://localhost:8000/threads')
      if (response.ok) {
        const data = await response.json()
        setThreads(data.threads || [])
      }
    } catch (error) {
      console.error('Failed to fetch thread history:', error)
    }
  }

  const handleResumeThread = (thread) => {
    dispatch(setVideoUrl(thread.video_url))
    dispatch(setThreadId(thread.thread_id))
    navigate('/video', { state: { resumeThread: thread } })
  }

  const handleDeleteThread = async (e, threadId) => {
    e.stopPropagation()
    try {
      await fetch(`http://localhost:8000/threads/${threadId}`, { method: 'DELETE' })
      fetchThreadHistory()
    } catch (error) {
      console.error('Failed to delete thread:', error)
    }
  }

  const formatDate = (isoString) => {
    const date = new Date(isoString)
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (url.trim()) {
      dispatch(setVideoUrl(url.trim()))
      navigate('/video')
    }
  }

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 bg-cover bg-center bg-no-repeat bg-fixed relative"
      style={{ 
        backgroundImage: `url(${backgroundImage})`,
        backgroundColor: '#ADD8E6',
        fontFamily: "'Poppins', sans-serif"
      }}
    >
      {/* Version Number */}
      <div
        className="absolute bottom-4 right-4"
        style={{
          color: 'rgba(30, 58, 95, 0.6)',
          fontSize: '12px',
          fontFamily: "'Poppins', sans-serif",
          fontWeight: 500,
          letterSpacing: '0.5px'
        }}
      >
        v0.1.0
      </div>
      <div className="w-full max-w-2xl">
        <form onSubmit={handleSubmit}>
          <div 
            className="rounded-3xl p-10 md:p-14 backdrop-blur-lg flex flex-col gap-8" 
            style={{ 
              backgroundColor: 'rgba(255, 255, 255, 0.18)',
              border: '1px solid rgba(255, 255, 255, 0.35)',
              boxShadow: '0 20px 60px 0 rgba(31, 38, 135, 0.2)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)'
            }}
          >
            <div className="text-center space-y-3">
              <h1 
                className="text-6xl md:text-7xl font-bold tracking-tight" 
                style={{ 
                  color: '#1E3A5F',
                  fontFamily: "'Poppins', sans-serif",
                  letterSpacing: '-0.02em'
                }}
              >
                Video++
              </h1>
              <p 
                className="text-lg md:text-xl font-normal opacity-90" 
                style={{ 
                  color: '#2C5F7C',
                  fontFamily: "'Poppins', sans-serif"
                }}
              >
                Recreating your Video Experience
              </p>
            </div>

            <div className="space-y-4">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Enter your video URL..."
                className="w-full px-5 py-4 text-base rounded-xl focus:outline-none transition-all duration-300 font-medium placeholder:opacity-60"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.3)',
                  border: '2px solid rgba(255, 255, 255, 0.5)',
                  color: '#1E3A5F',
                  fontFamily: "'Poppins', sans-serif",
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  boxShadow: '0 4px 20px 0 rgba(31, 38, 135, 0.12)'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = 'rgba(64, 224, 208, 0.7)'
                  e.target.style.boxShadow = '0 0 0 4px rgba(64, 224, 208, 0.15), 0 6px 24px 0 rgba(31, 38, 135, 0.18)'
                  e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.4)'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'rgba(255, 255, 255, 0.5)'
                  e.target.style.boxShadow = '0 4px 20px 0 rgba(31, 38, 135, 0.12)'
                  e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.3)'
                }}
              />
      
              <button
                type="submit"
                className="w-full py-4 text-base rounded-xl font-semibold transition-all duration-300"
                style={{
                  backgroundColor: 'rgba(64, 224, 208, 0.7)',
                  border: '2px solid rgba(64, 224, 208, 0.9)',
                  color: '#1E3A5F',
                  fontFamily: "'Poppins', sans-serif",
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  boxShadow: '0 4px 20px 0 rgba(31, 38, 135, 0.15)'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = 'rgba(64, 224, 208, 0.85)'
                  e.target.style.transform = 'translateY(-2px)'
                  e.target.style.boxShadow = '0 8px 28px 0 rgba(31, 38, 135, 0.25)'
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'rgba(64, 224, 208, 0.7)'
                  e.target.style.transform = 'translateY(0)'
                  e.target.style.boxShadow = '0 4px 20px 0 rgba(31, 38, 135, 0.15)'
                }}
              >
                Get Started
              </button>
            </div>
          </div>
        </form>

        {/* Thread History Section */}
        {threads.length > 0 && (
          <div className="mt-6">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full text-center py-3.5 rounded-xl font-medium transition-all duration-300"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.18)',
                border: '1px solid rgba(255, 255, 255, 0.35)',
                color: '#1E3A5F',
                fontFamily: "'Poppins', sans-serif",
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                boxShadow: '0 4px 20px 0 rgba(31, 38, 135, 0.12)'
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.25)'
                e.target.style.transform = 'translateY(-1px)'
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.18)'
                e.target.style.transform = 'translateY(0)'
              }}
            >
              {showHistory ? 'Hide' : 'Show'} Recent Sessions ({threads.length})
            </button>

            {showHistory && (
              <div
                className="mt-4 rounded-2xl overflow-hidden"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.18)',
                  border: '1px solid rgba(255, 255, 255, 0.35)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)'
                }}
              >
                {threads.map((thread, index) => (
                  <div
                    key={thread.thread_id}
                    onClick={() => handleResumeThread(thread)}
                    className="p-5 cursor-pointer transition-all duration-300 flex justify-between items-start"
                    style={{
                      borderBottom: index < threads.length - 1 ? '1px solid rgba(255, 255, 255, 0.25)' : 'none',
                      color: '#1E3A5F'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(64, 224, 208, 0.15)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }}
                  >
                    <div className="flex-1 min-w-0 pr-4">
                      <p className="font-semibold text-base mb-1.5 truncate" style={{ fontFamily: "'Poppins', sans-serif" }}>
                        {thread.title || `Video ${thread.video_id}`}
                      </p>
                      <p className="text-sm opacity-75 truncate mb-2" style={{ fontFamily: "'Poppins', sans-serif" }}>
                        {thread.video_url}
                      </p>
                      <p className="text-xs opacity-60" style={{ fontFamily: "'Poppins', sans-serif" }}>
                        {formatDate(thread.last_used)}
                      </p>
                    </div>
                    <button
                      onClick={(e) => handleDeleteThread(e, thread.thread_id)}
                      className="p-2 rounded-lg transition-all flex-shrink-0"
                      style={{
                        backgroundColor: 'rgba(239, 68, 68, 0.15)',
                        color: '#dc2626'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.backgroundColor = 'rgba(239, 68, 68, 0.3)'
                        e.target.style.transform = 'scale(1.1)'
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.backgroundColor = 'rgba(239, 68, 68, 0.15)'
                        e.target.style.transform = 'scale(1)'
                      }}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default Landing
