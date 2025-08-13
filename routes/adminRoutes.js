// routes/adminRoutes.js
import express from 'express';
import {
  getAdminDashboardStats,
  getAllUsers,
  updateUser,
  deleteUser,
  getAllVendors,
  updateVendor,
  deleteVendor,
  getAllProducts,
  getProductsByVendor,
  updateProductByAdmin,
  approveProduct,
  deleteProduct,
  getAllOrders,
  getAllReviewsAdmin,
} from '../controllers/adminController.js';
const router = express.Router();

router.get('/dashboard', /*protect, verifyAdmin,*/ getAdminDashboardStats);

router.get('/users', /*protect, verifyAdmin,*/ getAllUsers);
router.patch('/users/:id', /*protect, verifyAdmin,*/ updateUser);
router.delete('/users/:id', /*protect, verifyAdmin,*/ deleteUser);

router.get('/vendors', /*protect, verifyAdmin,*/ getAllVendors);
router.patch('/vendors/:id', /*protect, verifyAdmin,*/ updateVendor);  
router.delete('/vendors/:id', /*protect, verifyAdmin,*/ deleteVendor);

router.get('/products', /*protect, verifyAdmin,*/ getAllProducts);
router.get('/vendors/:vendorId/products', /*protect, verifyAdmin,*/ getProductsByVendor);
router.patch('/products/:productId', /*protect, verifyAdmin,*/ updateProductByAdmin);
router.patch('/products/:productId/approve', /*protect, verifyAdmin,*/ approveProduct);
router.delete('/products/:productId', /*protect, verifyAdmin,*/ deleteProduct);

router.get('/orders', /*protect, verifyAdmin,*/ getAllOrders);

// Reviews list for admin
router.get('/reviews', /*protect, verifyAdmin,*/ getAllReviewsAdmin);

export default router;
