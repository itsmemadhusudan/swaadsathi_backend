// controllers/chatbotController.js
export const getResponse = (req, res) => {
  try {
    const { message, userName = 'User' } = req.body || {};
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ reply: 'Missing message' });
    }

    const lowerMsg = message.toLowerCase();
    let response = `Hi ${userName}, how can I help you today?`;

    if (lowerMsg.includes('swaadsathi')) {
      response = "Swaadsathi connects you with nearby home-cooked food and restaurants.";
    } else if (
      lowerMsg.includes('hi') || lowerMsg.includes('hello') ||
      lowerMsg.includes('helloo') || lowerMsg.includes('hyee') ||
      lowerMsg.includes('wassup') || lowerMsg.includes("what's up") ||
      lowerMsg.includes("whats up")
    ) {
      response = `Hello 😉 How can I help you today?`;
    } else if (lowerMsg.includes('order food')) {
      response = "To order food, go to the Home screen, browse menus, and add to cart.";
    } else if (lowerMsg.includes('track') || lowerMsg.includes('my order')) {
      response = "You can track your order in the 'My Orders' section.";
    } else if (lowerMsg.includes('vendor') && lowerMsg.includes('available')) {
      response = "Vendors who are online and accepting orders will be shown in the active vendor list.";
    } else if (lowerMsg.includes('vendor') && lowerMsg.includes('benefit')) {
      response = "We provide an easy-to-use platform, access to local customers, order management tools, and payment handling support.";
    } else if (lowerMsg.includes('vendor')) {
      response = "To become a vendor, please register and wait for admin approval.";
    } else if (lowerMsg.includes('tell me about') && lowerMsg.includes('project')) {
      response = "Swaadsathi is a smart food ordering platform that connects users with home-cooked meals and restaurants in Nepal.";
    } else if (lowerMsg.includes('features') || lowerMsg.includes('services')) {
      response = `Here are some features of the Swaadsathi platform:
- Order from home-cooked or restaurant food
- Real-time order tracking
- Vendor ratings & reviews
- Price comparison & sorting
- Vendor login & menu management
- Admin panel for monitoring
- Multiple payment options (Cash, eSewa, Khalti)
- Role-based login (User, Vendor, Admin)`;
    } else if (
      lowerMsg.includes('support') || lowerMsg.includes('help') || 
      lowerMsg.includes('contact') || lowerMsg.includes('assist')
    ) {
      response = "We're here to support you with healthy food at reasonable prices. Reach out via the feedback section or WhatsApp 9765546002.";
    } else if (lowerMsg.includes('time') && lowerMsg.includes('accept')) {
      response = "Food can be accepted from 5 AM to 12 AM.";
    } else if (lowerMsg.includes('delivery') && lowerMsg.includes('how long')) {
      response = "Delivery usually takes 30–60 minutes depending on distance and availability.";
    } else if (lowerMsg.includes('delivery')) {
      response = "Once the delivery person accepts the order, it's on the way.";
    } else if (lowerMsg.includes('forgot') || lowerMsg.includes('forget') || lowerMsg.includes('password')) {
      response = "Please contact us at admin@gmail.com or WhatsApp 9765546002 to recover your password.";
    } else if (lowerMsg.includes('fraud')) {
      response = "Please report any fraud or suspicious activity through the feedback section.";
    } else if (lowerMsg.includes('type') && lowerMsg.includes('food')) {
      response = "You can order home-cooked meals, restaurant dishes, snacks, and daily combos.";
    } else if (lowerMsg.includes('hygiene') || lowerMsg.includes('clean')) {
      response = "All vendors are verified. You can check ratings and reviews for hygiene.";
    } else if (lowerMsg.includes('rating') || lowerMsg.includes('vendor rating')) {
      response = "Yes, vendor ratings are shown on their menu and profile page.";
    } else if (lowerMsg.includes('cheap') || lowerMsg.includes('cheapest') || lowerMsg.includes('low price')) {
      response = "Use the price sorting filter to find the most affordable meals.";
    } else if (lowerMsg.includes('change') && lowerMsg.includes('menu')) {
      response = "Some vendors update menus daily. Check the vendor profile.";
    } else if (lowerMsg.includes('custom') || lowerMsg.includes('special request')) {
      response = "You can add special requests in the order note if the vendor allows it.";
    } else if (lowerMsg.includes('cancel')) {
      response = "You can cancel the order within 2 minutes. After that, vendor approval is required.";
    } else if (lowerMsg.includes('reject') && lowerMsg.includes('order')) {
      response = "You’ll be notified and refunded if the vendor rejects the order.";
    } else if (lowerMsg.includes('payment') || lowerMsg.includes('pay') || lowerMsg.includes('esewa') || lowerMsg.includes('khalti')) {
      response = "We support cash on delivery and digital wallets like eSewa and Khalti.";
    } else if (lowerMsg.includes('not receive') || (lowerMsg.includes('order') && lowerMsg.includes('missing'))) {
      response = "Contact our support team or raise a complaint through feedback.";
    } else if (lowerMsg.includes('refund')) {
      response = "Refunds are processed within 3 working days if approved.";
    } else if (lowerMsg.includes('offer') || lowerMsg.includes('discount')) {
      response = "Check vendor menus for any available discounts or promotional offers.";
    } else {
      response = "I'm still learning, but I'll improve soon to help more queries!";
    }

    return res.status(200).json({ reply: response });
  } catch (e) {
    console.error('[CHAT] error:', e);
    return res.status(500).json({ reply: 'Server error' });
  }
};
