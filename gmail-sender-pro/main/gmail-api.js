const { google } = require('googleapis');
const fs = require('fs').promises;
const path = require('path');

const TOKEN_PATH = path.join(__dirname, 'token.json');
const CREDENTIALS_PATH = path.join(__dirname, 'credentials.json');
const SENDER_NAMES_FILE = path.join(__dirname, 'sender-names.json');

let SENDER_NAMES = [
  "Accounts Team",
  "Billing Department",
  "Document Services",
  "Customer Support",
  "Finance Office"
];

let emailCounter = 0;
let currentSenderIndex = 0;

async function loadSenderNames() {
  try {
    const data = await fs.readFile(SENDER_NAMES_FILE, 'utf8');
    const names = JSON.parse(data);
    if (Array.isArray(names) && names.length > 0) {
      SENDER_NAMES = names.filter(name => typeof name === 'string' && name.trim() !== '');
    }
  } catch (err) {
    await saveSenderNames(SENDER_NAMES);
  }
}

async function saveSenderNames(names) {
  SENDER_NAMES = names.filter(name => typeof name === 'string' && name.trim() !== '');
  await fs.writeFile(SENDER_NAMES_FILE, JSON.stringify(SENDER_NAMES, null, 2));
}

loadSenderNames();

function getCurrentSenderName() {
  return SENDER_NAMES.length > 0 ? SENDER_NAMES[currentSenderIndex % SENDER_NAMES.length] : "Sender";
}

function rotateSenderName() {
  if (SENDER_NAMES.length > 1) {
    currentSenderIndex = (currentSenderIndex + 1) % SENDER_NAMES.length;
    console.log(`🔄 Rotated sender name to: ${getCurrentSenderName()}`);
  }
}

async function getAuthenticatedClient() {
  const content = await fs.readFile(CREDENTIALS_PATH);
  const keys = JSON.parse(content);
  const { client_id, client_secret } = keys.installed;

  const token = JSON.parse(await fs.readFile(TOKEN_PATH));
  const oAuth2Client = new google.auth.OAuth2(client_id, client_secret, 'http://localhost:3001/callback');
  oAuth2Client.setCredentials(token);
  return oAuth2Client;
}

async function sendEmailWithAttachments({ to, subject, body, attachments = [] }) {
  const auth = await getAuthenticatedClient();
  const gmail = google.gmail({ version: 'v1', auth });

  const senderName = getCurrentSenderName();

  let fullBody = body;
  if (!fullBody.includes('unsubscribe')) {
    fullBody += `\n\n---\nYou received this because you opted in. [Unsubscribe](https://example.com/unsubscribe)`;
  }

  const htmlBody = fullBody
    .replace(/\n/g, '<br>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2">$1</a>');

  const boundary = `boundary_${Date.now()}`;
  let message = [
    `To: ${to}`,
    `From: "${senderName}" <${auth.credentials.email || 'me'}>`,
    `Reply-To: ${auth.credentials.email || 'me'}`,
    `Subject: ${subject}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    `Content-Type: multipart/alternative; boundary="alt_boundary_${Date.now()}"`,
    '',
    `--alt_boundary_${Date.now()}`,
    `Content-Type: text/plain; charset="UTF-8"`,
    '',
    fullBody,
    '',
    `--alt_boundary_${Date.now()}`,
    `Content-Type: text/html; charset="UTF-8"`,
    '',
    `<div style="font-family: Arial, sans-serif; line-height: 1.6;">${htmlBody}</div>`,
    '',
    `--alt_boundary_${Date.now()}--`,
  ];

  for (const att of attachments) {
    message.push(
      '',
      `--${boundary}`,
      `Content-Type: ${att.mimeType}`,
      `Content-Disposition: attachment; filename="${att.filename}"`,
      `Content-Transfer-Encoding: base64`,
      '',
      att.data
    );
  }

  message.push('', `--${boundary}--`);

  const encoded = Buffer.from(message.join('\r\n'))
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const response = await gmail.users.messages.send({
    userId: 'me',
    requestBody: { raw: encoded },
  });

  emailCounter++;
  if (emailCounter % 500 === 0) {
    rotateSenderName();
    if (global.mainWindow) {
      global.mainWindow.webContents.send('counter-update', emailCounter);
    }
  }

  return response.data;
}

module.exports = { 
  listEmails: async () => [], 
  getEmailById: async () => ({}), 
  sendEmailWithAttachments,
  getCurrentSenderName,
  getSenderNames: () => [...SENDER_NAMES],
  saveSenderNames,
  getCounter: () => emailCounter
};