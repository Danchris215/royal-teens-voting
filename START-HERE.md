# Royal Teens Ball voting

## 1. Put it online (works straight away in demo mode)
Upload everything in this folder to the TOP LEVEL of your GitHub repository (index.html must not be inside a subfolder),
then import the repository in Vercel. Framework Preset: Other. Leave Root Directory empty.
Open your link: the voting page shows, and /admin.html is the dashboard. A red banner means demo mode.

## 2. Make it real (shared votes, only you as admin)
1. supabase.com > new project (use your admin email).
2. SQL Editor: paste the contents of setup.sql, change YOUR-EMAIL@example.com to your email IN THE EDITOR, click Run.
   Do not commit your real email to GitHub.
3. Authentication > Users > Add user (your email, auto-confirm). Turn OFF "Allow new users to sign up".
4. Project Settings > API: copy Project URL and anon key into config.js on GitHub (replace the YOUR-... values).
5. Authentication > URL Configuration: Site URL = your Vercel link; add your-link/admin.html to Redirect URLs.
The red banner disappears once config.js has real values.

## 3. Running the vote
Admin page: add nominees, generate codes, give one code per person, tap Open voting. Close it and read Results after.
