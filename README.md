# Karibu Tena: demo site

A demo site that pitches the restaurant product, lets owners click through sample screens,
runs a smart "leak check" form, and collects waitlist sign-ups. Every step is tracked so
`/admin` shows the funnel. All numbers on the site are sample data.

Pages: `/` pitch · `/demo` clickable screens · `/check` smart form + report + waitlist · `/admin` your private funnel.

## Setup (about 20 minutes, all free)

1. **Supabase**: create a free project. SQL Editor > paste `supabase/schema.sql` > Run.
   Authentication > Providers > enable **Google** (needs a Google Cloud OAuth client; add
   `https://YOUR-SITE.vercel.app/admin` under Supabase Auth > URL configuration > Redirect URLs).
2. **Web3Forms**: get a free access key at web3forms.com using saruni@gmail.com. Finished forms are emailed there.
3. **Vercel**: import this GitHub repo. Framework: Vite. Add the environment variables from `.env.example`.
4. Open `/admin`, sign in with saruni@gmail.com. From then on your own visits on that browser aren't counted.

## How tracking works

- Each visit gets a random session id. The optional `?r=tag` in the link says which restaurant it was sent to.
- Saved events: `page_view`, `demo_tab`, `demo_action`, `cta_click`, `check_start`, `check_step`,
  `check_complete`, `waitlist_submit`, `whatsapp_click`.
- Visitors can only add rows; only saruni@gmail.com can read them (Row Level Security).
- The waitlist form saves to Supabase **and** emails a copy via Web3Forms.

## Local

```
npm install
cp .env.example .env   # fill in values
npm run dev
```
