// controllers/paymentController.js
import Order from '../models/orderModel.js';
import khaltiClient from '../utils/khaltiClient.js';

export const initiateKhalti = async (req, res) => {
  try {
    const { orderId } = req.body || {};
    if (!orderId) return res.status(400).json({ message: 'orderId is required' });

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // only the same user can initiate their own order
    if (String(order.userId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    const amount = Math.round(Number(order.totalPrice || 0) * 100); // to paisa
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ message: 'Invalid order amount' });
    }

    const productName =
      order.productName ||
      (order.product && order.product.name) ||
      `Order ${order._id.toString().slice(-6)}`;

    const customerInfo = {
      name: req.user?.name || 'Customer',
      email: req.user?.email || undefined,
      phone: order.phone || '',
    };

    const initResp = await khaltiClient.initiate({
      amount,
      purchase_order_id: order._id.toString(),
      purchase_order_name: productName,
      customer_info: customerInfo,
    });

    // Persist gateway data
    order.paymentMethod = 'KHALTI';
    order.paymentStatus = 'PENDING';
    order.khalti = {
      pidx: initResp.pidx,
      paymentUrl: initResp.payment_url,
      expiresAt: initResp.expires_at ? new Date(initResp.expires_at) : undefined,
      raw: initResp,
    };
    await order.save();

    return res.status(200).json({
      pidx: initResp.pidx,
      paymentUrl: initResp.payment_url,
      expiresAt: initResp.expires_at,
    });
  } catch (err) {
    console.error('❌ initiateKhalti error:', err?.response?.data || err);
    return res.status(500).json({
      message: 'Failed to initiate payment',
      detail: err?.response?.data || err.message,
    });
  }
};

export const verifyKhalti = async (req, res) => {
  try {
    const { pidx } = req.body || {}; // POST { pidx }
    if (!pidx) return res.status(400).json({ message: 'pidx is required' });

    const lookup = await khaltiClient.lookup({ pidx });

    // Find order by pidx
    const order = await Order.findOne({ 'khalti.pidx': pidx });
    if (!order) {
      return res.status(404).json({ message: 'Order not found for this pidx', raw: lookup });
    }

    const status = (lookup?.status || '').toLowerCase();
    if (status === 'completed') {
      order.paymentStatus = 'PAID';
      if (order.status === 'Pending') order.status = 'Accepted';
      order.paymentVerifiedAt = new Date();
    } else if (['expired', 'refunded', 'failed'].includes(status)) {
      order.paymentStatus = 'FAILED';
    } else {
      order.paymentStatus = 'PENDING';
    }

    order.khalti = { ...(order.khalti || {}), raw: { ...(order.khalti?.raw || {}), lookup } };
    await order.save();

    return res.status(200).json({ status: lookup?.status || 'Unknown', raw: lookup });
  } catch (err) {
    console.error('❌ verifyKhalti error:', err?.response?.data || err);
    return res.status(500).json({
      message: 'Failed to verify payment',
      detail: err?.response?.data || err.message,
    });
  }
};

// Optional landing page if you configured return_url
export const khaltiReturn = (_req, res) => {
  res.status(200).send('Payment flow finished. You can close this tab and return to the app.');
};
