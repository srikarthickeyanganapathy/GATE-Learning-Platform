"""Inventory PDF-linked YouTube sources and cache available public lecture evidence."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import Request, urlopen
import argparse
import json
import re
import sys

PROJECT = Path(__file__).resolve().parents[1]
INDEX = PROJECT / ".workspace-index"
CACHE = INDEX / "youtube-review"
HOST = "https://www.youtube.com"
HEADERS = {"User-Agent": "Mozilla/5.0", "Accept-Language": "en-US,en;q=0.9"}
DECODER = json.JSONDecoder()


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def fetch(url, payload=None):
    headers = HEADERS if payload is None else dict(HEADERS, **{"Content-Type": "application/json", "Origin": HOST})
    data = None if payload is None else json.dumps(payload).encode()
    with urlopen(Request(url, headers=headers, data=data), timeout=14) as response:
        return response.read().decode("utf-8")


def extract(html, variable):
    match = re.search(r"\b" + variable + r"\s*=\s*(?=[{\[])", html)
    return DECODER.raw_decode(html[match.end():])[0] if match else {}


def values(node, name):
    if isinstance(node, dict):
        if name in node:
            yield node[name]
        for child in node.values():
            yield from values(child, name)
    elif isinstance(node, list):
        for child in node:
            yield from values(child, name)


def first(node, name, default=None):
    return next(values(node, name), default)


def label(value):
    if isinstance(value, str):
        return value
    if not isinstance(value, dict):
        return ""
    return value.get("simpleText") or value.get("content") or "".join(item.get("text", "") for item in value.get("runs", []))


def references():
    audit = read_json(INDEX / "resource-links.json")["links"]
    strict = read_json(INDEX / "pdf-index.json")["documents"]
    found = {}
    rows = [(link["url"], link["sources"]) for link in audit]
    for doc in strict:
        rows.extend((link["url"], [{"file":doc["path"],"page":link["page"],"label":link.get("title"),"section":link.get("section")}]) for link in doc["links"])
    for url, source_rows in rows:
        parts = urlsplit(url)
        if parts.hostname not in {"www.youtube.com", "youtube.com", "m.youtube.com", "youtu.be"}:
            continue
        query = parse_qs(parts.query)
        vid = query.get("v", [parts.path.split("/")[-1] if parts.hostname=="youtu.be" else ""])[0]
        playlist = query.get("list", [""])[0]
        if re.fullmatch(r"[\w-]{11}", vid):
            kind, key, target = "video", vid, HOST+"/watch?v="+vid
        elif re.fullmatch(r"[\w-]{10,80}", playlist):
            kind, key, target = "playlist", playlist, HOST+"/playlist?list="+playlist
        elif re.fullmatch(r"/@[\w.-]+(?:/videos)?/?", parts.path):
            kind, key, target = "channel", parts.path.split("/")[1], HOST+"/"+parts.path.split("/")[1]+"/videos"
        else:
            continue
        row = found.setdefault(target, dict(kind=kind, key=key, url=target, references=[]))
        for source in source_rows:
            if not source["file"].lower().endswith(".pdf"):
                continue
            ref = dict(file=source["file"], page=source.get("page"), label=source.get("label"), section=source.get("section"), url=url)
            if ref not in row["references"]:
                row["references"].append(ref)
    return [row for row in found.values() if row["references"]]


def playlist_items(data):
    found = {}
    for key in ("lockupViewModel","playlistVideoRenderer","videoRenderer"):
        for item in values(data,key):
            video = item.get("contentId") or item.get("videoId")
            if not video or not re.fullmatch(r"[\w-]{11}",video):
                continue
            title = label(item.get("title")) or label(item.get("metadata",{}).get("lockupMetadataViewModel",{}).get("title"))
            if title:
                found.setdefault(video,dict(id=video,title=title))
    return found


def chapter_time(line):
    match = re.match(r"^\s*(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)\s+[-–—]?\s*(.+)$",line)
    if match:
        hour, minute, second, title = match.groups()
        return dict(seconds=int(hour or 0)*3600+int(minute)*60+int(second),title=title)


def caption_info(player):
    tracks = first(player,"captionTracks",[])
    tracks.sort(key=lambda track:(not track.get("languageCode","").startswith("en"),track.get("kind")=="asr"))
    if not tracks:
        return dict(captionStatus="No caption track shown")
    for track in tracks[:2]:
        url=track.get("baseUrl","")
        if urlsplit(url).hostname!="www.youtube.com":
            continue
        try:
            response=fetch(url+"&fmt=json3")
            if not response.strip():
                continue
            segments=[]
            for event in json.loads(response).get("events",[]):
                line=" ".join("".join(x.get("utf8","") for x in event.get("segs",[])).split())
                if line:
                    segments.append([event.get("tStartMs",0)//1000,line])
            if segments:
                return dict(captionStatus="Caption text recovered", captionLanguage=track.get("languageCode"),captions=segments)
        except (OSError,ValueError):
            continue
    return dict(captionStatus="Caption track listed, but no caption text returned", captionLanguage=tracks[0].get("languageCode"))


def video_info(html, data, key, captions):
    player=extract(html,"ytInitialPlayerResponse")
    video=player.get("videoDetails",{})
    state=player.get("playabilityStatus",{})
    if not video.get("title"):
        return dict(status="Unavailable",reason=state.get("reason") or "The page did not expose video metadata.")
    desc=video.get("shortDescription","")
    chapters={c["timeRangeStartMillis"]//1000:label(c.get("title")) for c in values(data,"chapterRenderer") if "timeRangeStartMillis" in c}
    for chapter in filter(None,map(chapter_time,desc.splitlines())):
        chapters[chapter["seconds"]]=chapter["title"]
    summary=[label(v.get("text")) for v in values(first(data,"videoSummaryContentViewModel",{}),"videoSummaryParagraphViewModel")]
    micro=first(player,"playerMicroformatRenderer",{})
    result=dict(status="Available",title=video["title"],creator=video.get("author"),seconds=int(video.get("lengthSeconds") or 0),
                published=micro.get("publishDate"), chapters=[dict(seconds=s,title=t) for s,t in sorted(chapters.items()) if t],
                platformOverview=" ".join(filter(None,summary)), description=desc)
    if captions:
        result.update(caption_info(player))
    return result


def collection_info(html, data, kind):
    header=first(data,"playlistHeaderRenderer",{})
    meta=first(data,"channelMetadataRenderer",{})
    initial=first(data,"twoColumnBrowseResultsRenderer",data)
    items=playlist_items(initial)
    raw_count=label(header.get("numVideosText"))
    count_match=re.search(r"[\d,]+",raw_count)
    count=int(count_match[0].replace(",","")) if count_match else None
    continuation=[r.get("token") for r in values(initial,"continuationCommand")]
    key=re.search(r'"INNERTUBE_API_KEY":"([^"]+)"',html)
    version=re.search(r'"INNERTUBE_CLIENT_VERSION":"([^"]+)"',html)
    processed=set()
    while items and kind=="playlist" and (count is None or len(items)<count) and key and version:
        token=next((t for t in continuation if t and t not in processed),None)
        if not token:
            break
        processed.add(token)
        try:
            page=json.loads(fetch(HOST+"/youtubei/v1/browse?"+urlencode({"key":key[1]}),
                                  {"context":{"client":{"clientName":"WEB","clientVersion":version[1],"hl":"en","gl":"US"}},"continuation":token}))
        except (OSError,ValueError):
            continue
        extra=playlist_items(page)
        if not extra.keys()-items.keys():
            continue
        items.update(extra)
        continuation.extend(r.get("token") for r in values(page,"continuationCommand"))
    title=label(header.get("title")) or meta.get("title") or label(first(data,"playlistMetadataRenderer",{}).get("title"))
    return dict(status="Available" if title or items else "Unavailable", title=title,creator=label(header.get("ownerText")),
                declaredVideos=count, items=list(items.values()),complete=bool(count is not None and len(items)>=count))


def review(row, member=False, refresh_playlists=False):
    kind,key=row["kind"],row["key"]
    path=CACHE/f"{kind}-{key.lstrip('@')}.json"
    if path.exists() and not (kind=="playlist" and refresh_playlists):
        data=read_json(path)
        if data["status"]=="Available" or data.get("reason")!="Request failed":
            return data
    try:
        html=fetch(row["url"])
        data=extract(html,"ytInitialData")
        result=video_info(html,data,key,not member) if kind=="video" else collection_info(html,data,kind)
    except (OSError,ValueError) as exc:
        result=dict(status="Unavailable",reason="Request failed",detail=str(exc))
    result.update(key=key,url=row["url"],kind=kind)
    path.write_text(json.dumps(result,ensure_ascii=False),encoding="utf-8")
    return result


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workers",type=int,default=8)
    parser.add_argument("--refresh-playlists",action="store_true")
    parser.add_argument("--members",action="store_true",help="Also fetch evidence for the distinct videos in linked playlists.")
    args=parser.parse_args()
    CACHE.mkdir(parents=True,exist_ok=True)
    refs=references()
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        top=[]
        for i,(row,result) in enumerate(zip(refs,pool.map(lambda row:review(row,refresh_playlists=args.refresh_playlists),refs)),1):
            record={**row,**result}
            top.append(record)
            print(f"{i}/{len(refs)} {record['kind']} {record['status']} {record.get('title') or record['key']} ({len(record.get('items',[]))} items)",flush=True)
        (CACHE/"sources.json").write_text(json.dumps(top,ensure_ascii=False,indent=2),encoding="utf-8")
        if args.members:
            direct={r["key"] for r in top if r["kind"]=="video"}
            members={item["id"] for r in top if r["kind"]=="playlist" for item in r.get("items",[])}-direct
            queue=[dict(kind="video",key=vid,url=HOST+"/watch?v="+vid) for vid in sorted(members)]
            print(f"Indexing {len(queue)} distinct playlist videos",flush=True)
            for i,_ in enumerate(pool.map(lambda row:review(row,member=True),queue),1):
                if i%50==0 or i==len(queue):
                    print(f"{i}/{len(queue)} playlist videos checked",flush=True)


if __name__=="__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
