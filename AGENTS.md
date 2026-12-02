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

- Avisos com data limite são ocultados por RLS após 23h59 em Brasília e apagados por uma rotina horária, garantindo expiração pontual sem consultas frequentes.
- Authentication state is loaded once into a shared client store so route guards and mounted panels reuse the same session, profile, and roles.
- Notice and activity visibility uses combined audiences with scouts mandatory; parents and youth see matches, while patrol monitors target only scouts and their patrol.
- Date fields use the shared DateInput with a Shadcn calendar and civil-date conversion so typing and selection preserve ISO dates without timezone shifts.
- Monitor-created activities keep an immutable database origin flag so presentation can omit the venue-type label without changing behavior.
- Scouts remain an implicit required notice audience and are omitted from notice audience controls and labels.
- Every new public-schema table must receive explicit, least-privilege GRANTs in the same migration, in this order: CREATE TABLE, GRANT, ENABLE ROW LEVEL SECURITY, CREATE POLICY; this keeps Data API access working without relying on Supabase defaults.
- Match authenticated table privileges to allowed RLS operations, grant ALL to service_role for server/admin access, and grant anon access only for intentionally public policies; this preserves read-only and authenticated-only boundaries.
- Before repairing existing grants, inspect effective privileges, policies, and migration REVOKEs; never restore partial or deliberately revoked privileges, change default privileges globally, or rewrite managed historical migrations, because those actions can widen access unintentionally.
- Certificate templates are a static PDF in public/certificados with page coordinates in src/lib/certificados.ts; PDFs are filled client-side with pdf-lib to avoid server cost.
- Outbound email uses the Lovable connector gateway when LOVABLE_API_KEY is present and the Resend API directly when it is not, so the same code runs on Lovable and on other hosts.
- The build pins the Cloudflare Nitro preset inside the Lovable sandbox and lets Nitro auto-detect the host platform (Vercel, Netlify) outside it, so no vite.config change is needed to deploy elsewhere.
