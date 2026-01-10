import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  videoUrl: '',
  messages: [],
  outputs: [],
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
    addOutput: (state, action) => {
      const payload = action.payload
      state.outputs.push({
        id: Date.now(),
        type: payload.type || 'text',
        content: payload.content || payload,
        videoId: payload.videoId || null,
        url: payload.url || null,
        timestamp: payload.timestamp || new Date().toISOString(),
      })
    },
    clearOutputs: (state) => {
      state.outputs = []
    },
  },
})

export const { setVideoUrl, addMessage, clearMessages, addOutput, clearOutputs } = videoSlice.actions
export default videoSlice.reducer
