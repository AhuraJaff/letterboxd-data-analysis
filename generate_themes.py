import pandas as pd
from pathlib import Path

def analyze_movie_themes(row):
    """Generate themes (2-4 descriptive phrases) and nanogenres (2-4 emotional/tonal words)"""
    
    name = str(row.get('Name', ''))
    year = row.get('Year', '')
    overview = str(row.get('Overview', ''))
    genres = str(row.get('Genres', ''))
    director = str(row.get('Director', ''))
    
    themes = []
    nanogenres = []
    
    overview_lower = overview.lower()
    
    # THEMES - Descriptive phrases about content/subject matter
    
    # Violence and transgression
    if any(w in overview_lower for w in ['violence', 'violent', 'murder', 'kill', 'brutal', 'gore']):
        if any(w in overview_lower for w in ['sex', 'sexual', 'erotic']):
            themes.append('Intense violence and sexual transgression')
        else:
            themes.append('Violence and brutality')
    
    # Family themes
    if any(w in overview_lower for w in ['family', 'father', 'mother', 'son', 'daughter', 'parent', 'child']):
        if any(w in overview_lower for w in ['dysfunct', 'abuse', 'trauma', 'conflict']):
            themes.append('Family dysfunction and trauma')
        elif any(w in overview_lower for w in ['loss', 'death', 'grief']):
            themes.append('Family and loss')
        else:
            themes.append('Family relationships')
    
    # War and survival
    if 'War' in genres or any(w in overview_lower for w in ['war', 'battle', 'soldier', 'combat']):
        themes.append('War and survival')
    
    # Existential themes
    if any(w in overview_lower for w in ['meaning', 'exist', 'purpose', 'life', 'death']):
        if any(w in overview_lower for w in ['isolation', 'alone', 'lonely']):
            themes.append('Existential dread and isolation')
        else:
            themes.append('Existential questioning')
    
    # Love and relationships
    if any(w in overview_lower for w in ['love', 'romance', 'relationship', 'affair']):
        if any(w in overview_lower for w in ['loss', 'tragic', 'doomed']):
            themes.append('Tragic love and loss')
        else:
            themes.append('Love and romance')
    
    # Identity and self-discovery
    if any(w in overview_lower for w in ['identity', 'self', 'who am i', 'discover']):
        themes.append('Identity and self-discovery')
    
    # Memory and past
    if any(w in overview_lower for w in ['memory', 'past', 'remember', 'amnesia', 'forget']):
        themes.append('Memory and the past')
    
    # Art and creativity
    if any(w in overview_lower for w in ['artist', 'art', 'music', 'paint', 'creative', 'film']):
        themes.append('Art and creative expression')
    
    # Power and corruption
    if any(w in overview_lower for w in ['power', 'corrupt', 'control', 'authority', 'dictator']):
        themes.append('Power and corruption')
    
    # Revenge
    if any(w in overview_lower for w in ['revenge', 'vengeance', 'payback']):
        themes.append('Revenge and justice')
    
    # Social commentary
    if any(w in overview_lower for w in ['society', 'class', 'poverty', 'rich', 'inequality']):
        themes.append('Social critique and inequality')
    
    # Coming of age
    if any(w in overview_lower for w in ['young', 'youth', 'adolesc', 'grow up', 'childhood']):
        themes.append('Coming of age')
    
    # Crime and morality
    if 'Crime' in genres or any(w in overview_lower for w in ['crime', 'criminal', 'thief', 'heist']):
        themes.append('Crime and moral ambiguity')
    
    # NANOGENRES - Emotional/tonal single-word descriptors
    
    # Horror tones
    if 'Horror' in genres:
        nanogenres.extend(['Creepy', 'Fear'])
        if any(w in overview_lower for w in ['shock', 'disturb', 'graphic']):
            nanogenres.append('Shock')
        if any(w in overview_lower for w in ['atmospher', 'slow', 'tension']):
            nanogenres.append('Atmospheric')
        if any(w in overview_lower for w in ['supernatural', 'ghost', 'demon']):
            nanogenres.append('Supernatural')
    
    # Thriller tones
    if 'Thriller' in genres or any(w in overview_lower for w in ['suspense', 'tension', 'twist']):
        nanogenres.extend(['Suspenseful', 'Tense'])
    
    # Drama tones
    if 'Drama' in genres:
        if any(w in overview_lower for w in ['sad', 'tragic', 'grief', 'loss', 'death']):
            nanogenres.extend(['Melancholic', 'Tragic'])
        if any(w in overview_lower for w in ['contempl', 'quiet', 'slow', 'meditat']):
            nanogenres.extend(['Contemplative', 'Reflective'])
        if any(w in overview_lower for w in ['emotional', 'moving', 'touching']):
            nanogenres.append('Emotional')
    
    # Art-house tones
    if any(w in director.lower() for w in ['lynch', 'bergman', 'tarkovsky', 'godard', 'fellini']):
        nanogenres.extend(['Surreal', 'Philosophical'])
    
    # Dark/noir tones
    if any(w in overview_lower for w in ['dark', 'noir', 'grit', 'bleak']):
        nanogenres.extend(['Dark', 'Gritty'])
    
    # Uplifting tones
    if any(w in overview_lower for w in ['hope', 'uplifting', 'inspiring', 'triumph']):
        nanogenres.extend(['Uplifting', 'Hopeful'])
    
    # Intense/visceral
    if any(w in overview_lower for w in ['intense', 'raw', 'visceral', 'brutal']):
        nanogenres.extend(['Intense', 'Visceral'])
    
    # Whimsical/quirky
    if any(w in overview_lower for w in ['whimsical', 'quirky', 'charming']):
        nanogenres.extend(['Whimsical', 'Quirky'])
    
    # Mystery/enigmatic
    if 'Mystery' in genres or any(w in overview_lower for w in ['mystery', 'enigma', 'puzzle']):
        nanogenres.extend(['Mysterious', 'Enigmatic'])
    
    # Dread
    if any(w in overview_lower for w in ['dread', 'ominous', 'foreboding']):
        nanogenres.append('Dread')
    
    # Romantic
    if 'Romance' in genres:
        nanogenres.extend(['Romantic', 'Tender'])
    
    # Action-packed
    if 'Action' in genres:
        nanogenres.extend(['Thrilling', 'Explosive'])
    
    # Comedy tones
    if 'Comedy' in genres:
        if any(w in overview_lower for w in ['dark', 'black comedy', 'satir']):
            nanogenres.extend(['Satirical', 'Absurd'])
        else:
            nanogenres.extend(['Humorous', 'Lighthearted'])
    
    # Limit to 2-4 items each
    themes = list(dict.fromkeys(themes))[:4]
    nanogenres = list(dict.fromkeys(nanogenres))[:4]
    
    # Ensure at least 2 of each
    if len(themes) < 2 and genres != 'nan':
        genre_list = genres.split(';')
        for g in genre_list[:2]:
            if g.strip() and g.strip() not in themes:
                themes.append(g.strip())
    
    if len(nanogenres) < 2:
        if 'Drama' in genres and 'Emotional' not in nanogenres:
            nanogenres.append('Emotional')
        if len(nanogenres) < 2:
            nanogenres.append('Cinematic')
    
    return {
        'Themes': ', '.join(themes) if themes else None,
        'Nanogenres': ', '.join(nanogenres) if nanogenres else None
    }

# Load the enriched data
enriched_path = Path('diary_enriched_all.csv')
if not enriched_path.exists():
    print("diary_enriched_all.csv not found. Using diary_2025_enriched_first100.csv instead.")
    enriched_path = Path('diary_2025_enriched_first100.csv')

df = pd.read_csv(enriched_path)

print(f"Processing {len(df)} movies...")

# Generate themes and nanogenres
results = []
for idx, row in df.iterrows():
    result = analyze_movie_themes(row)
    results.append(result)
    if (idx + 1) % 50 == 0:
        print(f"Processed {idx + 1}/{len(df)} movies...")

# Add to dataframe
themes_df = pd.DataFrame(results)
df_enriched = pd.concat([df, themes_df], axis=1)

# Save
output_path = enriched_path.stem + '_with_themes.csv'
df_enriched.to_csv(output_path, index=False)
print(f"\nSaved to {output_path}")
print(f"Added columns: Themes, Nanogenres")
print(f"\nSample themes: {df_enriched['Themes'].dropna().head(3).tolist()}")
print(f"Sample nanogenres: {df_enriched['Nanogenres'].dropna().head(3).tolist()}")
