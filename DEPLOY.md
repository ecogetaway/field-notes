# Deploy: Railway (API) + Netlify (front end)

Do Railway first. It gives the web address that Netlify needs.

## Part 1: Railway (runs the server)

1. Open **railway.com** and log in.
2. Click **New** (or **+ New Project**).
3. Click **Deploy from GitHub repo**.
4. If Railway asks for GitHub access, click **Configure GitHub App**, choose **Only select repositories**, tick **field-notes**, and click **Save**. Then come back to Railway.
5. Click **ecogetaway/field-notes**.
6. Click **Deploy Now** (if shown). Railway starts building. Wait until it shows **Active** or **Success** (2–3 minutes).
7. Click the **field-notes** box (the service).
8. Click the **Variables** tab.
9. Click **New Variable**.
   - Name: `ANTHROPIC_API_KEY`
   - Value: your Anthropic API key
   - Click **Add**. Railway redeploys by itself.
10. Click the **Settings** tab.
11. Scroll to **Networking**. Click **Generate Domain**.
12. Copy the address it shows (it ends in `.up.railway.app`) and **send it to Claude**. Claude will put it into `netlify.toml` and push.

Check: open `https://<your-railway-address>/api/health` in a browser. It should show `{"ok":true,"ai":true}`.

## Part 2: Netlify (hosts the web page)

Wait until Claude says `netlify.toml` is updated.

1. Open **app.netlify.com** and log in.
2. Click **Add new project** (or **Add new site**), then **Import an existing project**.
3. Click **GitHub**. If asked, authorise Netlify and allow access to **field-notes** only.
4. Click **field-notes**.
5. The build settings are filled in from `netlify.toml` (build command `npm run build`, publish directory `dist`). Do not change them.
6. Click **Deploy** (the button may say **Deploy field-notes**). Wait until it shows **Published**.
7. Optional: **Project configuration** (or **Site configuration**) → **Change project name** → pick a plain name. Your link becomes `https://<name>.netlify.app`.

Check: open the Netlify link, press **सलाह पाएं**. The advice box should say **✨ AI सलाह** (not demo mode).

## Notes

- **Cost safety:** each visitor can make 10 AI requests a minute (change with the Railway variable `RATE_LIMIT_PER_MIN`).
- **Updates:** every push to `main` redeploys both Railway and Netlify automatically.
- **Backup:** the Railway address also serves the full app on its own, if Netlify has a problem.
- **Never** put the API key in GitHub or in Netlify. It belongs only in Railway's Variables.
