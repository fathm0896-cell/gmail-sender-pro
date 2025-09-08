import React, { useState, useEffect } from 'react';
import { ipcRenderer } from 'electron';

export default function ComposeEmail({ initialData, onSent }) {
  const [to, setTo] = useState(initialData?.to || '');
  const [subject, setSubject] = useState(initialData?.subject || '');
  const [body, setBody] = useState(initialData?.body || '');
  const [attachments, setAttachments] = useState([]);
  const [currentSenderName, setCurrentSenderName] = useState('Sender');
  const [emailCounter, setEmailCounter] = useState(0);
  const [senderNames, setSenderNames] = useState([
    "Accounts Team",
    "Billing Department",
    "Document Services",
    "Customer Support",
    "Finance Office"
  ]);
  const [showCustomize, setShowCustomize] = useState(false);

  useEffect(() => {
    const loadSenderData = async () => {
      try {
        const name = await ipcRenderer.invoke('get-sender-name');
        const counter = await ipcRenderer.invoke('get-email-counter');
        const names = await ipcRenderer.invoke('get-sender-names');
        setCurrentSenderName(name);
        setEmailCounter(counter % 500);
        setSenderNames(names);
      } catch (err) {
        console.error(err);
      }
    };
    loadSenderData();
  }, []);

  useEffect(() => {
    const handleCounterUpdate = (event, data) => {
      setEmailCounter(data % 500);
      if (data % 500 === 0) {
        ipcRenderer.invoke('get-sender-name').then(name => setCurrentSenderName(name));
      }
    };
    ipcRenderer.on('counter-update', handleCounterUpdate);
    return () => {
      ipcRenderer.removeListener('counter-update', handleCounterUpdate);
    };
  }, []);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target.result.split(',')[1];
      setAttachments(prev => [
        ...prev,
        {
          filename: file.name,
          mimeType: file.type || 'application/octet-stream',
           base64,
        }
      ]);
    };
    reader.readAsDataURL(file);
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const applySpamFreeTemplate = () => {
    const hasInvoice = attachments.some(att => 
      att.filename.toLowerCase().includes('invoice') || 
      att.filename.toLowerCase().includes('bill') ||
      att.filename.toLowerCase().includes('statement')
    );

    if (hasInvoice) {
      setSubject(prev => prev || 'Your document is ready');
      setBody(prev => 
        prev || 
        `Hi,\n\nPlease find the requested document attached.\n\nLet me know if you have any questions.\n\nBest regards,\n\n---\nYou received this because you requested it. [Unsubscribe](https://example.com/unsubscribe)`
      );
    } else {
      setSubject(prev => prev || 'Following up on our conversation');
      setBody(prev => 
        prev || 
        `Hi,\n\nHope you're doing well. I wanted to follow up on our previous discussion.\n\nPlease let me know your thoughts when you have a moment.\n\nBest regards,\n\n---\nYou received this because you opted in. [Unsubscribe](https://example.com/unsubscribe)`
      );
    }
  };

  const handleSend = async () => {
    if (!to || !subject) {
      alert('Please fill in "To" and "Subject".');
      return;
    }

    if (!body.includes('unsubscribe')) {
      if (!confirm('No unsubscribe link found. Add it for legal compliance?')) {
        return;
      }
      setBody(prev => prev + `\n\n---\nYou received this because you opted in. [Unsubscribe](https://example.com/unsubscribe)`);
      return;
    }

    try {
      await ipcRenderer.invoke('send-email-with-attachments', {
        to,
        subject,
        body,
        attachments,
      });
      alert('✅ Email sent successfully!');
      const newCounter = (emailCounter + 1) % 500;
      setEmailCounter(newCounter);
      onSent();
    } catch (err) {
      alert('❌ Failed to send: ' + err.message);
    }
  };

  const saveSenderNames = async () => {
    try {
      await ipcRenderer.invoke('save-sender-names', senderNames.filter(name => name.trim() !== ''));
      alert('✅ Sender names saved!');
      setShowCustomize(false);
      const name = await ipcRenderer.invoke('get-sender-name');
      setCurrentSenderName(name);
    } catch (err) {
      alert('❌ Failed to save: ' + err.message);
    }
  };

  return (
    <div style={{ flex: 1, padding: '20px', background: '#1a1a1a', color: '#fff' }}>
      <h2>✉️ Compose Email</h2>

      <div style={{
        background: '#2a2a2a',
        padding: '15px',
        borderRadius: '10px',
        marginBottom: '15px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            📮 From: <strong>{currentSenderName}</strong>
            <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>
              🔄 {emailCounter}/500 emails sent with this sender
            </div>
          </div>
          <button
            onClick={() => setShowCustomize(!showCustomize)}
            style={{
              background: '#673AB7',
              color: 'white',
              padding: '5px 15px',
              borderRadius: '20px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.8rem'
            }}
          >
            ✏️ Customize Names
          </button>
        </div>

        {showCustomize && (
          <div style={{ marginTop: '15px', padding: '15px', background: '#333', borderRadius: '8px' }}>
            <h4 style={{ margin: '0 0 10px 0' }}>Customize Sender Names</h4>
            <div style={{ maxHeight: '200px', overflowY: 'auto', marginBottom: '10px' }}>
              {senderNames.map((name, index) => (
                <div key={index} style={{ display: 'flex', gap: '10px', marginBottom: '5px' }}>
                  <input
                    value={name}
                    onChange={(e) => {
                      const newNames = [...senderNames];
                      newNames[index] = e.target.value;
                      setSenderNames(newNames);
                    }}
                    style={{
                      flex: 1,
                      padding: '5px',
                      background: '#444',
                      color: '#fff',
                      border: '1px solid #555',
                      borderRadius: '4px'
                    }}
                  />
                  <button
                    onClick={() => setSenderNames(senderNames.filter((_, i) => i !== index))}
                    style={{
                      background: '#f44336',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      padding: '0 10px',
                      cursor: 'pointer'
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setSenderNames([...senderNames, ''])}
                style={{
                  background: '#4CAF50',
                  color: 'white',
                  padding: '5px 15px',
                  borderRadius: '20px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.8rem'
                }}
              >
                ➕ Add Name
              </button>
              <button
                onClick={saveSenderNames}
                style={{
                  background: '#2196F3',
                  color: 'white',
                  padding: '5px 15px',
                  borderRadius: '20px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.8rem'
                }}
              >
                💾 Save Names
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        onClick={applySpamFreeTemplate}
        style={{
          background: '#4CAF50',
          color: 'white',
          padding: '10px 20px',
          borderRadius: '20px',
          border: 'none',
          cursor: 'pointer',
          fontSize: '1rem',
          marginBottom: '15px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}
      >
        🎯 Spam-Free Mode
      </button>

      <div style={{ marginBottom: '15px' }}>
        <input
          type="file"
          onChange={handleFileUpload}
          id="file-upload"
          style={{ display: 'none' }}
        />
        <label
          htmlFor="file-upload"
          style={{
            background: '#9C27B0',
            color: 'white',
            padding: '8px 16px',
            borderRadius: '20px',
            cursor: 'pointer',
            fontSize: '0.9rem'
          }}
        >
          📎 Attach File (PDF, DOCX, XLSX, etc.)
        </label>

        {attachments.length > 0 && (
          <div style={{ marginTop: '10px', background: '#2a2a2a', padding: '10px', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.9em', marginBottom: '5px', opacity: 0.8 }}>Attached Files:</div>
            {attachments.map((att, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem' }}>
                <span>{att.filename}</span>
                <button
                  onClick={() => removeAttachment(i)}
                  style={{
                    background: '#f44336',
                    color: 'white',
                    border: 'none',
                    borderRadius: '50%',
                    width: '20px',
                    height: '20px',
                    fontSize: '0.8rem',
                    cursor: 'pointer'
                  }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <input
        placeholder="To *"
        value={to}
        onChange={(e) => setTo(e.target.value)}
        style={styles.input}
      />
      <input
        placeholder="Subject *"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        style={styles.input}
      />
      <textarea
        placeholder="Body"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        style={{ ...styles.input, height: '300px', fontFamily: 'monospace' }}
      />

      <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
        <button onClick={handleSend} style={styles.button}>
          🚀 Send Email
        </button>
        <button onClick={onSent} style={{ ...styles.button, background: '#555' }}>
          Cancel
        </button>
      </div>
    </div>
  );
}

const styles = {
  input: {
    display: 'block',
    width: '100%',
    padding: '10px',
    margin: '10px 0',
    background: '#2a2a2a',
    color: '#fff',
    border: '1px solid #444',
    borderRadius: '6px',
    fontSize: '1rem'
  },
  button: {
    padding: '10px 20px',
    background: '#00bfff',
    color: 'white',
    border: 'none',
    borderRadius: '20px',
    cursor: 'pointer',
    fontSize: '1rem'
  },
};