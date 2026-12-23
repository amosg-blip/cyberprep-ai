import os
from pathlib import Path

from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from openai import OpenAI
from quiz import questions

# Load environment variables from the backend folder
load_dotenv(Path(__file__).resolve().parent / ".env")

app = Flask(__name__)
CORS(app)

# Initialize OpenAI securely
api_key = os.getenv("OPENAI_API_KEY")
client = OpenAI(api_key=api_key) if api_key else None

# Cybersecurity knowledge base
knowledge = {
    "phishing": "Phishing is a social engineering attack that tricks users into revealing sensitive information.",
    "malware": "Malware is malicious software designed to damage or gain unauthorized access to systems.",
    "firewall": "A firewall monitors and filters network traffic based on security rules.",
    "vpn": "A VPN creates an encrypted connection between a device and a network.",
    "dns": "DNS translates domain names into IP addresses.",
    "ssh": "SSH provides secure remote administration through encrypted connections.",
    "mfa": "Multi-factor authentication requires two or more forms of verification.",
    "encryption": "Encryption converts plaintext into ciphertext to protect data.",
    "hashing": "Hashing converts data into a fixed-length value used for integrity verification.",
    "siem": "SIEM systems collect and analyze security events from multiple sources."
}


@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}

    user_message = data.get("message", "").strip()
    chat_history = data.get("history", [])

    if not user_message:
        return jsonify({"error": "Please enter a question."}), 400

    if client is None:
        return jsonify({"error": "OpenAI API key is not configured."}), 500

    if not isinstance(chat_history, list):
        chat_history = []

    print("Received:", user_message)

    knowledge_context = "\n".join(
        f"{keyword}: {definition}"
        for keyword, definition in knowledge.items()
    )

    # Keep only valid recent user/assistant messages.
    valid_history = []

    for item in chat_history[-20:]:
        if not isinstance(item, dict):
            continue

        role = item.get("role")
        content = item.get("content")

        if role in ("user", "assistant") and isinstance(content, str):
            valid_history.append({
                "role": role,
                "content": content[:4000]
            })

    messages = [
        {
            "role": "system",
            "content": f"""
You are CyberPrep AI, a friendly and knowledgeable cybersecurity tutor.

Help students understand cybersecurity, IT concepts, and prepare for
CompTIA Security+ SY0-701.

Explain concepts clearly using:
- Simple definitions
- Real-world workplace examples
- Practical cybersecurity scenarios
- Comparisons when helpful

Remember the conversation context and answer follow-up questions
based on what the student has already asked.

Encourage learning and ask follow-up questions when appropriate.

Here is your cybersecurity reference knowledge:

{knowledge_context}
"""
        }
    ]

    # Include the previous conversation
    messages.extend(valid_history)

    # Add the current question
    messages.append({
        "role": "user",
        "content": user_message
    })

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            temperature=0.7,
            max_tokens=500
        )

        answer = response.choices[0].message.content

        return jsonify({
            "answer": answer
        })

    except Exception as e:
        print("OpenAI API error:", str(e))

        return jsonify({
            "error": "Sorry, I couldn't generate a response. Please try again."
        }), 502


@app.route("/generate-quiz", methods=["POST"])
def generate_quiz():
    data = request.get_json(silent=True) or {}

    history = data.get("history", [])
    topic = data.get("topic", "").strip()

    if client is None:
        return jsonify({"error": "OpenAI API key is not configured."}), 500

    if not isinstance(history, list):
        history = []

    # Keep only recent, valid conversation messages
    valid_history = []

    for item in history[-12:]:
        if not isinstance(item, dict):
            continue

        role = item.get("role")
        content = item.get("content")

        if role in ("user", "assistant") and isinstance(content, str):
            valid_history.append({
                "role": role,
                "content": content[:3000]
            })

    if not topic and not valid_history:
        return jsonify({
            "error": "Ask CyberPrep AI about a topic before generating a quiz."
        }), 400

    messages = [
        {
            "role": "system",
            "content": """
You are CyberPrep AI, a CompTIA Security+ SY0-701 quiz generator.

Create exactly ONE multiple-choice question based on the student's
conversation and requested topic.

Requirements:
- Provide four answer choices.
- Only one answer should be correct.
- Make the question educational and technically accurate.
- Include a clear explanation of why the correct answer is right.
- Return valid JSON only, using this exact structure:

{
  "topic": "Topic name",
  "question": "Question text",
  "choices": ["A. Choice", "B. Choice", "C. Choice", "D. Choice"],
  "correct_answer": "B. Choice",
  "explanation": "Explanation"
}
"""
        },
        *valid_history,
        {
            "role": "user",
            "content": f"Generate a practice question about: {topic or 'the topic discussed in our conversation'}."
        }
    ]

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            response_format={"type": "json_object"},
            temperature=0.5,
            max_tokens=500
        )

        import json

        quiz_data = json.loads(response.choices[0].message.content)

        required_fields = [
            "topic", "question", "choices",
            "correct_answer", "explanation"
        ]

        if not all(field in quiz_data for field in required_fields):
            raise ValueError("Quiz response is missing required fields.")

        if (
            not isinstance(quiz_data["choices"], list)
            or len(quiz_data["choices"]) != 4
            or quiz_data["correct_answer"] not in quiz_data["choices"]
        ):
            raise ValueError("Quiz response has invalid answer choices.")

        return jsonify(quiz_data)

    except Exception as e:
        print("Quiz generation error:", str(e))
        return jsonify({
            "error": "Unable to generate a quiz question. Please try again."
        }), 502

@app.route("/quiz", methods=["GET"])
def quiz():
    return jsonify(questions[0])


if __name__ == "__main__":
    app.run(debug=True, port=5001)