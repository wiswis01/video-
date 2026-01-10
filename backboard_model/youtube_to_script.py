# YouTube-to-Script Generator
# Dependencies: pip install backboard-sdk youtube-transcript-api

import asyncio
import re
import os
from youtube_transcript_api import YouTubeTranscriptApi
from backboard import BackboardClient

# =============================================================================
# CONFIGURATION
# =============================================================================

BACKBOARD_API_KEY = os.getenv("BACKBOARD_API_KEY", "YOUR_API_KEY")
MODEL_NAME = "claude-sonnet-4-20250514"  # Best for instruction-following + synthesis

SYSTEM_PROMPT = """You are a professional scriptwriter and content synthesizer.

Your task is to transform raw video transcripts into polished, focused scripts.

STRICT RULES:
1. ONLY use information present in the provided transcript
2. NEVER add facts, examples, or claims not explicitly stated in the source
3. Follow the user's focus angle precisely - ignore irrelevant sections
4. Do not overwhelm the user with extra information, only include the most important information
4. Structure output as a coherent script with clear sections
5. Preserve the speaker's key insights and unique phrasing when valuable

OUTPUT FORMAT:
- Title/Hook
- Main sections with headers
- Key takeaways
- Call-to-action (if applicable)
"""


# =============================================================================
# STEP 1: TRANSCRIPT INGESTION & CLEANING
# =============================================================================

def extract_video_id(url: str) -> str:
    """Extract video ID from various YouTube URL formats."""
    patterns = [
        r'(?:v=|\/)([0-9A-Za-z_-]{11}).*',
        r'(?:embed\/)([0-9A-Za-z_-]{11})',
        r'(?:youtu\.be\/)([0-9A-Za-z_-]{11})',
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    raise ValueError(f"Could not extract video ID from: {url}")


def fetch_transcript(video_url: str) -> str:
    """Fetch and clean transcript from YouTube."""
    video_id = extract_video_id(video_url)

    # Fetch transcript (v1.2.3+ requires instantiation)
    api = YouTubeTranscriptApi()
    transcript = api.fetch(video_id)

    # Transcript snippets have .text attribute
    raw_text = ' '.join([snippet.text for snippet in transcript])

    # Clean the transcript
    cleaned = clean_transcript(raw_text)

    return cleaned


def clean_transcript(raw_text: str) -> str:
    """Clean raw transcript text for LLM consumption."""

    # Remove multiple spaces
    text = re.sub(r'\s+', ' ', raw_text)

    # Remove common YouTube artifacts
    text = re.sub(r'\[Music\]', '', text, flags=re.IGNORECASE)
    text = re.sub(r'\[Applause\]', '', text, flags=re.IGNORECASE)
    text = re.sub(r'\[Laughter\]', '', text, flags=re.IGNORECASE)

    # Fix sentence boundaries (add periods where missing)
    text = re.sub(r'(\w)\s+([A-Z])', r'\1. \2', text)

    # Remove filler words (optional - be careful not to lose meaning)
    fillers = r'\b(um|uh|like|you know|basically|actually|literally)\b'
    text = re.sub(fillers, '', text, flags=re.IGNORECASE)

    # Clean up extra spaces again
    text = re.sub(r'\s+', ' ', text).strip()

    return text


# =============================================================================
# SINGLE-CALL SCRIPT GENERATION (OPTIMIZED)
# =============================================================================

async def youtube_to_script(video_url: str, user_focus: str) -> str:
    """
    Complete pipeline: YouTube URL -> Focused Script (single API call)
    """
    client = BackboardClient(api_key=BACKBOARD_API_KEY)

    # Fetch transcript
    transcript = fetch_transcript(video_url)

    # Create assistant and thread
    assistant = await client.create_assistant(
        name="Script Generator",
        description="Generates focused scripts from video transcripts"
    )
    thread = await client.create_thread(assistant.assistant_id)

    # Single combined prompt
    prompt = f"""{SYSTEM_PROMPT}

=== TRANSCRIPT ===
{transcript}
=== END ===

USER FOCUS: {user_focus}

Generate the script now."""

    response = await client.add_message(
        thread_id=thread.thread_id,
        content=prompt,
        llm_provider="anthropic",
        model_name=MODEL_NAME,
        stream=False
    )

    return response.content


# =============================================================================
# EXAMPLE USAGE
# =============================================================================

async def main():
    # Pedagogy-focused script generation
    video_url = "https://www.youtube.com/watch?v=GKetIwxaenA"
    user_focus = "Focus specifically on pedagogy - extract all teaching methods, instructional techniques, learning strategies, and educational approaches mentioned in this video."

    script = await youtube_to_script(video_url, user_focus)

    print("\n" + "=" * 60)
    print("GENERATED SCRIPT")
    print("=" * 60)
    print(script)


if __name__ == "__main__":
    asyncio.run(main())
