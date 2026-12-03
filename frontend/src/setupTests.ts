import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Sin "globals: true" en Vitest, Testing Library no desmonta solo los componentes entre tests
afterEach(cleanup);
