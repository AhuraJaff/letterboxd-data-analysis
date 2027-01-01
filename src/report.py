"""
Letterboxd Diary Analyser — terminal report
Usage:
    python src/report.py --csv diary.csv --tmdb-key YOUR_KEY [--year 2025]
"""

from __future__ import annotations

import argparse
import os
import sys
import time
import unicodedata
from pathlib import Path

import pandas as pd
import requests
from dotenv import load_dotenv
from rich import box
from rich.console import Console
from rich.panel import Panel
from rich.progress import Progress, SpinnerColumn, TextColumn, BarColumn, MofNCompleteColumn
from rich.table import Table
from rich.text import Text

console = Console()

# ── TMDB helpers ───────────────────────────────────────────────────────────────

BASE = "https://api.themoviedb.org/3"
_EMPTY: dict = {
    "TMDB_ID": None, "Director": None, "DP": None, "Writers": None,
    "Actors": None, "Genres": None, "Original Language": None,
    "Spoken Languages": None, "Production Countries": None,
    "Runtime": None, "Release Date": None, "Tagline": None, "Overview": None,
}


def _unique_preserve(seq: list) -> list:
    seen, out = set(), []
    for x in seq:
        if x and x not in seen:
            seen.add(x)
            out.append(x)
    return out


def _plain(title: str) -> str:
    """A title without case, accents and punctuation."""
    return "".join(c for c in unicodedata.normalize("NFKD", title) if c.isalnum()).lower() or title


def _tmdb_search(session: requests.Session, api_key: str, title: str, year) -> dict | None:
    """Find the film a diary row means, or None when TMDB does not clearly have it.

    No details are better than those of another film. TMDB looks for the words in every
    title a film has and puts popular films first, so its first result may well be another
    film. Keep this in step with findFilm() in web/app.js.
    """
    year = int(year) if year and not pd.isna(year) else None

    def search(**extra) -> dict:
        params = {"api_key": api_key, "query": title, **extra}
        r = session.get(f"{BASE}/search/movie", params=params, timeout=10)
        r.raise_for_status()
        return r.json()

    def named(titles) -> bool:
        return any(t and _plain(t) == _plain(title) for t in titles)

    def same(film: dict) -> bool:
        return named([film.get("title"), film.get("original_title")])

    def years_later(film: dict) -> int:
        return int((film.get("release_date") or "0")[:4]) - year

    if year:
        # Letterboxd goes by the first showing anywhere. TMDB searches the years of all
        # showings, but dates a film by its run in cinemas. So it may date the right film
        # later than the diary does, never earlier: that is an old film that was shown again.
        films = [f for f in search(year=year).get("results", []) if years_later(f) >= 0]
        hits = [f for f in films if same(f)]
        if hits:
            # If several share title and year, the one with the most votes is the likeliest
            return max(hits, key=lambda f: f.get("vote_count", 0))
        # TMDB may list it under another name. The search finds it by any, but does not say which.
        for film in films[:3]:
            d = _tmdb_details(session, api_key, film["id"], "alternative_titles,translations")
            others = d.get("alternative_titles", {}).get("titles", [])
            english = [t["data"] for t in d.get("translations", {}).get("translations", [])
                       if t.get("iso_639_1") == "en"]
            if named(t.get("title") for t in others + english):
                return film

    # No year, or TMDB has moved the film to the next year since: only one that shares its title with no other
    found = search()
    hits = [f for f in found.get("results", []) if same(f)]
    sure = len(hits) == 1 and found.get("total_pages", 1) == 1
    return hits[0] if sure and (not year or years_later(hits[0]) in (0, 1)) else None


def _tmdb_details(session: requests.Session, api_key: str, movie_id: int, extra: str = "credits") -> dict:
    r = session.get(
        f"{BASE}/movie/{movie_id}",
        params={"api_key": api_key, "append_to_response": extra},
        timeout=10,
    )
    r.raise_for_status()
    return r.json()


