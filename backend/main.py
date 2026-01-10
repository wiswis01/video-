import os
import re
import uuid
import shutil
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from youtube_transcript_api import YouTubeTranscriptApi
from backboard import BackboardClient

app = FastAPI()

# Configuration
BACKBOARD_API_KEY = os.getenv("BACKBOARD_API_KEY", "YOUR_API_KEY")

# Data Models
class AnalyzeRequest(BaseModel):
    url: str
    user_prompt: str

class AnalyzeResponse(BaseModel):
    response: str
    thread_id: str

class ChatRequest(BaseModel):
    thread_id: str
    message: str

# Helper to extract video ID
def extract_video_id(url: str) -> str:
    """
    Extracts the 11-character YouTube video ID from a URL.
    Supports standard youtube.com and youtu.be links.
    """
    # Regex to capture the video ID
    # This covers:
    # - youtube.com/watch?v=VIDEO_ID
    # - youtu.be/VIDEO_ID
    # - youtube.com/embed/VIDEO_ID
    regex = r"(?:v=|\/)([0-9A-Za-z_-]{11}).*"
    match = re.search(regex, url)
    if match:
        return match.group(1)
    
    # Fallback/Safety check if the regex misses but structure is familiar 
    if "v=" in url:
        return url.split("v=")[1].split("&")[0]
    elif "youtu.be/" in url:
        return url.split("youtu.be/")[1].split("?")[0]
        
    raise ValueError("Could not extract video ID from URL")

@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_video(request: AnalyzeRequest):
    try:
        # 1. Extract video ID
        try:
            video_id = extract_video_id(request.url)
        except ValueError:
             raise HTTPException(status_code=400, detail="Invalid YouTube URL")

        # 2. Fetch transcript
        try:
            api = YouTubeTranscriptApi()
            transcript = api.fetch(video_id)
            transcript_text = " ".join([snippet.text for snippet in transcript])
        except Exception as e:
             raise HTTPException(status_code=400, detail=f"Failed to fetch transcript: {str(e)}")

        # 3. Initialize BackboardClient
        client = BackboardClient(api_key=BACKBOARD_API_KEY)

        # 4. Create Assistant
        assistant = await client.create_assistant(
            name="Video Analyzer",
            description="Analyzes YouTube video transcripts"
        )

        # 5. Create Thread
        thread = await client.create_thread(assistant.assistant_id)

        # 6. Send transcript + user prompt
        combined_prompt = f"""Here is the video transcript:

=== TRANSCRIPT ===
{transcript_text}
=== END TRANSCRIPT ===

User request: {request.user_prompt}
"""
        response = await client.add_message(
            thread_id=thread.thread_id,
            content=combined_prompt,
            stream=False
        )

        return AnalyzeResponse(response=response.content, thread_id=str(thread.thread_id))

    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        client = BackboardClient(api_key=BACKBOARD_API_KEY)

        response = await client.add_message(
            thread_id=request.thread_id,
            content=request.message,
            stream=False
        )

        return {"response": response.content}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
