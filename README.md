# Letterboxd Diary Analyser

Turn your [Letterboxd](https://letterboxd.com) diary export into a year-in-review report — as a web page, a rich terminal printout, or an interactive Jupyter notebook with charts.

---

## Features

- A web page that shows your year at a glance. Drop your export on it, nothing to install
- Enriches your raw diary CSV with full TMDB metadata: director, DP, writers, cast, genres, runtime, languages, and production countries
- Generates a year-in-review terminal report with tables and bar charts right in your shell
- Interactive Jupyter notebook with matplotlib/seaborn charts for deeper exploration
- No AI services required — just a free [TMDB API key](https://www.themoviedb.org/settings/api)

---

## Quick Start (Web)

The nicest way to look at it. Nothing to install, nothing to run.

1. Go to **letterboxd.com → Profile → Import & Export → Export Your Data** and download the zip.
2. Open `web/index.html` in your browser.
3. Drop the zip on the page.

Every block is one film, and a darker block has a higher rating. Point at a block to read it, click it to open the film on Letterboxd, and use the buttons below to stack the blocks by month, rating or decade. Click a name in the lists to see which films it stands for.

Letterboxd leaves directors, actors, genres, languages and running times out of the export. To add them, paste a free [TMDB API key](https://www.themoviedb.org/settings/api) into the page and press **Fetch details**. **Save enriched CSV** then gives you a `diary_enriched_all.csv` that also works in the terminal report and the notebook.

Your diary and your key stay in your browser. Titles and release years go to TMDB when you fetch, and the font comes from Google Fonts. Offline, the page uses a system font instead.

### Putting it online

The page is set up for Cloudflare Workers as plain files, with the settings in `wrangler.jsonc`. Only the `web/` folder is uploaded, so a diary or `.env` in the project folder stays on your computer. Connect the repository once:

1. In the Cloudflare dashboard, open **Workers & Pages**, select **Create application**, then **GitHub**, and choose this repository. If it is not in the list, give Cloudflare access to it in [GitHub's settings](https://github.com/settings/installations).
2. Name it `letterboxd-data-analysis`, leave the build command empty and leave the other settings as they are. The name must match `name` in `wrangler.jsonc`, or the build fails.
3. Select **Save and Deploy**.

After that, every push to `main` updates the site. To see the page the way Cloudflare serves it, run `npx wrangler dev`.

---

## Quick Start (Terminal)

No notebook, no setup beyond a TMDB key.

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
├── wrangler.jsonc               ← Cloudflare Workers settings
├── web/                         ← the web page, and all that goes online
│   ├── index.html               ← open it in a browser
│   ├── app.js                   ← reads the export, draws the page, fetches from TMDB
│   ├── style.css
│   └── sample.js                ← made-up diary behind "Look around with a sample"
└── src/
    ├── report.py                ← terminal CLI report
    ├── add_data.ipynb           ← enrichment notebook
    └── loged_movies_analysis.ipynb  ← analysis & charts notebook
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
