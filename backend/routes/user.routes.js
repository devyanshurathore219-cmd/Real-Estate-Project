import express from "express";
import { protect } from "../middlewares/auth.middleware.js";
import { getProfile, updateProfile, getPublicProfile } from "../controllers/user.controllers.js";
import  upload  from "../middlewares/upload.middlewares.js";

const userRouter = express.Router();

userRouter.get("/profile", protect, getProfile);
userRouter.put("/profile", protect, upload.single("profilePic"), updateProfile);
userRouter.get("/public/:id", getPublicProfile);

export default userRouter;