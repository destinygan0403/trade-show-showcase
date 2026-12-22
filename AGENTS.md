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

## Project rules
- User-facing text lives in `src/lib/i18n-dict.ts` as `[en, fr, es]` entries and is read with `useT()` (client) or `translate(lang, key)` (server functions): never hard-code a visible string in a component. Why: the site ships in three languages; `src/test/i18n.test.ts` fails on a missing one.
- A user's own profile is read-only for them; self-service changes go through a narrow `SECURITY DEFINER` function (e.g. `set_my_language`). Why: profile updates are admin-only by policy (balance, currency, verification).
