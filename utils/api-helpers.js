import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = 'https://fakestoreapi.com';

export function login(username, password) {
  const payload = JSON.stringify({ username, password });

  const params = {
    headers: { 'Content-Type': 'application/json' },
    timeout: '60s',
  };

  const res = http.post(`${BASE_URL}/auth/login`, payload, params);

  const success = check(res, {
    'status is 200': (r) => r.status === 200,
    'response time < 1500ms': (r) => r.timings.duration < 1500,
    'token presente en respuesta': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.token !== undefined && body.token !== null;
      } catch {
        return false;
      }
    },
  });

  return { res, success };
}
