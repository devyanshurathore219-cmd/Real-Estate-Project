import express from 'express';
import { addProperty, deleteProperty, getAllProperties, getMyProperties, getPropertyCounts, getPropertyDetails, getSellerDashboard, updateProperty, updatePropertyStatus } from '../controllers/property.controller.js';
import { authorize, protect } from '../middlewares/auth.middleware.js';
import upload from '../middlewares/upload.middlewares.js';

const propertyRouter = express.Router();

// Public routes - get all properties
propertyRouter.get('/', getAllProperties);

// Routes without parameters (must come before :id routes)
propertyRouter.get("/counts", getPropertyCounts);
propertyRouter.get("/my", protect, authorize("seller"), getMyProperties);
propertyRouter.get("/seller/dashboard", protect, authorize("seller"), getSellerDashboard);

// Seller-only routes with parameters
propertyRouter.post("/", protect, authorize("seller"), upload.array("images", 10), addProperty);
propertyRouter.patch("/:id/status", protect, authorize("seller"), updatePropertyStatus);
propertyRouter.put("/:id", protect, authorize("seller"), upload.array("images", 10), updateProperty);
propertyRouter.delete("/:id", protect, authorize("seller"), deleteProperty);

// Public routes with parameters (must come last)
propertyRouter.get("/:id", getPropertyDetails);

export default propertyRouter;
