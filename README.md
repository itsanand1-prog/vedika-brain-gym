# Vedika Brain Gym

A free static website for a daily 25-minute session: two adaptive brain games, two 1-minute breaks,
and SOF IMO/NSO Olympiad practice. Progress is saved only to a Google Sheet in the family Google
account through a Google Apps Script web app; this repository holds code and original questions, no personal data.

- Site: GitHub Pages from the `main` branch, root folder. No build step: edit files and commit.
- Data service address: `js/config.js` (`API_URL`). Empty = demo mode (progress stays in the browser; PINs 1234 / 123456).
- Parent page: the "Parent page" link on the login screen (6-digit parent PIN).
- Question bank: `data/bank/*.json` (listed in `data/bank/index.json`), plus maths and figure generators in `js/olympiad/`.

The games are memory and attention practice. Controlled studies show gains on trained and similar tasks,
not on IQ or school marks; Olympiad results come from the question practice (retrieval, spacing, interleaving).
