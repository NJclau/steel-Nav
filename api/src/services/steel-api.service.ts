import CircuitBreaker from 'opossum';
import axios from 'axios';

/**
 * This is a dummy function that simulates making a network call to the Steel API.
 * In a real-world scenario, this function would contain the actual logic to
 * communicate with the external Steel API endpoint.
 * @param someData - The data to be sent to the API.
 * @returns A promise that resolves with the API response.
 */
async function callSteelApi(someData: any): Promise<string> {
  // We simulate network latency and potential failures.
  await new Promise(resolve => setTimeout(resolve, Math.random() * 200));

  if (Math.random() > 0.6) { // Simulate a 40% failure rate
    throw new Error('Steel API is unavailable');
  }

  // Example of a real call using axios:
  // const response = await axios.post('https://steel.example.com/api/v1/endpoint', someData);
  // return response.data;

  return `Success from Steel API with data: ${JSON.stringify(someData)}`;
}

const options: CircuitBreaker.Options = {
  timeout: 5000, // If the function takes longer than 5 seconds, trigger a failure.
  errorThresholdPercentage: 50, // If 50% of requests fail, trip the circuit.
  resetTimeout: 30000, // After 30 seconds, the circuit will become half-open.
};

const breaker = new CircuitBreaker(callSteelApi, options);

// Provide a fallback function that is executed when the circuit is open.
breaker.fallback(() => 'Fallback: Local simulation data. The Steel API appears to be down.');

// Listen to events to monitor the state of the circuit breaker.
breaker.on('trip', (err, failureCount, tripTime) => {
    console.error(`Circuit breaker for Steel API has tripped. Error: ${err.message}. Trip time: ${tripTime}ms.`);
});

breaker.on('halfOpen', (halfOpenTime) => {
    console.log(`Circuit breaker for Steel API is half-open after ${halfOpenTime}ms.`);
});

breaker.on('close', (closeTime) => {
    console.log(`Circuit breaker for Steel API has closed after ${closeTime}ms.`);
});

export const steelApiService = {
  /**
   * Makes a call to the Steel API through the circuit breaker.
   * @param data - The data to be sent to the API.
   * @returns The result from the API call or the fallback response.
   */
  async makeApiCall(data: any): Promise<string> {
    return breaker.fire(data);
  },
};
