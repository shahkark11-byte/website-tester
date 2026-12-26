# Shop website maker and tester

Type a shop's details, add photos, and get a finished one-page website or an offer card. Or paste HTML code and see it full screen. No login.

- `index.html` is the page. `maker.js` holds the four designs and writes the finished website. There is no server and nothing is uploaded.
- Photos are made smaller in the browser and written into the website's own file.
- Websites and pasted code run in a sandboxed frame, so they cannot read this page or the saved websites.
- Saved websites and photos are kept in the browser of the phone they were made on.
- Change the `?v=` number on `maker.js` in `index.html` whenever `maker.js` changes.
- Font: Noto Nastaliq Urdu, SIL Open Font License (`fonts/LICENSE.txt`). Finished websites load their fonts from Google Fonts.
