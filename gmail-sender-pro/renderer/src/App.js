import React, { useState, useEffect } from 'react';
import { ipcRenderer } from 'electron';
import ComposeEmail from './components/ComposeEmail';

function App() {
  const [view, setView] = useState('compose');
  const [credentialFile, setCredentialFile] = useState(null);

  const handleCredentialUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const json = JSON.parse(e.target.result);
        setCredentialFile(json);
        await ipcRenderer.invoke('save-credentials', json);
        alert('✅ Credentials saved! Starting login...');
        await ipcRenderer.invoke('google-login');
      } catch (err) {
        alert('❌ Invalid JSON. Please upload a valid credentials file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div style={{ height: '100vh', background: '#121212', color: '#fff' }}>
      <header style={{ padding: '10px 20px', background: '#1f1f1f', display: 'flex', justifyContent: 'space-between' }}>
        <h2>Gmail Sender Pro</h2>
        <div>
          <input
            type="file"
            accept=".json,.txt"
            onChange={handleCredentialUpload}
            style={{ display: 'none' }}
            id="cred-upload"
          />
          <label htmlFor="cred-upload" style={{
            background: '#4CAF50',
            color: 'white',
            padding: '8px 16px',
            margin: '0 5px',
            borderRadius: '20px',
            cursor: 'pointer',
            fontSize: '0.9rem'
          }}>
            📂 Upload Credentials
          </label>
        </div>
      </header>

      <div style={{ flex: 1 }}>
        {view === 'compose' && <ComposeEmail onSent={() => {}} />}
      </div>
    </div>
  );
}

export default App;