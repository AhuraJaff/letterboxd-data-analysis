import pandas as pd
from google import genai
from google.genai import types
from pydantic import BaseModel, TypeAdapter
import time
import os
from pathlib import Path
from dotenv import load_dotenv
from tqdm import tqdm

# --- PATHS & CONFIGURATION ---
ROOT_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT_DIR
BATCH_SIZE = 5  # Reduced from 20 to 5 to prevent crashes

load_dotenv(ROOT_DIR / ".env")
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("❌ API Key not found in .env file")

client = genai.Client(api_key=api_key)
INPUT_FILE = DATA_DIR / 'diary_enriched_all.csv'
OUTPUT_FILE = DATA_DIR / 'diary_enriched_final.csv'
OUTPUT_FILE.parent.mkdir(parents=True, exist_ok=True)

# --- SCHEMA ---
class MovieAnalysis(BaseModel):
    movie_id: int
    themes: list[str]
    nanogenres: list[str]

class BatchResponse(BaseModel):
    results: list[MovieAnalysis]

def process_batch(batch_df):
    """Generates prompts for a list of movies with retry logic."""
    
    # Construct the prompt
    movies_text = ""
    for _, row in batch_df.iterrows():
        movies_text += f"""
        ID: {row['id_temp']}
        Title: {row['Name']} ({row['Year']})
        Overview: {row['Overview']}
        ---"""

    prompt = f"""
    Analyze the following list of films.
    Return a JSON object containing a list of results.
    IMPORTANT: Return the exact 'movie_id' provided for each film.
    
    Definitions:
    - THEMES: 2-4 descriptive phrases (e.g., "Family dysfunction", "War").
    - NANOGENRES: 2-4 single-word emotional descriptors (e.g., "Creepy", "Melancholic").

    FILMS TO PROCESS:
    {movies_text}
    """

    # Retry logic (3 attempts per batch)
    retries = 3
    for attempt in range(retries):
        try:
            response = client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=BatchResponse,
                    temperature=0.3
                )
            )
            
            # Parse Result
            result_data = TypeAdapter(BatchResponse).validate_json(response.text)
            return result_data.results

        except Exception as e:
            error_msg = str(e)
            if "429" in error_msg or "RESOURCE_EXHAUSTED" in error_msg:
                wait_time = 30 * (attempt + 1)
                print(f"\n⏳ Rate limit hit. Waiting {wait_time}s before retry...")
                time.sleep(wait_time)
            else:
                print(f"⚠️ Batch failed (Attempt {attempt+1}): {e}")
                time.sleep(2)
                
    return [] # Return empty list if all retries fail

# --- MAIN EXECUTION ---

# 1. Load Existing Progress
if OUTPUT_FILE.exists():
    print(f"🔄 Found existing progress in {OUTPUT_FILE}. Resuming...")
    df_existing = pd.read_csv(OUTPUT_FILE)
    processed_ids = df_existing['Name'].tolist()
else:
    df_existing = pd.DataFrame()
    processed_ids = []

# 2. Load Source Data
try:
    df = pd.read_csv(INPUT_FILE)
    df = df.fillna({'Overview': 'No overview.', 'Year': 'Unknown'})
    # Create temp ID for safe mapping
    df['id_temp'] = range(len(df))
except FileNotFoundError:
    print(f"⚠️ '{INPUT_FILE}' not found.")
    exit()

# Filter remaining
movies_to_process = df[~df['Name'].isin(processed_ids)]
print(f"⚡ Remaining movies: {len(movies_to_process)}")

new_results = []

# 3. Batch Loop
# Iterate through the DataFrame in chunks of BATCH_SIZE
for start_idx in tqdm(range(0, len(movies_to_process), BATCH_SIZE), desc="Processing Batches"):
    
    # Get the chunk
    batch = movies_to_process.iloc[start_idx : start_idx + BATCH_SIZE]
    
    # Call API
    batch_results = process_batch(batch)
    
    # Map results back to the batch rows
    # We use a dictionary for O(1) lookups: {movie_id: result_object}
    results_map = {res.movie_id: res for res in batch_results}
    
    for _, row in batch.iterrows():
        m_id = row['id_temp']
        row_data = row.to_dict()
        
        if m_id in results_map:
            data = results_map[m_id]
            row_data['Themes'] = "; ".join(data.themes)
            row_data['Nanogenres'] = ", ".join(data.nanogenres)
        else:
            row_data['Themes'] = "Analysis Failed"
            row_data['Nanogenres'] = "Analysis Failed"
        
        new_results.append(row_data)

    # 4. Save Checkpoint (After every batch)
    temp_df = pd.DataFrame(new_results)
    write_header = not OUTPUT_FILE.exists()
    temp_df.drop(columns=['id_temp'], inplace=True, errors='ignore') # Clean up temp ID
    temp_df.to_csv(OUTPUT_FILE, mode='a', header=write_header, index=False)
    new_results = [] # Clear memory
    
    # Small polite sleep
    time.sleep(1)

print(f"✅ Done! All data saved to {OUTPUT_FILE}")