import '../shell';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MattersPanel } from '../react/MattersPanel';

const mount = document.getElementById('react-root');
if (mount) {
  createRoot(mount).render(
    <StrictMode>
      <MattersPanel />
    </StrictMode>,
  );
}
