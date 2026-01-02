# Letterboxd Data Analysis

This repo contains a set of scripts and notebooks for loading Letterboxd diary exports, augmenting them with Gemini metadata, and visualizing yearly watching habits.

## Getting Started

1. **Install dependencies** (inside the provided `.venv` or create your own):

   ```bash
   pip install -r requirements.txt
   ```

   > If you do not keep a requirements file handy, install the core tools directly: `pandas`, `python-dotenv`, `google-genai`, `seaborn`, `matplotlib`, `tqdm`.

2. **Environment variables**: add a `.env` file with `GEMINI_API_KEY=<your key>` for the AI tagging scripts.

3. **Source data**: place your Letterboxd CSV exports (e.g., `diary.csv`) in the repo root. These files are listed in `.gitignore` so they remain local-only.

## Key Files (code now lives in `src/`)

- `src/ai_theme.py` – batches the diary through Gemini and writes `diary_enriched_final.csv` (extended metadata file).
- `src/loged_movies_analysis.ipynb` – data prep + visualization notebook for the 2025 slice of the diary.
- `src/add_data.ipynb` – helper notebook for data cleanup/import experiments.
- `loged_movies_analysis.html` – **expected output example** produced from the notebook after execution; use it as a visual reference for the intended charts.

## Current Caveats

- **Gemini Quotas/Speed**: The `ai_theme.py` workflow technically runs, but with the existing quota it takes an impractical amount of time to finish. Increase quota/switch plans or use a faster model if you want to rely on it.
- **Large files**: CSV datasets are ignored by git. If you need to share results, export only the lightweight HTML/PNG artifacts.

## Workflow Overview

1. Run `python -m src.ai_theme` from the repo root to enrich the diary CSV with AI-generated annotations.
2. Open `src/loged_movies_analysis.ipynb`, execute all cells, and confirm the plots match the example stored in `loged_movies_analysis.html`.
3. Export refreshed HTML/PNG outputs for sharing or publishing.

Feel free to adjust batching parameters, palettes, or KPIs to fit your own Letterboxd analysis goals.
