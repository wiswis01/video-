import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { setVideoUrl } from '../store/videoSlice'
import backgroundImage from '../assets/background.jpg'

function Landing() {
  const [url, setUrl] = useState('')
  const [prompt, setPrompt] = useState('')
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const handleSubmit = (e) => {
    e.preventDefault()
    if (url.trim() && prompt.trim()) {
      dispatch(setVideoUrl(url.trim()))
      navigate('/video', { state: { prompt: prompt.trim() } })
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
            Adding to your Video Experience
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
            
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="What do you want to know?"
                className="flex-1 px-6 py-4 text-lg rounded-xl focus:outline-none transition-all duration-200 font-medium"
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
          </div>
        </form>
      </div>
    </div>
  )
}

export default Landing
