"""Cache official instructor transcripts for exact videos in the PDF lecture guide."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from html import unescape
import json
from pathlib import Path
import re
from urllib.request import urlopen

PROJECT = Path(__file__).resolve().parents[1]
ORIGIN = "https://nptel.ac.in"
OUTPUT = PROJECT / ".workspace-index/youtube-review/nptel"


def get(path):
    with urlopen(ORIGIN + path, timeout=12) as response:
        return response.read().decode("utf-8")


def fetch_transcript(path, indexed):
    try:
        html = unescape(get(path))
        match = re.search(r'"youtubeId":\[0,"([\w-]{11})"\]', html)
        if not match or match[1] not in indexed:
            return "unmatched", path
        key = match[1]
        if (OUTPUT / (key + ".json")).is_file():
            return "cached", path
        video = json.loads(get(path + "/transcript"))
        if not video.get("cues"):
            return "empty", path
        video.update(videoId=key, lesson=ORIGIN + path)
        (OUTPUT / (key + ".json")).write_text(json.dumps(video, ensure_ascii=False), encoding="utf-8")
        return "recovered", path
    except (OSError, ValueError) as error:
        return str(error), path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("courses", nargs="+")
    args = parser.parse_args()
    if any(not re.fullmatch(r"\d{9}", course) for course in args.courses):
        parser.error("Expected nine-digit NPTEL course IDs")
    indexed = json.loads((PROJECT / "public/data/lecture-guide.json").read_text(encoding="utf-8"))["videos"]
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for course in args.courses:
        prefix = "/courses/" + course + "/lesson/"
        try:
            html = get("/courses/" + course + "?tab=lessons")
            lessons = list(dict.fromkeys(re.findall(re.escape(prefix) + r"\d+", html)))
            print(course, len(lessons), "lesson paths", flush=True)
            with ThreadPoolExecutor(max_workers=5) as pool:
                for status, path in pool.map(lambda p: fetch_transcript(p, indexed), lessons):
                    print(status, path, flush=True)
        except OSError as error:
            print(course, str(error), flush=True)


if __name__ == "__main__":
    main()
