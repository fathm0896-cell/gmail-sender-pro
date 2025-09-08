const { google } = require('googleapis');
const fs = require('fs').promises;
const path = require('path');
const http = require('http');
const open = require('open');

const TOKEN_PATH = path.join(__dirname, 'token.json');
const CREDENTIALS_PATH = path.join(__dirname, 'credentials.json');

async function loadCredentials() {
  const content = await fs.readFile(CREDENTIALS_PATH);
  const keys = JSON.parse(content);
  const { client_id, client_secret } = keys.installed;
  return { client_id, client_secret };
}

async function login() {
  const { client_id, client_secret } = await loadCredentials();
  const redirectUri = 'http://localhost:3001/callback';
  const oAuth2Client = new google.auth.OAuth2(client_id, client_secret, redirectUri);

  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      if (req.url.startsWith('/callback')) {
        const url = new URL(req.url, 'http://localhost:3001');
        const code = url.searchParams.get('code');

        const { tokens } = await oAuth2Client.getToken(code);
        oAuth2Client.setCredentials(tokens);
        await fs.writeFile(TOKEN_PATH, JSON.stringify(tokens));

        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`
          <h2>✅ Login Successful!</h2>
          <p>You can close this window.</p>
          <script>window.close()</script>
        `);
        server.close();
        resolve({ success: true });
      }
    });

    server.listen(3001, async () => {
      const authUrl = oAuth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: [
          'https://www.googleapis.com/auth/gmail.send',
          'https://www.googleapis.com/auth/gmail.readonly',
          'https://www.googleapis.com/auth/people.readonly'
        ],
      });
      await open(authUrl);
    });
  });
}

module.exports = { login };