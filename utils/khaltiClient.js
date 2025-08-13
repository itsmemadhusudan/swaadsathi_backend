// utils/khaltiClient.js
import axios from 'axios';
const getConfig = () => {
  const SECRET = process.env.KHALTI_SECRET_KEY || '';
  const WEBSITE_URL = process.env.KHALTI_WEBSITE_URL || 'http://localhost:5002';
  const RETURN_URL =
    process.env.KHALTI_RETURN_URL || `${WEBSITE_URL}/api/payments/khalti/return`;
  if (!SECRET) {
    console.warn(' KHALTI_SECRET_KEY is missing – Khalti calls will fail.');
  }
  return { SECRET, WEBSITE_URL, RETURN_URL };
};
const createClient = () => {
  const { SECRET } = getConfig();
  return axios.create({
    baseURL: 'https://a.khalti.com/api/v2',
    timeout: 15000,
    headers: {
      Authorization: `Key ${SECRET}`, 
      'Content-Type': 'application/json',
    },
  });
};
async function initiate({ amount, purchase_order_id, purchase_order_name, customer_info }) {
  const { WEBSITE_URL, RETURN_URL } = getConfig();
  const client = createClient();
  const payload = {
    amount, 
    purchase_order_id,
    purchase_order_name,
    return_url: RETURN_URL,
    website_url: WEBSITE_URL,
    customer_info,
  };
  const { data } = await client.post('/epayment/initiate/', payload);
  return data;
}

async function lookup({ pidx }) {
  const client = createClient();
  const { data } = await client.post('/epayment/lookup/', { pidx });
  return data;
}
export default { initiate, lookup };
