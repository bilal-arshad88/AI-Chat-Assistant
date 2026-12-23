# AI chatbot Assistant
1. Install Node.js 20.6 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and add your API key from the Claude Platform. Never commit `.env`.
4. Edit `business.txt` with services, prices and FAQs.
5. Run `npm start` and open http://localhost:3000
6. Deploy to a Node host (Render, Railway, a VPS). Set `ANTHROPIC_API_KEY` there and use `node server.js` as the start command.
7. Add to your website: `<script src="https://YOUR-SERVER/widget.js" defer></script>`
   If the site is on another domain, set `ALLOWED_ORIGIN=https://yoursite.com` (exact, no trailing slash).

Behind a host's proxy, add `app.set("trust proxy", 1)` so the rate limit sees each visitor's IP.
Also set a spend limit on your API account.
