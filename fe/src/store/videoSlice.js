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
      state.messages.push({
        id: Date.now(),
        text: action.payload,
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