def _enrich_row(session: requests.Session, api_key: str, row: pd.Series) -> dict:
    hit = _tmdb_search(session, api_key, row["Name"], row.get("Year"))
    if not hit:
        return _EMPTY.copy()
    d = _tmdb_details(session, api_key, hit["id"])
    crew = d.get("credits", {}).get("crew", []) or []
    cast = d.get("credits", {}).get("cast", []) or []
    directors = _unique_preserve([c["name"] for c in crew if c.get("job") == "Director"])
    dps = _unique_preserve([c["name"] for c in crew if c.get("job") in
                            ("Director of Photography", "Cinematography", "Cinematographer")])
    writers = _unique_preserve([c["name"] for c in crew if c.get("department") == "Writing"
                                 or c.get("job") in ("Writer", "Screenplay", "Author", "Story", "Teleplay")])
    actors = _unique_preserve([c["name"] for c in cast[:5]])
    genres = _unique_preserve([g["name"] for g in d.get("genres", [])])
    spoken = _unique_preserve([(l.get("english_name") or l.get("name")) for l in d.get("spoken_languages", [])])
    countries = _unique_preserve([c["name"] for c in d.get("production_countries", [])])
    return {
        "TMDB_ID": hit.get("id"),
        "Director": "; ".join(directors) or None,
        "DP": "; ".join(dps) or None,
        "Writers": "; ".join(writers) or None,
        "Actors": "; ".join(actors) or None,
        "Genres": "; ".join(genres) or None,
        "Original Language": d.get("original_language"),
        "Spoken Languages": "; ".join(spoken) or None,
        "Production Countries": "; ".join(countries) or None,
        "Runtime": d.get("runtime"),
        "Release Date": d.get("release_date"),
        "Tagline": d.get("tagline"),
        "Overview": d.get("overview"),
    }


def enrich_diary(df: pd.DataFrame, api_key: str) -> pd.DataFrame:
    """Fetch TMDB metadata for every row that is missing it."""
    needs_enrichment = "TMDB_ID" not in df.columns or df["TMDB_ID"].isna().any()
    if not needs_enrichment:
        return df

    session = requests.Session()
    records: list[dict] = []

    with Progress(
        SpinnerColumn(),
        TextColumn("[bold cyan]Fetching TMDB data…"),
        BarColumn(),
        MofNCompleteColumn(),
        console=console,
        transient=True,
    ) as progress:
        task = progress.add_task("enrich", total=len(df))
        for _, row in df.iterrows():
            try:
                records.append(_enrich_row(session, api_key, row))
            except Exception:
                records.append(_EMPTY.copy())
            time.sleep(0.25)
            progress.advance(task)

    meta_df = pd.DataFrame(records)
    # Merge: keep existing enriched columns if already present
    for col in meta_df.columns:
        if col not in df.columns:
            df[col] = meta_df[col].values
        else:
            # Fill only missing values
            mask = df[col].isna()
            df.loc[mask, col] = meta_df.loc[mask, col].values
    return df


# ── Report helpers ──────────────────────────────────────────────────────────────

def _explode_col(series: pd.Series, sep: str = ";") -> pd.Series:
    return (
        series.dropna().astype(str).str.split(sep).explode()
        .str.strip().replace("", pd.NA).dropna()
    )


def _top_table(title: str, series: pd.Series, col_name: str,
               value_name: str = "Count", n: int = 10) -> Table:
    counts = series.value_counts().head(n)
    tbl = Table(title=title, box=box.SIMPLE_HEAD, show_header=True,
                header_style="bold magenta")
    tbl.add_column("#", style="dim", width=3)
    tbl.add_column(col_name)
    tbl.add_column(value_name, justify="right", style="bold green")
    for rank, (name, count) in enumerate(counts.items(), 1):
        tbl.add_row(str(rank), str(name), str(count))
    return tbl


def _bar(value: int, maximum: int, width: int = 20) -> str:
    filled = round(value / maximum * width) if maximum else 0
    return "█" * filled + "░" * (width - filled)


# ── Main report ────────────────────────────────────────────────────────────────

