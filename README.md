# ModernizeFlow website

    public/              the website (only this folder is published)
    netlify/functions/   contact form and AI assistant
    netlify.toml         Netlify settings and security headers

## Deploy
Deploy from Git (recommended) or with `npx netlify-cli deploy --build --prod`.
Drag-and-drop deploys do not install dependencies, so the contact form would not work.

## Environment variables (Netlify > Site configuration)
| Name | Needed for |
|---|---|
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Contact form |
| `CONTACT_TO` (optional) | Send enquiries to another address |
| `ANTHROPIC_API_KEY` (optional) | AI assistant. Without it the button stays hidden |
| `CHAT_MODEL` (optional) | Change the assistant's model |

The old `SUPABASE_URL` and `SUPABASE_ANON_KEY` are no longer used.

## Local testing
`npm install`, then `npm run dev`.

## If the domain is not modernizeflow.co.zw
Replace it in `index.html`, `privacy.html`, `robots.txt` and `sitemap.xml`.
