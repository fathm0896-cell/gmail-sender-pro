const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const auth = require('./auth');
const gmailApi = require('./gmail-api');
const db = require('./db');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    backgroundColor: '#121212',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
    },
  });

  mainWindow.loadURL('http://localhost:3000');
  mainWindow.webContents.openDevTools();
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

global.mainWindow = null;

ipcMain.handle('google-login', auth.login);
ipcMain.handle('get-inbox', gmailApi.listEmails);
ipcMain.handle('get-email', (event, id) => gmailApi.getEmailById(id));
ipcMain.handle('send-email-with-attachments', gmailApi.sendEmailWithAttachments);
ipcMain.handle('get-sender-name', () => gmailApi.getCurrentSenderName());
ipcMain.handle('get-email-counter', () => gmailApi.getCounter());
ipcMain.handle('get-sender-names', () => gmailApi.getSenderNames());
ipcMain.handle('save-sender-names', (event, names) => gmailApi.saveSenderNames(names));
ipcMain.handle('save-credentials', async (event, credJson) => {
  const credPath = path.join(__dirname, 'credentials.json');
  await require('fs').promises.writeFile(credPath, JSON.stringify(credJson, null, 2));
  return { success: true };
});
ipcMain.handle('get-user-info', async () => {
  try {
    const auth = await gmailApi.getAuthenticatedClient();
    const gmail = require('googleapis').google.gmail({ version: 'v1', auth });
    const res = await gmail.users.getProfile({ userId: 'me' });
    const email = res.data.emailAddress;
    return { name: email.split('@')[0], email };
  } catch (err) {
    return { name: 'Your Name', email: 'unknown' };
  }
});