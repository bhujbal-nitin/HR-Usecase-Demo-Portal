import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import '@fortawesome/fontawesome-free/css/all.min.css';
import './styles/styles.css';
import './styles/wizard.css';
import './styles/dashboard.css';
import './styles/ae.css';
import './styles/ai_agents.css';
import './styles/sample_files.css';
import './styles/app.css';
import './styles/agent-demo.css';
import './styles/agent-stage.css';
import './styles/login.css';
import './styles/hrms.css';

import { Toaster } from 'react-hot-toast';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
      <Toaster position="top-right" toastOptions={{ style: { background: 'var(--bg-secondary)', color: 'var(--text-main)', border: '1px solid var(--border-color)', fontSize: '0.9rem' } }} />
    </BrowserRouter>
  </React.StrictMode>,
);
