# Royal Teens Ball voting

## 1. Put it online (works straight away in demo mode)
Upload everything in this folder to the TOP LEVEL of your GitHub repository (index.html must not be inside a subfolder),
then import the repository in Vercel. Framework Preset: Other. Leave Root Directory empty.
Open your link: the voting page shows, and /admin.html is the dashboard. A red banner means demo mode
(anyone can open the dashboard and votes stay in one browser). Do not use demo mode for the real vote.

## 2. Connect the database (about 10 minutes, free)
1. Go to supabase.com, sign up, and create a New project (save the database password somewhere).
2. Left menu > SQL Editor > New query. Paste the whole of setup.sql. Change YOUR-EMAIL@example.com
   to your admin email IN THE EDITOR (not on GitHub). Click Run. It should say "Success".
3. Left menu > Authentication > Users > Add user > Create new user. Enter your admin email and a strong password,
   and tick "Auto Confirm User". This is your dashboard login.
4. Authentication > Sign In / Providers: turn OFF "Allow new users to sign up".
5. Project Settings > API: copy the Project URL and the anon (publishable) key into config.js on GitHub,
   replacing the YOUR-... values. Never use the service_role key. Vercel redeploys by itself.
The red banner disappears once config.js has real values.

## 3. Check the admin lock
Open /admin.html in a private window. Only your email and password get in. Anyone else is turned away by the database itself,
not just by the page.

## 4. Running the vote
Admin page: add nominees to every category, generate codes, give one code per person, tap Open voting.
Each person must choose one nominee in every category before they can submit. Close voting and read Results after.
Before the real vote, clear any test votes in SQL Editor with: delete from votes;
