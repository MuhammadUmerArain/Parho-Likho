<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Resolve lecture recommendations through the server-only YouTube Data API helper; never accept AI-invented video IDs or expose the API key, so students receive real playable videos.
- Keep browser-safe video parsing and URL validation in `src/lib/youtube.ts`, with tests alongside it, so embedded players only receive validated YouTube IDs.
- Generate lecture notes only from actual lecture transcripts through an authenticated server function; transcripts are fetched automatically server-side from the video's real captions via the Supadata API (SUPADATA_API_KEY), a pasted transcript stays as fallback, and video titles and URLs are context, never a substitute for lecture content.
- Keep lecture-note schemas and export formatting in a browser-safe module shared with the notes maker, so validation and downloads agree.
