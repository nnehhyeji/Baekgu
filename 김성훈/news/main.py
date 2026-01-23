import requests
from bs4 import BeautifulSoup
import datetime
import os
import time

import json

def clean_text(text):
    return text.strip()

def crawl_daum_news(company_name):
    # Calculate dates
    start_date = "20250101000000"
    now = datetime.datetime.now()
    end_date = now.strftime("%Y%m%d%H%M%S")
    
    # Search URL (Daum News Search)
    # sort=recency (active), period=u (custom), sd/ed (start/end date)
    base_url = "https://search.daum.net/search"
    
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }

    # Prepare data list
    articles = []

    # Prepare output file
    filename = f"{company_name}.json"
    
    page = 1
    count = 0
    max_pages = 5 # Limit to prevent infinite loops during testing

    print(f"Starting crawl for '{company_name}'...")

    while page <= max_pages:
        # p argument is page number (1, 2, 3...)
        params = {
            "w": "news",
            "sort": "recency",
            "q": company_name,
            "da": "STC",
            "sd": start_date,
            "ed": end_date,
            "period": "u",
            "p": page
        }

        try:
            response = requests.get(base_url, params=params, headers=headers)
            response.raise_for_status()
            soup = BeautifulSoup(response.text, 'html.parser')

            # Find news items
            # Updated selector based on debug.html
            news_items = soup.select(".c-list-basic > li")

            if not news_items:
                print(f"No more news found on page {page}.")
                break

            for item in news_items:
                # Get the link to the article
                # Look for links that are hosted on Daum (v.daum.net) for easier parsing
                # Link is usually in .item-title > strong > a
                link_elem = item.select_one(".item-title a")
                if not link_elem:
                    continue
                
                article_url = link_elem.get('href')
                
                if not article_url or "v.daum.net" not in article_url:
                    continue # Skip if not a Daum News hosted article

                try:
                    # Visit the article
                    art_response = requests.get(article_url, headers=headers)
                    art_sk = BeautifulSoup(art_response.text, 'html.parser')

                    # Extract Title
                    title_elem = art_sk.select_one("h3.tit_view")
                    if not title_elem:
                        continue
                    title = clean_text(title_elem.text)

                    # Extract Content
                    # Usual content container in Daum News
                    content_elem = art_sk.select_one(".article_view") 
                    if not content_elem:
                        content_elem = art_sk.select_one("#harmonyContainer") # Fallback

                    if content_elem:
                        # Remove unwanted scripts or styles
                        for script in content_elem(["script", "style"]):
                            script.decompose()
                        content = clean_text(content_elem.get_text())
                        
                        # Add to list
                        article_data = {
                            "title": title,
                            "url": article_url,
                            "content": content
                        }
                        articles.append(article_data)
                        
                        count += 1
                        print(f"Saved: {title}")
                        
                        # Politeness delay
                        time.sleep(0.5)
                
                except Exception as e:
                    print(f"Error parsing article {article_url}: {e}")
                    continue

            page += 1
            time.sleep(1) # Delay between search pages

        except Exception as e:
            print(f"Error on search page {page}: {e}")
            break

    # Save to JSON file
    with open(filename, "w", encoding="utf-8") as f:
        json.dump(articles, f, ensure_ascii=False, indent=4)

    print(f"\nCrawling completed. {count} articles saved to {filename}.")

if __name__ == "__main__":
    company = input("Enter company name to crawl: ")
    if company:
        crawl_daum_news(company)
    else:
        print("Please enter a valid company name.")
