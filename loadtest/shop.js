// CloudCart load test (k6). Simulates shoppers to show autoscale adding an instance, and how
// response time changes while it does.
//
// It only reads pages and sends a checkout request for a product that does not exist, which the
// site refuses before contacting Stripe (409, or 429 once the checkout rate limit is reached). It creates no accounts, orders or payments.
// Run it only against your own site. How to run it: docs/AZURE_SETUP.md, "Load test".
import http from 'k6/http'
import exec from 'k6/execution'
import { check, sleep } from 'k6'
import { Trend } from 'k6/metrics'

const BASE_URL = (__ENV.BASE_URL || '').replace(/\/$/, '')
if (!BASE_URL) throw new Error('Set the site address: k6 run -e BASE_URL=https://<your site> loadtest/shop.js')

// How many shoppers browse at once at the busiest point.
const PEAK_USERS = Number(__ENV.PEAK_USERS || 50)

const categories = ['camping', 'hiking', 'clothing', 'accessories']
const products = ['camping-lantern', 'two-person-tent', 'sleeping-bag', 'compass', 'head-torch', 'beanie-hat']

// Page response times split by stage, so "before" and "after" can be compared. Check the autoscale
// run history for when the extra instance actually arrived.
const baselineTime = new Trend('page_time_1_baseline', true)
const earlyPeakTime = new Trend('page_time_2_peak_first_half', true)
const latePeakTime = new Trend('page_time_3_peak_second_half', true)

// Minutes from the start of the test, matching the stages below.
const BASELINE_ENDS = 2.5
const PEAK_STARTS = 3.5
const PEAK_MIDDLE = 8.5
const PEAK_ENDS = 13.5

export const options = {
  scenarios: {
    shoppers: {
      executor: 'ramping-vus',
      startVUs: 1,
      stages: [
        { duration: '30s', target: 5 },
        { duration: '2m', target: 5 }, // quiet traffic: the "before" figures
        { duration: '1m', target: PEAK_USERS }, // traffic spike
        { duration: '10m', target: PEAK_USERS }, // held long enough for autoscale to react
        { duration: '30s', target: 0 },
      ],
      gracefulRampDown: '10s',
    },
  },
  thresholds: {
    // Safety stop: end the test if more than 5% of requests fail.
    http_req_failed: [{ threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '1m' }],
    checks: ['rate>0.95'],
  },
  // Only status codes are checked, so page contents need not be kept in memory.
  discardResponseBodies: true,
}

const pick = (list) => list[Math.floor(Math.random() * list.length)]

function recordPageTime(milliseconds) {
  const minute = exec.instance.currentTestRunDuration / 60000
  if (minute < BASELINE_ENDS) baselineTime.add(milliseconds)
  else if (minute >= PEAK_STARTS && minute < PEAK_MIDDLE) earlyPeakTime.add(milliseconds)
  else if (minute >= PEAK_MIDDLE && minute < PEAK_ENDS) latePeakTime.add(milliseconds)
}

// `name` groups requests in the results, for example all product pages together.
function visit(path, name) {
  const response = http.get(`${BASE_URL}${path}`, {
    headers: { 'Accept-Encoding': 'gzip' },
    tags: { name },
  })
  check(response, { [`${name} loads`]: (r) => r.status === 200 })
  recordPageTime(response.timings.duration)
  sleep(0.5 + Math.random()) // a short pause, as a person would
}

export default function shopper() {
  visit('/', 'home page')
  visit(`/category/${pick(categories)}`, 'category page')
  visit(`/product/${pick(products)}`, 'product page')

  // One shopper in ten tries to check out something that does not exist.
  if (Math.random() < 0.1) {
    const response = http.post(
      `${BASE_URL}/api/checkout`,
      JSON.stringify({ items: [{ id: 'load-test-no-such-product', quantity: 1 }] }),
      {
        headers: { 'Content-Type': 'application/json' },
        responseCallback: http.expectedStatuses(409, 429), // correct answers, so not failures
        tags: { name: 'checkout validation' },
      },
    )
    check(response, { 'checkout refuses an unknown product': (r) => r.status === 409 || r.status === 429 })
  }
}