def print_report(df_all: pd.DataFrame, year: int | None) -> None:
    if year is None:
        df = df_all.copy()
        label = "All Time"
    else:
        df = df_all[df_all["Watched Date"].dt.year == year].copy()
        label = f"{year} Wrapped"

    if df.empty:
        msg = "No diary entries found."
        console.print(f"[red]{msg}[/red]")
        return

    console.print()
    console.rule(f"[bold yellow]  Letterboxd — {label}  ", style="yellow")
    console.print()

    # ── Summary ──────────────────────────────────────────────────────────────
    rewatch_col = df.get("Rewatch")
    rewatches = 0
    if rewatch_col is not None:
        rewatches = int(
            rewatch_col.fillna("").astype(str).str.strip().str.lower()
            .isin({"yes", "true", "y", "1"}).sum()
        )

    def _unique_count(col: str) -> int:
        s = df.get(col)
        if s is None:
            return 0
        ex = _explode_col(s)
        return ex.nunique() if not ex.empty else 0

    total_minutes = df["Runtime"].dropna().astype(float).sum() if "Runtime" in df.columns else 0

    summary = Table(box=box.ROUNDED, show_header=False, padding=(0, 2))
    summary.add_column("Metric", style="bold cyan")
    summary.add_column("Value", style="bold white", justify="right")
    summary.add_row("Total watches", str(len(df)))
    summary.add_row("First-time watches", str(len(df) - rewatches))
    summary.add_row("Rewatches", str(rewatches))
    summary.add_row("Unique directors", str(_unique_count("Director")))
    summary.add_row("Unique DPs", str(_unique_count("DP")))
    if total_minutes:
        summary.add_row("Total runtime", f"{total_minutes:,.0f} min  ({total_minutes/60:,.1f} hrs)")

    console.print(Panel(summary, title="[bold]Summary", border_style="cyan"))

    # ── Movie age ─────────────────────────────────────────────────────────────
    release_years = None
    if "Year" in df.columns:
        yr = pd.to_numeric(df["Year"], errors="coerce")
        if yr.notna().any():
            release_years = yr
    if release_years is None and "Release Date" in df.columns:
        yr = pd.to_datetime(df["Release Date"], errors="coerce").dt.year
        if yr.notna().any():
            release_years = yr

    if release_years is not None and not release_years.dropna().empty:
        years = release_years.dropna().astype(int)
        avg = years.mean()
        age_tbl = Table(box=box.ROUNDED, show_header=False, padding=(0, 2))
        age_tbl.add_column("", style="bold cyan")
        age_tbl.add_column("", style="bold white", justify="right")
        age_tbl.add_row("Avg release year", f"{avg:.1f}")
        age_tbl.add_row("Median release year", f"{years.median():.1f}")
        age_tbl.add_row("Newest film", str(int(years.max())))
        age_tbl.add_row("Oldest film", str(int(years.min())))
        ref_year = year if year is not None else pd.Timestamp.now().year
        age_tbl.add_row(f"Avg movie age ({ref_year} − avg)", f"{ref_year - avg:.1f} years")
        console.print(Panel(age_tbl, title="[bold]Movie Age", border_style="magenta"))

    # ── Top tables ────────────────────────────────────────────────────────────
    sections = [
        ("Director", "Top Directors", "Director", "Watches"),
        ("Actors", "Top Actors", "Actor", "Appearances"),
        ("Genres", "Top Genres", "Genre", "Entries"),
        ("Production Countries", "Top Countries", "Country", "Entries"),
        ("Spoken Languages", "Top Languages", "Language", "Entries"),
    ]
    for col, title, col_label, val_label in sections:
        if col in df.columns:
            series = _explode_col(df[col])
            if not series.empty:
                console.print(_top_table(title, series, col_label, val_label))

    # ── Decade distribution ───────────────────────────────────────────────────
    if release_years is not None and not release_years.dropna().empty:
        decades = ((years // 10) * 10).astype(str) + "s"
        decade_counts = decades.value_counts().sort_values(ascending=False).head(8)
        max_d = decade_counts.max()
        tbl = Table(title="Decades", box=box.SIMPLE_HEAD, header_style="bold magenta")
        tbl.add_column("Decade")
        tbl.add_column("Count", justify="right", style="bold green")
        tbl.add_column("")
        for d, c in decade_counts.items():
            tbl.add_row(str(d), str(c), _bar(c, max_d))
        console.print(tbl)

    # ── Activity over time ────────────────────────────────────────────────────
    if year is None:
        # All-time: group by year
        activity = (
            df.copy()
            .assign(period=lambda d: d["Watched Date"].dt.year.astype("Int64").astype(str))
            .groupby("period").size().sort_index()
        )
        act_title = "Yearly Activity — All Time"
        act_col = "Year"
    else:
        activity = (
            df.copy()
            .assign(period=lambda d: d["Watched Date"].dt.to_period("M").astype(str))
            .groupby("period").size().sort_index()
        )
        act_title = f"Monthly Activity — {year}"
        act_col = "Month"
    if not activity.empty:
        max_a = activity.max()
        tbl = Table(title=act_title, box=box.SIMPLE_HEAD, header_style="bold magenta")
        tbl.add_column(act_col)
        tbl.add_column("Entries", justify="right", style="bold green")
        tbl.add_column("")
        for period, count in activity.items():
            tbl.add_row(str(period), str(count), _bar(count, max_a))
        console.print(tbl)

    # ── Day-of-week ───────────────────────────────────────────────────────────
    dow_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    dow_counts = (
        df.copy()
        .assign(weekday=lambda d: d["Watched Date"].dt.day_name())
        .groupby("weekday").size()
        .reindex(dow_order, fill_value=0)
    )
    max_w = dow_counts.max()
    tbl = Table(title="Day of Week", box=box.SIMPLE_HEAD, header_style="bold magenta")
    tbl.add_column("Day")
    tbl.add_column("Entries", justify="right", style="bold green")
    tbl.add_column("")
    for day, count in dow_counts.items():
        tbl.add_row(str(day), str(count), _bar(count, max_w))
    console.print(tbl)

    console.print()
    console.rule(style="yellow")
    console.print()


def _prompt_year(df: pd.DataFrame) -> int | None:
    """Show available years and ask the user which one to analyse.
    Returns None to mean 'all time'.
    """
    valid = df["Watched Date"].dropna()
    if valid.empty:
        console.print("[red]No valid dates found in the CSV.[/red]")
        sys.exit(1)

    available = sorted(valid.dt.year.dropna().astype(int).unique(), reverse=True)
    counts = valid.dt.year.astype(int).value_counts()
    total = len(df)

    console.print()
    tbl = Table(box=box.SIMPLE_HEAD, show_header=True, header_style="bold cyan",
                title="Years in your diary")
    tbl.add_column("#", style="dim", width=3)
    tbl.add_column("Year", style="bold white")
    tbl.add_column("Entries", justify="right", style="bold green")
    tbl.add_row("0", "All time", str(total), style="italic")
    for i, y in enumerate(available, 1):
        tbl.add_row(str(i), str(y), str(counts.get(y, 0)))
    console.print(tbl)

    most_recent = available[0]
    while True:
        raw = console.input(
            f"[bold cyan]Which year would you like to analyse?[/bold cyan] "
            f"[dim](press Enter for {most_recent}, or 0 for all time)[/dim] "
        ).strip().lower()
        if raw == "":
            return most_recent
        if raw in ("0", "all", "a"):
            return None
        # Accept a raw year (e.g. "2023") or a row number (e.g. "2")
        if raw.isdigit():
            n = int(raw)
            if n in available:
                return n
            if 1 <= n <= len(available):
                return available[n - 1]
        console.print("[red]Please enter a year, row number, or 0 / 'all' for all time.[/red]")


# ── CLI entry-point ────────────────────────────────────────────────────────────

def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="report",
        description="Analyse your Letterboxd diary export and print a year-in-review report.",
    )
    parser.add_argument(
        "--csv",
        metavar="PATH",
        help="Path to your Letterboxd diary CSV export (diary.csv). "
             "If omitted the script looks for diary_enriched_all.csv or diary.csv in the current directory.",
    )
    parser.add_argument(
        "--tmdb-key",
        metavar="KEY",
        help="TMDB API key. Can also be set via TMDB_API_KEY in a .env file.",
    )
    parser.add_argument(
        "--year",
        metavar="YEAR",
        default=None,
        help="Year to analyse, e.g. 2024. Use 'all' for all-time stats. Defaults to interactive prompt.",
    )
    parser.add_argument(
        "--save-enriched",
        metavar="PATH",
        default=None,
        help="Save the enriched CSV to this path after fetching TMDB data.",
    )
    return parser.parse_args()


def _resolve_csv(csv_arg: str | None) -> Path:
    if csv_arg:
        p = Path(csv_arg)
        if not p.exists():
            console.print(f"[red]File not found: {p}[/red]")
            sys.exit(1)
        return p
    for name in ("diary_enriched_all.csv", "diary.csv"):
        p = Path(name)
        if p.exists():
            return p
    console.print("[red]No CSV file found. Pass --csv PATH.[/red]")
    sys.exit(1)


def main() -> None:
    # Load .env from cwd or parent dirs
    for d in [Path.cwd()] + list(Path.cwd().parents):
        env_file = d / ".env"
        if env_file.exists():
            load_dotenv(env_file)
            break

    args = _parse_args()

    api_key = args.tmdb_key or os.getenv("TMDB_API_KEY")
    csv_path = _resolve_csv(args.csv)

    console.print(f"\n[dim]Reading[/dim] {csv_path}")
    df = pd.read_csv(csv_path)
    df["Watched Date"] = pd.to_datetime(df["Watched Date"], errors="coerce")

    needs_enrichment = "TMDB_ID" not in df.columns or df["TMDB_ID"].isna().all()
    if needs_enrichment:
        if not api_key:
            console.print(
                "[red]TMDB API key required to enrich the raw diary export.[/red]\n"
                "Pass [bold]--tmdb-key YOUR_KEY[/bold] or set [bold]TMDB_API_KEY[/bold] in a .env file.\n"
                "Get a free key at [link=https://www.themoviedb.org/settings/api]themoviedb.org[/link]"
            )
            sys.exit(1)
        console.print("[yellow]Enriching diary with TMDB data — this may take a few minutes…[/yellow]")
        df = enrich_diary(df, api_key)
        if args.save_enriched:
            out = Path(args.save_enriched)
            df.to_csv(out, index=False)
            console.print(f"[green]Enriched data saved → {out}[/green]")

    raw_year = args.year
    if raw_year is None:
        year = _prompt_year(df)
    elif str(raw_year).lower() in ("all", "0", "a"):
        year = None
    else:
        try:
            year = int(raw_year)
        except ValueError:
            console.print(f"[red]Invalid --year value: {raw_year!r}. Use a number or 'all'.[/red]")
            sys.exit(1)

    print_report(df, year)


if __name__ == "__main__":
    main()
