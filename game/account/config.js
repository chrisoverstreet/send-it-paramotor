// Where sign-in and the online leaderboards live (Supabase project "Send It"). Both values are meant to be public.
// Claude's private preview link can't reach other servers, so there the leaderboard shows only this phone's own flights.
globalThis.ONLINE = /claude/.test(location.hostname) ? { url: '', key: '' } : { url: 'https://sogpumxzrjnruessqwyw.supabase.co', key: 'sb_publishable_EV6IJSMB8s3qZ0JwqGDAjw_logF9dp7', apple: 'com.chrisoverstreet.sendit.web' };   // apple: the website's Services ID, for Continue with Apple. Add email: true once Supabase can send the sign-in emails (online/README.md).
// The public address players and Apple can write to. Help and safety shows it. The help page (support.html) and the privacy page have it written out.
globalThis.CONTACT = 'hello@senditppg.com';
