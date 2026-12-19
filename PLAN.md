# Interval: movie streaming, starting with short films

*Working title. Draft started 18 December 2026.*

> **Change of direction (18 December 2026):** Interval is now a **private Mac app for one person**: your own
> films, Internet Archive classics and your own video links, with no sign-up and no paywall. The business plan
> below is parked in case it ever goes public. See [What's built](#whats-built) for the current state.

## The idea in one line

A streaming home for short films (1 to 40 minutes): good films that are hard to find today, watched in the time you actually have.

## Why short films, and not "another Netflix"

- **Content you can actually get.** Licensing feature films costs real money and needs a lawyer for every deal. Short films are made in large numbers (film schools, festivals, indie creators), most never get distribution, and filmmakers are often happy to share revenue in exchange for an audience.
- **Cheaper to run.** A 10-minute film costs a fraction of a 2-hour film to store and stream.
- **A clear habit.** "Something good in 12 minutes" fits a commute, a lunch break or the time before bed. Big platforms have little for that slot apart from TV episodes.
- **Room to stand out.** The general-streaming market is held by companies spending billions a year on content. A focused niche can win on taste and curation instead.

## Who it's for

1. **Viewers** who like film but don't have two hours on a weeknight.
2. **Filmmakers** who want their short seen and paid after the festival run ends.
3. *(Later)* **Brands and schools** that want to sponsor collections or use films in teaching.

## How it could make money (pick one to test first)

| Model | How it works | Pros | Cons |
|---|---|---|---|
| Subscription | Small monthly fee, everything unlocked | Predictable revenue | Hard to get people to pay for yet another subscription |
| Free with ads | Short pre-roll ads | Easy to start watching | Needs large audiences to earn much |
| Freemium | Some films free, curated collections paid | Free films act as marketing | Harder to explain |
| Tips / pay the filmmaker | Viewers tip filmmakers, platform takes a cut | Good story, fair to creators | Small amounts |

**Suggestion:** start free (to build an audience and prove people come back), then test a paid tier once you know which films people finish and rewatch.

## Where the films come from

1. **Open and Creative Commons films**, like the Blender films in the prototype. Free to stream with credit, but there aren't many of them.
2. **Filmmaker submissions.** Filmmakers upload, sign a simple non-exclusive licence and get a revenue share. This is the main source.
3. **Festival and film-school partnerships.** Collections like "Best of [festival] 2026".

Every licence needs: the territory (which countries), how long it lasts, exclusive or not, and how the revenue split works. Get a lawyer to write the standard filmmaker agreement once, early.

## Competitors to study

- **YouTube and Vimeo**: where most shorts end up. Huge, but nothing is curated and filmmakers earn little.
- **Channels like Short of the Week and Omeleto**: curators that build an audience but don't own a platform.
- **MUBI**: a curated film subscription, mostly feature films. Shows that people will pay for good taste.
- **Big platforms (Netflix, Prime Video)**: carry a few shorts, but these are hard to find.

*To do: read their app-store reviews to find what viewers and filmmakers complain about (the `/seed-scout` tool can do this).*

## What's built

`Interval.app`, a private Mac app (see `app/README.md`):

- **Setup:** on first launch it asks for your name and email; there's no account or password. Data stays in
  `~/Library/Application Support/Interval`.
- **Sources:**
  - your own movie folders (an external drive works), streamed from disk with seeking
  - public-domain films from the Internet Archive
  - any direct video link, such as your own Jellyfin, Plex or NAS
- **Artwork and details:** it makes artwork from the films themselves; with a free TMDB key it also fills in
  posters, cast, synopses and ratings.
- **Netflix-style interface:**
  - billboard with preview, hover previews, Top 10, Continue Watching, My List, details popup
  - custom player with resume and "Up next"
  - optional extra profiles, including a Kids profile
  - native window with no title bar, menu shortcuts, and a folder picker

## Next ideas

| Idea | Why |
|---|---|
| Watch folders automatically (rescan on change) | New downloads appear without pressing "Scan" |
| Subtitles (`.srt` next to the film) | Foreign-language and silent-era films |
| Built-in conversion of incompatible `.mkv` audio (bundled ffmpeg) | Some MKV files have AC3/DTS audio the player can't decode |
| Phone and TV access on the home network | Opt-in, with a PIN, since there's no login |
| Series and episodes | TV shows in your folders |

## Parked: the public-service plan

The parked plan needs Stripe subscriptions, accounts, Mux video delivery and filmmaker uploads. An earlier
version of the app had all of these; they were removed when Interval became private.
