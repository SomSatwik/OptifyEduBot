import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
genai.configure(api_key=os.environ.get('GEMINI_API_KEY'))

for m in genai.list_models():
    if 'generateContent' in m.supported_generation_methods:
        print(f"Testing {m.name}...")
        try:
            model = genai.GenerativeModel(m.name)
            res = model.generate_content("Say hi in 1 word")
            print(f"SUCCESS: {m.name} -> {res.text.strip()}")
            break # Found a working model!
        except Exception as e:
            print(f"FAILED: {m.name} -> {e}")
