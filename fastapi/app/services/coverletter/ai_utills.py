import os
import asyncio
import re
from openai import OpenAI

client = OpenAI(
    api_key=os.getenv("GMS_API_KEY"),
    base_url=os.getenv("GMS_GPT_BASE_URL")
)

def strip_code_fences(text: str) -> str:
    text = text.strip()
    text = re.sub(r"^```[a-zA-Z]*\s*", "", text)
    text = re.sub(r"\s*```$", "", text)
    return text.strip()

async def call_llm(prompt: str, temperature: float = 0.2):
    loop = asyncio.get_event_loop()
    def sync_call():
        resp = client.chat.completions.create(
            model="gpt-4.1",
            messages=[{"role": "user", "content": prompt}],
            temperature=temperature
        )
        return resp.choices[0].message.content
    
    res = await loop.run_in_executor(None, sync_call)
    return strip_code_fences(res)