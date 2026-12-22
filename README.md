# Blast Media — Insource vs. Outsource Decision Tool

## What is included

- `index.html` — self-contained, mobile-friendly interactive decision tree for GitHub Pages. No libraries or external stylesheets required.
- `Code.gs` — Google Apps Script receiver that saves submissions to a Google Sheet.
- Live decision summary; no manual decision override. The six question wordings match the supplied PDF.
- Each submission records name, job, server-generated Pacific timestamp, Monday week-start date, answers, count, final decision, and notes.

## Decision rule

The PDF labels Yes as Insource and No as Outsource but does not specify a rule for mixed answers. This version uses all six answers; 4 or more Yes = Insource, otherwise Outsource (including a 3–3 tie). No user can override the result. Changing a previous answer clears subsequent answers so that the branch remains consistent.

## 1. Create a Google Sheet

1. Make a new Google spreadsheet named **Blast Media – Decision Submissions**.
2. Choose **Extensions → Apps Script**.
3. Replace the existing code with the contents of `Code.gs`.
4. Save the project. At the top of the editor, select the `setup` function and click **Run**. Grant the requested permissions. This creates a formatted **Decision Submissions** tab and sets the spreadsheet timezone to Pacific time.
5. Select **Deploy → New deployment → Web app**.
6. Set **Execute as** to **Me** and **Who has access** to **Anyone** (if available under your Workspace policy). Click Deploy and copy the web app URL ending in `/exec`.

The sheet can remain private; the public web app can append rows under your account. This simple deployment has no login, so names are self-reported and anybody with access to the endpoint could submit. Do not collect confidential information in this version. If an anonymous deployment is not permitted, contact your Workspace administrator or use an authenticated backend.

## 2. Configure GitHub Pages

1. Open `index.html` in a text editor.
2. Find `const APPS_SCRIPT_URL = "";` and paste the deployed URL inside the quotation marks.
3. Upload the edited `index.html` to a GitHub repository (for example: `decision-tree`).
4. Go to **Settings → Pages**, choose **Deploy from a branch**, pick your main branch and root folder, then save.
5. Open the Pages URL once the deployment finishes.

## 3. Test once before sharing

Complete the tree with a test job and name. Submit and check that you see a success message AND a row in the Decision Submissions tab. Try again with a different set of answers. The backend independently calculates the final result and uses a unique submission ID to prevent duplicate rows from retries. The live Apps Script connection is not configured or tested until you deploy it; if the browser cannot read the result, the page explicitly reports that submission could not be verified. Retry without changing the answers or details, then inspect the spreadsheet.

The page shows the decision tree without a server configured but disables submission, rather than claiming to save anything.

## 4. Weekly report

Use the **Week beginning (Monday)** column to filter submissions for a given week. You can create sheet filters or a pivot table grouped by manager and final decision.
