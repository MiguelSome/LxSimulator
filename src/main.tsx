import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ConsoleUI } from './ui/ConsoleUI';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConsoleUI />
  </StrictMode>,
);
