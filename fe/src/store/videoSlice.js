import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  videoUrl: '',
  threadId: null,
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
    setThreadId: (state, action) => {
      state.threadId = action.payload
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
    addOutput: (state, action) => {
      const payload = action.payload
      state.outputs.push({
        id: Date.now(),
        type: payload.type || 'text',
        content: payload.content || payload,
        videoId: payload.videoId || null,
        url: payload.url || null,
        prompt: payload.prompt || null,
        timestamp: payload.timestamp || new Date().toISOString(),
      })
    },
    clearOutputs: (state) => {
      state.outputs = []
    },
  },
})

export const { setVideoUrl, setThreadId, addMessage, clearMessages, addOutput, clearOutputs } = videoSlice.actions
export default videoSlice.reducer
