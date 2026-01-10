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
    logger.info(f"Received analyze request for URL: {request.url}")
    temp_filename = ""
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
            # Using instance method as per installed version behavior
            api = YouTubeTranscriptApi()
            transcript = api.fetch(video_id)
            
            if transcript and hasattr(transcript[0], 'text'):
                 transcript_text = " ".join([snippet.text for snippet in transcript])
            else:
                 transcript_text = " ".join([item['text'] for item in transcript])
            logger.info(f"Transcript fetched successfully. Length: {len(transcript_text)} chars")
        except Exception as e:
             logger.error(f"Transcript fetch failed: {e}")
             raise HTTPException(status_code=400, detail=f"Failed to fetch transcript: {str(e)}")

        # 3. Save to temp file
        temp_filename = f"temp_{uuid.uuid4()}.txt"
        with open(temp_filename, "w") as f:
            f.write(transcript_text)
        logger.info(f"Transcript saved to temp file: {temp_filename}")

        # 4. Initialize BackboardClient
        api_key = os.getenv("BACKBOARD_API_KEY")
        if not api_key:
            logger.error("BACKBOARD_API_KEY not found")
            raise HTTPException(status_code=500, detail="BACKBOARD_API_KEY not found in environment")

        client = BackboardClient(api_key=api_key)

        # 5. Create Assistant
        logger.info("Creating Assistant...")
        assistant = await client.create_assistant(
            name="Video Analyzer",
            description="Analyzes YouTube video transcripts"
        )
        logger.info(f"Assistant created: {assistant.assistant_id}")

        # 6. Create Thread
        logger.info("Creating Thread...")
        thread = await client.create_thread(assistant.assistant_id)
        logger.info(f"Thread created: {thread.thread_id}")

        # 7. Upload transcript
        logger.info("Uploading document to thread...")
        doc = await client.upload_document_to_thread(thread_id=thread.thread_id, file_path=temp_filename)
        logger.info(f"Document uploaded. ID: {doc.document_id}, Initial Status: {doc.status}")

        # Poll for document processing completion
        logger.info("Polling for document indexing...")
        start_time = asyncio.get_event_loop().time()
        timeout = 60.0  # 60 seconds timeout

        while True:
            if asyncio.get_event_loop().time() - start_time > timeout:
                logger.error("Document indexing timed out.")
                raise HTTPException(status_code=504, detail="Document indexing timed out")

            # Check status
            current_doc = await client.get_document_status(document_id=doc.document_id)
            logger.info(f"Document status: {current_doc.status}")
            
            # Check for both string 'indexed' and enum/object property if applicable
            status_str = str(current_doc.status).lower()
            
            if status_str == 'completed' or status_str == 'indexed' or status_str == 'documentstatus.indexed':
                logger.info("Document indexing completed.")
                break
            elif status_str == 'failed':
                logger.error("Document indexing failed.")
                raise HTTPException(status_code=500, detail="Document indexing failed")
            
            await asyncio.sleep(1.0)

        # 8. Send user prompt
        logger.info(f"Sending prompt: {request.user_prompt}")
        
        # We explicitly instruct the AI to use the uploaded document (transcript) by ID.
        # This replaces the need for an 'attachments' parameter which is not supported by the client.
        prompt = f"""
SYSTEM INSTRUCTION: 
I have uploaded a transcript file to this thread (ID: {doc.document_id}). 
You MUST read this file to answer. Do not ask for the transcript.

USER REQUEST: 
{request.user_prompt}

TASK:
Based ONLY on the uploaded transcript file, provide the analysis requested by the user.
"""

        response = await client.add_message(
            thread_id=thread.thread_id, 
            content=prompt,
            stream=False
        )
        logger.info("Message sent, received response.")
        
        # Extract content
        ai_response_text = response.content if hasattr(response, 'content') else str(response)

        return AnalyzeResponse(response=ai_response_text, thread_id=str(thread.thread_id))

    except HTTPException as he:
        # Re-raise HTTP exceptions so FastAPI handles them
        raise he
    except Exception as e:
        logger.exception("Unexpected error in analyze_video")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # 9. Clean up temp file
        if temp_filename and os.path.exists(temp_filename):
            os.remove(temp_filename)
            logger.info(f"Cleaned up temp file: {temp_filename}")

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
