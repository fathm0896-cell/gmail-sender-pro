import React from 'react';

export default function EmailViewer({ email, onBack }) {
  return (
    <div style={{ padding: '20px', color: '#fff' }}>
      <p>Email Viewer (Coming Soon)</p>
      <button onClick={onBack}>Back</button>
    </div>
  );
}