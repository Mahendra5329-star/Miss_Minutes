MISS MINUTES AI - FIXED FILES

Files:
- app.js: replace the existing root-level app.js
- api/chat.js: upload this file at the exact path api/chat.js in the GitHub repository

Deployment steps (Android):
1. In GitHub, open the Miss-minutes-ai-agent repository.
2. Replace the root app.js with the supplied app.js.
3. Open the api folder and replace its chat.js with the supplied api/chat.js.
4. Commit both changes to the main branch.
5. In Vercel, confirm the project is connected to this same repository and wait for the new deployment to become Ready.
6. Keep GEMINI_API_KEY only in Vercel Settings > Environment Variables, with Production selected (get a free key at https://aistudio.google.com/apikey). Optional: GEMINI_MODEL (default gemini-3.8-flash) and GEMINI_FALLBACK_MODEL (default gemini-3.5-flash-lite). Never add the key to GitHub or app.js.
7. Open the deployed website and send a test chat message.

Notes:
- The API route accepts POST only. Opening /api/chat directly in a browser sends GET and normally returns 405; that is expected.
- The browser app now displays useful API errors instead of silently pretending every failure is demo mode.
- Reminders and memory are stored locally in the browser. Browser reminders are not guaranteed to fire if the page/browser is closed.
- Keep the existing HTML element IDs and load app.js after the page elements (or use defer).
