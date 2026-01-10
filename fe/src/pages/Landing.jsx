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
      className="min-h-screen flex items-center justify-center p-4 bg-cover bg-center bg-no-repeat bg-fixed"
      style={{ 
        backgroundImage: `url(${backgroundImage})`,
        backgroundColor: '#ADD8E6',
        fontFamily: "'Poppins', sans-serif"
      }}
    >
      <div className="w-full max-w-2xl">
        <div className="text-center mb-12">
          <h1 
            className="text-5xl md:text-6xl font-bold mb-4 tracking-tight" 
            style={{ 
              color: '#1E3A5F',
              fontFamily: "'Poppins', sans-serif"
            }}
          >
            Video++
          </h1>
          <p 
            className="text-xl max-w-md mx-auto font-medium" 
            style={{ 
              color: '#2C5F7C',
              fontFamily: "'Poppins', sans-serif"
            }}
          >
            Recreating your Video Experience
          </p>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div 
            className="rounded-2xl p-8 md:p-12 backdrop-blur-lg flex flex-col gap-4" 
            style={{ 
              backgroundColor: 'rgba(255, 255, 255, 0.15)',
              border: '1px solid rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)'
            }}
          >
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Enter your video URL..."
              className="w-full px-6 py-4 text-lg rounded-xl focus:outline-none transition-all duration-200 font-medium"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.25)',
                border: '2px solid rgba(255, 255, 255, 0.4)',
                color: '#1E3A5F',
                fontFamily: "'Poppins', sans-serif",
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
                boxShadow: '0 4px 16px 0 rgba(31, 38, 135, 0.1)'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = 'rgba(64, 224, 208, 0.6)'
                e.target.style.boxShadow = '0 0 0 3px rgba(64, 224, 208, 0.2), 0 4px 16px 0 rgba(31, 38, 135, 0.15)'
                e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.35)'
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'rgba(255, 255, 255, 0.4)'
                e.target.style.boxShadow = '0 4px 16px 0 rgba(31, 38, 135, 0.1)'
                e.target.style.backgroundColor = 'rgba(255, 255, 255, 0.25)'
              }}
            />
      
              <button
                type="submit"
                className="px-8 py-4 text-lg rounded-xl font-medium transition-all duration-200 whitespace-nowrap"
                style={{
                  backgroundColor: 'rgba(64, 224, 208, 0.6)',
                  border: '2px solid rgba(64, 224, 208, 0.8)',
                  color: '#1E3A5F',
                  fontFamily: "'Poppins', sans-serif",
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  boxShadow: '0 4px 16px 0 rgba(31, 38, 135, 0.1)'
                }}
                onMouseEnter={(e) => {
                  e.target.style.backgroundColor = 'rgba(64, 224, 208, 0.8)'
                  e.target.style.transform = 'translateY(-2px)'
                  e.target.style.boxShadow = '0 6px 20px 0 rgba(31, 38, 135, 0.2)'
                }}
                onMouseLeave={(e) => {
                  e.target.style.backgroundColor = 'rgba(64, 224, 208, 0.6)'
                  e.target.style.transform = 'translateY(0)'
                  e.target.style.boxShadow = '0 4px 16px 0 rgba(31, 38, 135, 0.1)'
                }}
              >
                Go
              </button>
          </div>
        </form>

        {/* Thread History Section */}
        {threads.length > 0 && (
          <div className="mt-8">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full text-center py-3 rounded-xl font-medium transition-all duration-200"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                color: '#1E3A5F',
                fontFamily: "'Poppins', sans-serif"
              }}
            >
              {showHistory ? 'Hide' : 'Show'} Recent Sessions ({threads.length})
            </button>

            {showHistory && (
              <div
                className="mt-4 rounded-xl overflow-hidden"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.15)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  backdropFilter: 'blur(10px)'
                }}
              >
                {threads.map((thread) => (
                  <div
                    key={thread.thread_id}
                    onClick={() => handleResumeThread(thread)}
                    className="p-4 cursor-pointer transition-all duration-200 flex justify-between items-center"
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
                      color: '#1E3A5F'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(64, 224, 208, 0.2)'
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate" style={{ fontFamily: "'Poppins', sans-serif" }}>
                        {thread.title || `Video ${thread.video_id}`}
                      </p>
                      <p className="text-sm opacity-70 truncate" style={{ fontFamily: "'Poppins', sans-serif" }}>
                        {thread.video_url}
                      </p>
                      <p className="text-xs opacity-50 mt-1" style={{ fontFamily: "'Poppins', sans-serif" }}>
                        {formatDate(thread.last_used)}
                      </p>
                    </div>
                    <button
                      onClick={(e) => handleDeleteThread(e, thread.thread_id)}
                      className="ml-3 p-2 rounded-lg transition-all"
                      style={{
                        backgroundColor: 'rgba(255, 100, 100, 0.2)',
                        color: '#c53030'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.backgroundColor = 'rgba(255, 100, 100, 0.4)'
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.backgroundColor = 'rgba(255, 100, 100, 0.2)'
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
