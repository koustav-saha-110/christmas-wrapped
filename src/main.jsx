import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { preloadAllAssets } from './utils/assets';
import './index.css';

preloadAllAssets();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
