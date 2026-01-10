import os
import re
import json
from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from youtube_transcript_api import YouTubeTranscriptApi
from backboard import BackboardClient
from dotenv import load_dotenv

import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:5175", "http://localhost:5176"],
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

class ResumeRequest(BaseModel):
    thread_id: str
    message: str

class ThreadInfo(BaseModel):
    thread_id: str
    video_url: str
    video_id: str
    title: Optional[str] = None
    created_at: str
    last_used: str

# Thread history storage
THREADS_FILE = "thread_history.json"

def load_thread_history() -> List[dict]:
    """Load thread history from file."""
    if os.path.exists(THREADS_FILE):
        try:
            with open(THREADS_FILE, "r") as f:
                return json.load(f)
        except:
            return []
    return []

def save_thread_history(threads: List[dict]):
    """Save thread history to file."""
    with open(THREADS_FILE, "w") as f:
        json.dump(threads, f, indent=2)

def add_thread_to_history(thread_id: str, video_url: str, video_id: str, title: str = None):
    """Add a new thread to history."""
    threads = load_thread_history()
    now = datetime.now().isoformat()

    # Check if thread already exists
    for t in threads:
        if t["thread_id"] == thread_id:
            t["last_used"] = now
            save_thread_history(threads)
            return

    threads.insert(0, {
        "thread_id": thread_id,
        "video_url": video_url,
        "video_id": video_id,
        "title": title or f"Video {video_id}",
        "created_at": now,
        "last_used": now
    })

    # Keep only last 20 threads
    threads = threads[:20]
    save_thread_history(threads)

def update_thread_last_used(thread_id: str):
    """Update last_used timestamp for a thread."""
    threads = load_thread_history()
    for t in threads:
        if t["thread_id"] == thread_id:
            t["last_used"] = datetime.now().isoformat()
            save_thread_history(threads)
            return

# Helper to extract video ID
def extract_video_id(url: str) -> str:
    regex = r"(?:v=|\/)([0-9A-Za-z_-]{11}).*"
    match = re.search(regex, url)
    if match:
        return match.group(1)

    if "v=" in url:
        return url.split("v=")[1].split("&")[0]
    elif "youtu.be/" in url:
        return url.split("youtu.be/")[1].split("?")[0]

    raise ValueError("Could not extract video ID from URL")

MAX_TRANSCRIPT_CHARS = 30000  # Limit transcript size for speed

SYSTEM_PROMPT = """Transform this transcript into a focused script. Only use info from the transcript. Follow the user's focus angle. Output: Title, main sections with headers, key takeaways."""

@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze_video(request: AnalyzeRequest):
    logger.info(f"Received analyze request for URL: {request.url}")
    try:
        # 1. Extract video ID
        try:
            video_id = extract_video_id(request.url)
            logger.info(f"Extracted video ID: {video_id}")
        except ValueError as e:
             logger.error(f"Video ID extraction failed: {e}")
             raise HTTPException(status_code=400, detail="Invalid YouTube URL")

        # 2. Fetch transcript
        try:
            logger.info("Fetching transcript...")
            api = YouTubeTranscriptApi()
            transcript = api.fetch(video_id)

            if transcript and hasattr(transcript[0], 'text'):
                 transcript_text = " ".join([snippet.text for snippet in transcript])
            else:
                 transcript_text = " ".join([item['text'] for item in transcript])
            logger.info(f"Transcript fetched. Length: {len(transcript_text)} chars")
        except Exception as e:
             logger.error(f"Transcript fetch failed: {e}")
             raise HTTPException(status_code=400, detail=f"Failed to fetch transcript: {str(e)}")

        # 3. Initialize BackboardClient
        api_key = os.getenv("BACKBOARD_API_KEY")
        if not api_key:
            logger.error("BACKBOARD_API_KEY not found")
            raise HTTPException(status_code=500, detail="BACKBOARD_API_KEY not found in environment")

        client = BackboardClient(api_key=api_key)

        # 4. Create Assistant and Thread
        assistant = await client.create_assistant(
            name="Video Analyzer",
            description="Analyzes YouTube video transcripts"
        )
        thread = await client.create_thread(assistant.assistant_id)
        logger.info(f"Thread created: {thread.thread_id}")

        # 5. Truncate transcript for speed
        if len(transcript_text) > MAX_TRANSCRIPT_CHARS:
            transcript_text = transcript_text[:MAX_TRANSCRIPT_CHARS] + "..."

        # 6. Single optimized API call
        combined_prompt = f"""{SYSTEM_PROMPT}

TRANSCRIPT: {transcript_text}

FOCUS: {request.user_prompt}"""

        response = await client.add_message(
            thread_id=thread.thread_id,
            content=combined_prompt,
            stream=False
        )
        logger.info("Response received.")

        ai_response_text = response.content if hasattr(response, 'content') else str(response)

        # Save thread to history
        add_thread_to_history(
            thread_id=str(thread.thread_id),
            video_url=request.url,
            video_id=video_id,
            title=request.user_prompt[:50] if request.user_prompt else None
        )

        return AnalyzeResponse(response=ai_response_text, thread_id=str(thread.thread_id))

    except HTTPException as he:
        raise he
    except Exception as e:
        logger.exception("Unexpected error in analyze_video")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/threads")
async def get_threads():
    """Get list of saved thread history."""
    threads = load_thread_history()
    return {"threads": threads}

@app.delete("/threads/{thread_id}")
async def delete_thread(thread_id: str):
    """Delete a thread from history."""
    threads = load_thread_history()
    threads = [t for t in threads if t["thread_id"] != thread_id]
    save_thread_history(threads)
    return {"success": True}

@app.post("/resume")
async def resume_thread(request: ResumeRequest):
    """Resume an existing thread with a new message."""
    logger.info(f"Resuming thread: {request.thread_id}")
    try:
        api_key = os.getenv("BACKBOARD_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="BACKBOARD_API_KEY not found")

        client = BackboardClient(api_key=api_key)

        response = await client.add_message(
            thread_id=request.thread_id,
            content=request.message,
            stream=False
        )

        ai_response_text = response.content if hasattr(response, 'content') else str(response)

        # Update last used timestamp
        update_thread_last_used(request.thread_id)

        return {"response": ai_response_text, "thread_id": request.thread_id}
    except Exception as e:
        logger.exception("Error resuming thread")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/chat")
async def chat(request: ChatRequest):
    logger.info(f"Received chat request for thread: {request.thread_id}")
    try:
        api_key = os.getenv("BACKBOARD_API_KEY")
        if not api_key:
            logger.error("BACKBOARD_API_KEY not found")
            raise HTTPException(status_code=500, detail="BACKBOARD_API_KEY not found in environment")

        client = BackboardClient(api_key=api_key)

        # Send message to existing thread
        logger.info(f"Sending message: {request.message}")
        response = await client.add_message(
            thread_id=request.thread_id,
            content=request.message,
            stream=False
        )
        logger.info("Message sent, received response.")

        ai_response_text = response.content if hasattr(response, 'content') else str(response)

        return {"response": ai_response_text}
    except Exception as e:
        logger.exception("Unexpected error in chat endpoint")
        raise HTTPException(status_code=500, detail=str(e))