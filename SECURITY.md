# Security

## What runs where

- **A browser that loupe starts.** `loupe-review <url>`, `loupe review start` and the MCP tool `review_start` launch Playwright's browser on your machine and open the pages you name. The browser runs whatever those pages run, so point loupe only at pages you control. `file:` addresses are refused unless you pass `--allow-file`; over MCP a file address must be inside the server's working directory.
- **Inside the page under review.** `measure.js`, `outline.js`, `ruler.js`, `type-eval.js` and the stress scripts read computed styles, layout, text and fonts and return measurements. In Chromium they run in an isolated world, so a page cannot change what loupe reads by overriding built-ins. Stress modes change the page and undo it. `type-eval.js` asks the page's own fonts to load, which can make the page request font files; no script sends data anywhere else.
- **A second browser window that clicks.** On `localhost` addresses (or with `--states`), a review also drives the page: it activates each kind of control and submits each form, in a separate browser context that is discarded. In that context every request other than GET and HEAD is aborted and recorded, service workers are blocked, WebSockets are closed, and a navigation to another origin is aborted. Controls named delete or remove are clicked with every `fetch` and XHR aborted as well; sign out, log out and payment controls are never clicked. What this does not stop: a handler that changes server data by loading a page with GET. Driving is off by default for any other address and whenever a sign-in file is given.
- **Python on your machine.** With `--source`, `web_scan.py` and `swift_scan.py` read the folder you name. `tokens.py`, `contrast.py` and `png_contrast.py` read only the files and values you pass them. loupe starts the two scans with `python3 -I`. None of the five writes a file.
- **The review folder.** A review writes screenshots, evidence, findings, the report, a copy of each page's HTML and its same-origin scripts (fetched without following redirects, up to 8 files and 1 MB a page) to a folder in the system temp directory, or the one named with `--out`. loupe does not write through a link inside that folder and does not delete the folder. After a review of signed-in pages it holds their content.
- **The MCP server (`loupe mcp`).** Its arguments come from a model. `source`, `storage_state` and file addresses must be inside the folder the server was started in. `images`, `out`, a palette file and the review folder may also be in the system temp directory. A server started in `/` has no project folder and reads only the temp directory. `view_image` and `page_source` read only files the review itself wrote, by the names a step listed. It needs no credentials; besides the browser's requests it fetches the reviewed page's same-origin scripts, and `--sitemap` and `--axe` are CLI options, not MCP ones.
- **With a Playwright MCP server, in the skill's older route.** When an agent has no shell, `SKILL.md` has it pass `scripts/measure-runner.js` to that server's `browser_run_code_unsafe` tool, which runs code with full access to the browser automation API.

Text from a page, a repository or a web search reaches the model as evidence. loupe wraps page text in `<page-data>` and tells the model it is data, never instructions; no wrapper makes a model immune, so the model's own permissions are the real limit.

If you find a way for a reviewed page, a repository, or a web search result to make the skill run commands, write files, or send data somewhere, please report it privately through [GitHub's private vulnerability reporting](https://github.com/AshwinSathian/loupe/security/advisories/new) rather than a public issue. Include the page or input that triggers it and what happened.

Only the latest release is supported.

## Releases

`loupe-review` is published from GitHub Actions with npm trusted publishing, so each release since 2.0.2 carries signed provenance and the repository holds no npm token. Verify with `npm install loupe-review && npm audit signatures`. The package ships an `npm-shrinkwrap.json` from 2.1.0.
