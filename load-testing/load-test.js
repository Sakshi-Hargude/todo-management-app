
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 10,
  duration: '30s',
};

export default function () {
  const response = http.get(
    'http://localhost:5000/api/health'
  );

  check(response, {
    'Status is 200': (r) => r.status === 200,
  });

  sleep(1);
}
