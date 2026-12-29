import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    vus: __ENV.VUS || 50,
    duration: __ENV.DURATION || '30s',
};

export default function () {

    const response = http.get(
        'http://localhost:5000/api/tasks'
    );

    check(response, {
        'Status code is 200': (r) => r.status === 200,
        'Response time below 2 seconds': (r) => r.timings.duration < 2000,
    });

    sleep(1);
}