# mindLAMP Community Hub

A place for teams using mindLAMP to troubleshoot participants' problems, see the problems other teams have had and what helped, and tell the platform team how problems affect their studies. It feeds the mindLAMP developer meetings.

- Static site (`index.html`, `css/`, `js/`, `data/`), hosted on GitHub Pages.
- Sign-in and shared data: Supabase. Accounts are by invitation; nothing is readable without signing in.
- The key in `js/core.js` is Supabase's publishable key, which is meant to be public. Access is enforced by the database's row-level security rules.
- Nothing collected here should identify a participant.
