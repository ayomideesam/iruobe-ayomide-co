# Iruobe Ayomide Co.

Business website for Iruobe Ayomide Co., an independent online retailer (wholesale & retail) based in Lagos, Nigeria.

Angular 22, prerendered to plain files and hosted on GitHub Pages. The home page is in `src/app/features/home/`, the privacy notice in `src/app/features/privacy/`, and the styles in `src/styles.css`. `npm start` runs it locally.

To change wording or marketplace status, edit `src/app/features/home/home.html`. The email address and phone number are in `src/app/core/contact.ts`, and also in the business details in `src/index.html`. The Web3Forms key is in `src/app/features/home/enquiry.service.ts`.

## Checking and releasing

Every change to `main` runs `.github/workflows/check.yml`: build, test, then publish the folder that was tested. If the build or a test fails, nothing is published and the live site stays as it was.

This needs Settings → Pages → Source set to "GitHub Actions". With "Deploy from a branch", GitHub publishes the source files in `main` without waiting for the tests.

- Release: open a pull request and merge it when `browser-tests` is green. Then check that the `deploy` job on `main` is green too.
- Test locally (needs Node and Chrome): `npm ci`, `npm run build`, `npm run test:unit`, then `npm test`. No real enquiry is sent.
- Test the live site after a release: `SITE_URL=https://ayomideesam.github.io/iruobe-ayomide-co/ npm test`
- Roll back: `git revert -m 1 <merge commit>`, then push. For a squash merge, leave out `-m 1`. The older version is built, tested and published the same way. Pages and browsers can take about 10 minutes to show the change.
- Roll back the move to Angular itself: revert it as above, then set Source back to "Deploy from a branch", `main`, `/ (root)`. The version before Angular has no `deploy` job, so the revert alone changes nothing on the live site.

The build writes the Content-Security-Policy of each page (`tools/finish-build.mjs`). If the site ever loads something from a new address, add it there.
