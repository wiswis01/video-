import { Routes, Route } from 'react-router-dom'
import './App.css'
import Landing from './pages/Landing'
import Video from './pages/Video'

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/video" element={<Video />} />
    </Routes>
  )
}

export default App
