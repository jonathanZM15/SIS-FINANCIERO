export const API_URL = 'http://localhost:3001';

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(status: number, data: any) {
    super(data.error || 'API Error');
    this.status = status;
    this.data = data;
  }
}

export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = sessionStorage.getItem('token');
  
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (
    options.body !== undefined &&
    options.body !== null &&
    !headers.has('Content-Type') && 
    !(options.body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    cache: 'no-store', // Previene que el navegador sirva respuestas cacheadas en la navegación SPA
    ...options,
    headers,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    
    // Interceptar 401
    if (response.status === 401) {
      sessionStorage.removeItem('token');
      // Redirigir suavemente sin recargar toda la página si es posible, 
      // pero como client.ts no está en un componente de React Router, 
      // despachamos un evento custom que AuthContext puede escuchar.
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }
    
    throw new ApiError(response.status, data);
  }

  // Si no hay contenido (ej. 204), retornamos null
  if (response.status === 204) {
    return null;
  }

  return response.json();
}
