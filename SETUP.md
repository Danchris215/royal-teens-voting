# Royal Teens Ball voting: setup (all free tiers)

1. Create a project at supabase.com. Sign up with the SAME email you will use as admin
   (Supabase's built-in mailer is limited to your own team's addresses and a few emails per hour).
2. Open `setup.sql`, replace `YOUR-EMAIL@example.com` with that email, then paste the whole file
   into SQL Editor and Run.
3. Authentication > Users > Add user: your admin email (any strong password, auto-confirm).
4. Authentication > Sign In / Providers: turn OFF "Allow new users to sign up".
5. Project Settings > API: copy the Project URL and the anon (publishable) key into `site/config.js`.
6. Optional: save your logo as `site/logo.png`.
7. Drag the `site` folder onto https://app.netlify.com/drop to publish it.
8. Authentication > URL Configuration: set Site URL to your Netlify address and add
   `https://YOUR-SITE.netlify.app/admin.html` to Redirect URLs.

## Running the vote
- Dashboard: `your-site/admin.html`. Voters: `your-site`.
- Add nominees, generate codes, give one code to each person, then tap "Open voting".
- Close voting before the ball and read the winners under Results.
- Do a test run with a throwaway Supabase project first, because test votes cannot be removed
  from the dashboard. To clear test votes before the real vote, run `delete from votes;` in SQL Editor.
- Free Supabase projects pause after about a week without activity. Check the site before the event.
