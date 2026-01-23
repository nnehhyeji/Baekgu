import requests

url = "https://search.daum.net/search?w=news&sort=recency&q=%EC%82%BC%EC%84%B1%EC%A0%84%EC%9E%90&da=STC&sd=20250101000000&ed=20260116111140&period=u&p=1"
headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}

try:
    response = requests.get(url, headers=headers)
    response.raise_for_status()
    with open("debug.html", "w", encoding="utf-8") as f:
        f.write(response.text)
    print("Saved debug.html")
except Exception as e:
    print(f"Error: {e}")
