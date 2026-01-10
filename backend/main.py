import os
import re
import uuid
import shutil
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from youtube_transcript_api import YouTubeTranscriptApi
from backboard import BackboardClient
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
    temp_filename = ""
    try:
        # 1. Extract video ID
        try:
            video_id = extract_video_id(request.url)
        except ValueError:
             raise HTTPException(status_code=400, detail="Invalid YouTube URL")

        # 2. Fetch transcript
        try:
            transcript_list = YouTubeTranscriptApi.get_transcript(video_id)
            # Join all parts into a single string
            transcript_text = " ".join([item['text'] for item in transcript_list])
        except Exception as e:
             raise HTTPException(status_code=400, detail=f"Failed to fetch transcript: {str(e)}")

        # 3. Save to temp file
        temp_filename = f"temp_{uuid.uuid4()}.txt"
        with open(temp_filename, "w") as f:
            f.write(transcript_text)

        # 4. Initialize BackboardClient
        # Expects environment variables for configuration
        # You can set the API key in the environment variable 'BACKBOARD_API_KEY'
        # OR pass it directly: BackboardClient(api_key="your_api_key_here")
        client = BackboardClient() 

        # 5. Create Thread
        thread = client.threads.create()

        # 6. Upload transcript
        # Using the upload_to_thread method as requested
        client.documents.upload_to_thread(thread_id=thread.id, file_path=temp_filename)

        # 7. Send user prompt
        # We assume client.messages.create returns the response object
        chat_response = client.messages.create(thread_id=thread.id, content=request.user_prompt)
        
        # Extract content (handling potential object or string return)
        ai_response_text = chat_response.content if hasattr(chat_response, 'content') else str(chat_response)

        return AnalyzeResponse(response=ai_response_text, thread_id=thread.id)

    except HTTPException as he:
        raise he
    except Exception as e:
        # Catch-all for other errors
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # 8. Clean up temp file
        if temp_filename and os.path.exists(temp_filename):
            os.remove(temp_filename)

@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        client = BackboardClient()
        # Send message to existing thread
        chat_response = client.messages.create(thread_id=request.thread_id, content=request.message)
        
        ai_response_text = chat_response.content if hasattr(chat_response, 'content') else str(chat_response)
        
        return {"response": ai_response_text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
