# Letterboxd Diary Analyser

Turn your [Letterboxd](https://letterboxd.com) diary export into a year-in-review report — either as a rich terminal printout or as an interactive Jupyter notebook with charts.

---

## Features

- Enriches your raw diary CSV with full TMDB metadata: director, DP, writers, cast, genres, runtime, languages, and production countries
- Generates a year-in-review terminal report with tables and bar charts right in your shell
- Interactive Jupyter notebook with matplotlib/seaborn charts for deeper exploration
- No AI services required — just a free [TMDB API key](https://www.themoviedb.org/settings/api)

---

## Quick Start (Terminal)

The fastest way to get a report. No notebook, no setup beyond a TMDB key.

**1. Get your Letterboxd diary**

Go to **letterboxd.com → Profile → Import & Export → Export Your Data** and download the zip. Extract `diary.csv`.

**2. Get a TMDB API key**

Sign up for free at [themoviedb.org](https://www.themoviedb.org/settings/api). Takes about a minute.

**3. Set up the project**

```bash
git clone <this-repo>
cd letterboxd-data-analysis

python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

pip install pandas requests python-dotenv rich
```

**4. Run the report**

```bash
# Pass everything on the command line
python src/report.py --csv path/to/diary.csv --tmdb-key YOUR_KEY

# Or put your key in a .env file and skip --tmdb-key
echo "TMDB_API_KEY=YOUR_KEY" > .env
python src/report.py --csv path/to/diary.csv
```

The script enriches your diary (fetching from TMDB — allow a few minutes for large libraries), then prints your year-in-review directly in the terminal.

### Options

| Flag                   | Description                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `--csv PATH`           | Path to `diary.csv` (or a pre-enriched CSV). Defaults to `diary_enriched_all.csv` / `diary.csv` in the current directory. |
| `--tmdb-key KEY`       | TMDB API key. Falls back to `TMDB_API_KEY` in `.env`.                                                                     |
| `--year YEAR`          | Year to analyse. Defaults to the most recent year in the diary.                                                           |
| `--save-enriched PATH` | Save the TMDB-enriched CSV to this path for future runs (skips re-fetching).                                              |

### Tip: Save the enriched CSV once, reuse it

```bash
# First run: enrich and save
python src/report.py --csv diary.csv --save-enriched diary_enriched_all.csv

# Subsequent runs: instant (no API calls)
python src/report.py --csv diary_enriched_all.csv --year 2024
```

---

## Notebook Workflow (charts & deeper analysis)

**1. Install the full dependencies**

```bash
pip install pandas requests python-dotenv rich matplotlib seaborn
```

**2. Enrich your diary**

Open `src/add_data.ipynb` and run all cells. It reads `diary.csv` from the project root and writes `diary_enriched_all.csv`.

> Set `TMDB_API_KEY` in a `.env` file in the project root before running.

**3. Analyse**

Open `src/loged_movies_analysis.ipynb`. Change `ANALYSIS_YEAR` in the first cell if needed, then run all cells to get:

- Summary stats (watches, rewatches, unique directors, DPs, total runtime)
- Decade distribution chart
- Movie-age stats
- Top directors, actors, genres, countries, and languages — each with a bar chart
- Monthly and weekly activity charts
- Day-of-week breakdown

---

## Project Structure

```
letterboxd-data-analysis/
├── diary.csv                    ← your Letterboxd export (git-ignored)
├── diary_enriched_all.csv       ← enriched with TMDB data (git-ignored)
├── .env                         ← TMDB_API_KEY=... (git-ignored)
├── src/
│   ├── report.py                ← terminal CLI report
│   ├── add_data.ipynb           ← enrichment notebook
│   └── loged_movies_analysis.ipynb  ← analysis & charts notebook
└── loged_movies_analysis.html   ← example output
```

---

## Environment Variables

Create a `.env` file in the project root:

```
TMDB_API_KEY=your_tmdb_api_key_here
```

---

## Requirements

| Package         | Purpose                       |
| --------------- | ----------------------------- |
| `pandas`        | Data manipulation             |
| `requests`      | TMDB API calls                |
| `python-dotenv` | `.env` file support           |
| `rich`          | Terminal report formatting    |
| `matplotlib`    | Charts (notebook only)        |
| `seaborn`       | Chart styling (notebook only) |

Install everything at once:

```bash
pip install pandas requests python-dotenv rich matplotlib seaborn
```
