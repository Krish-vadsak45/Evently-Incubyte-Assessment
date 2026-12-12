export const E2E_CONFIG = {
  backendPort: 5051,
  controlPort: 5052,
  frontendPort: 4173,
  backendOrigin: 'http://127.0.0.1:5051',
  controlOrigin: 'http://127.0.0.1:5052',
  backendApiUrl: 'http://127.0.0.1:5051/api',
  frontendOrigin: 'http://127.0.0.1:4173',
  admin: {
    name: 'E2E Root Admin',
    email: 'e2e-admin@evently.test',
    password: 'E2EAdminPassword123!',
  },
} as const;
