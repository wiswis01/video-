import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  videoUrl: '',
  messages: [],
}

const videoSlice = createSlice({
  name: 'video',
  initialState,
  reducers: {
    setVideoUrl: (state, action) => {
      state.videoUrl = action.payload
    },
    addMessage: (state, action) => {
      const { text, type } = typeof action.payload === 'string'
        ? { text: action.payload, type: 'user' }
        : action.payload

      state.messages.push({
        id: Date.now(),
        text,
        type: type || 'user',
        timestamp: new Date().toISOString(),
      })
    },
    clearMessages: (state) => {
      state.messages = []
    },
  },
})

export const { setVideoUrl, addMessage, clearMessages } = videoSlice.actions
export default videoSlice.reducer
