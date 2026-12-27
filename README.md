# Iruobe Ayomide Co.

Business website for Iruobe Ayomide Co., an independent online retailer (wholesale & retail) based in Lagos, Nigeria.

Static site: `index.html`, `assets/styles.css`, `assets/app.js`. No build step. Hosted on GitHub Pages.

To change the business name, email or marketplace status, edit `index.html` directly.

## Checking and releasing

GitHub Pages publishes `main` as soon as it changes, whether or not the checks pass. So release through a pull request and merge only when "Check site" is green.

- Test locally (needs Node and Chrome): `npm ci`, then `npm test`. No real enquiry is sent.
- Test the live site after a release: `SITE_URL=https://ayomideesam.github.io/iruobe-ayomide-co/ npm test`
- Roll back: `git revert -m 1 <merge commit>`, then push. For a squash merge, leave out `-m 1`. Pages and browsers can take about 10 minutes to show the change.

If you edit the small inline script in `index.html`, update its `sha256-…` value in the Content-Security-Policy line above it. The browser console prints the right value.
