import os
import re
import uuid
import asyncio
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
    regex = r"(?:v=|\/)([0-9A-Za-z_-]{11}).*"
    match = re.search(regex, url)
    if match:
        return match.group(1)
    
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
            # Using instance method as per installed version behavior
            api = YouTubeTranscriptApi()
            transcript = api.fetch(video_id)
            
            if transcript and hasattr(transcript[0], 'text'):
                 transcript_text = " ".join([snippet.text for snippet in transcript])
            else:
                 transcript_text = " ".join([item['text'] for item in transcript])
        except Exception as e:
             raise HTTPException(status_code=400, detail=f"Failed to fetch transcript: {str(e)}")

        # 3. Save to temp file
        temp_filename = f"temp_{uuid.uuid4()}.txt"
        with open(temp_filename, "w") as f:
            f.write(transcript_text)

        # 4. Initialize BackboardClient
        api_key = os.getenv("BACKBOARD_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="BACKBOARD_API_KEY not found in environment")

        client = BackboardClient(api_key=api_key)

        # 5. Create Assistant
        assistant = await client.create_assistant(
            name="Video Analyzer",
            description="Analyzes YouTube video transcripts"
        )

        # 6. Create Thread
        thread = await client.create_thread(assistant.assistant_id)

        # 7. Upload transcript
        doc = await client.upload_document_to_thread(thread_id=thread.thread_id, file_path=temp_filename)

        # Poll for document processing completion
        while True:
            # Check status
            # Using document_id as per model definition
            current_doc = await client.get_document_status(document_id=doc.document_id)
            if current_doc.status == 'completed':
                break
            elif current_doc.status == 'failed':
                raise HTTPException(status_code=500, detail="Document indexing failed")
            
            await asyncio.sleep(0.5)

        # 8. Send user prompt
        response = await client.add_message(
            thread_id=thread.thread_id, 
            content=request.user_prompt,
            stream=False
        )
        
        # Extract content
        ai_response_text = response.content if hasattr(response, 'content') else str(response)

        return AnalyzeResponse(response=ai_response_text, thread_id=str(thread.thread_id))

    except HTTPException as he:
        raise he
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # 9. Clean up temp file
        if temp_filename and os.path.exists(temp_filename):
            os.remove(temp_filename)

@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        api_key = os.getenv("BACKBOARD_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="BACKBOARD_API_KEY not found in environment")
            
        client = BackboardClient(api_key=api_key)
        
        # Send message to existing thread
        response = await client.add_message(
            thread_id=request.thread_id, 
            content=request.message,
            stream=False
        )
        
        ai_response_text = response.content if hasattr(response, 'content') else str(response)
        
        return {"response": ai_response_text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
