import os
import json
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), ".env"))

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

def generate_coach_plan(profile: dict) -> dict:
    body_style = profile.get("body_style", "lean")
    height_cm = profile.get("height_cm")
    weight_kg = profile.get("weight_kg")
    age = profile.get("age")
    days_per_week = profile.get("days_per_week", 4)
    equipment = profile.get("equipment", "dumbbells")
    level = profile.get("level", "beginner")

    instructions = f"""
Return ONLY valid JSON. No markdown. No extra text.

Create a fitness + nutrition plan.
Body style goal: {body_style}
Stats: height_cm={height_cm}, weight_kg={weight_kg}, age={age}
Training: days_per_week={days_per_week}, equipment={equipment}, level={level}

JSON format MUST be exactly:
{{
  "profile_summary": "string",
  "calories": {{"target": 0, "range_min": 0, "range_max": 0}},
  "macros": {{"protein_g": 0, "carbs_g": 0, "fat_g": 0}},
  "weekly_workout": [
    {{
      "day": "string",
      "exercises": [
        {{"name":"string","sets":0,"reps":"string","rest":"string"}}
      ]
    }}
  ],
  "food_rules": ["string"],
  "follow_up_questions": ["string"],
  "safety_note": "string"
}}
"""

    resp = client.responses.create(
        model="gpt-4.1-mini",
        input=[
            {"role": "system", "content": "Return ONLY valid JSON. No markdown."},
            {"role": "user", "content": instructions},
        ],
    )

    text = (getattr(resp, "output_text", None) or "").strip()
    if not text:
        try:
            text = resp.output[0].content[0].text.strip()
        except Exception:
            return {"error": "No text returned from AI", "raw": str(resp)}

    try:
        return json.loads(text)
    except Exception:
        print("AI RAW OUTPUT:\n", text)
        return {"error": "AI did not return valid JSON", "raw": text}
