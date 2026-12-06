
from flask import Flask, request, jsonify
from flask_cors import CORS
from youtube_transcript_api import YouTubeTranscriptApi
from urllib.parse import urlparse, parse_qs
import re

app = Flask(__name__)

CORS(app, origins=[
    "http://localhost:5173",
    "http://localhost:5174"
])

youtube_api = YouTubeTranscriptApi()


def get_video_id(url):
    parsed = urlparse(url)
    host = parsed.hostname or ""

    if host in ("youtu.be", "www.youtu.be"):
        return parsed.path.strip("/").split("/")[0]

    if host.endswith("youtube.com"):
        if parsed.path == "/watch":
            return parse_qs(parsed.query).get("v", [None])[0]

        if parsed.path.startswith(("/embed/", "/shorts/", "/live/")):
            parts = parsed.path.strip("/").split("/")
            return parts[1] if len(parts) > 1 else None

    if re.fullmatch(r"[A-Za-z0-9_-]{11}", url):
        return url

    return None


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "success": True,
        "message": "LyricType Transcript Backend is running!"
    })


@app.route("/api/transcript", methods=["POST"])
def get_transcript():
    data = request.get_json(silent=True) or {}

    video_url = data.get("videoUrl", "").strip()
    language = data.get("language", "auto")

    video_id = get_video_id(video_url)

    if not video_id:
        return jsonify({
            "success": False,
            "message": "Please enter a valid YouTube URL."
        }), 400

    try:
        transcript_list = youtube_api.list(video_id)

        if language == "auto":
            preferred_languages = ["mr", "hi", "en"]
        else:
            preferred_languages = [language]

        try:
            transcript = transcript_list.find_transcript(
                preferred_languages
            )
        except Exception:
            transcript = next(iter(transcript_list), None)

        if transcript is None:
            return jsonify({
                "success": False,
                "message": "No captions are available for this video."
            }), 404

        fetched = transcript.fetch()

        # Keep the timing information for every caption.
        captions = []

        for snippet in fetched:
            text = snippet.text.strip()

            if not text:
                continue

            captions.append({
                "text": text,
                "start": float(snippet.start),
                "duration": float(snippet.duration)
            })

        if not captions:
            return jsonify({
                "success": False,
                "message": "The captions are empty."
            }), 404

        lyrics = "\n".join(
            caption["text"] for caption in captions
        )

        return jsonify({
            "success": True,
            "videoId": video_id,
            "lyrics": lyrics,
            "captions": captions,
            "language": transcript.language,
            "languageCode": transcript.language_code,
            "isGenerated": transcript.is_generated
        })

    except Exception as error:
        print("Transcript error:", repr(error))

        return jsonify({
            "success": False,
            "message": (
                "Could not retrieve captions. "
                "This video may not have accessible captions, "
                "or YouTube may be temporarily blocking the request."
            )
        }), 500


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
