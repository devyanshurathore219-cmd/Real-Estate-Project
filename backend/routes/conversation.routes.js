import express from "express";
import { protect, authorize } from "../middlewares/auth.middleware.js";
import {
  startConversation,
  getConversation,
  getConversations,
  addSellerToConversation,
  removeParticipant,
  createJoinRequest,
  approveJoinRequest,
  rejectJoinRequest,
  sendMessage,
  getConversationMessages,
  getPendingJoinRequests,
  deleteConversation,
  deleteMessage,
} from "../controllers/conversation.controller.js";

const conversationRouter = express.Router();

conversationRouter.use(protect);
conversationRouter.post("/start", authorize("buyer"), startConversation);
conversationRouter.get("/", getConversations);
conversationRouter.get("/:id", getConversation);
conversationRouter.delete("/:id", deleteConversation);
conversationRouter.get("/:id/messages", getConversationMessages);
conversationRouter.post("/:id/add-seller", authorize("admin"), addSellerToConversation);
conversationRouter.delete("/:id/participants/:userId", authorize("admin"), removeParticipant);
conversationRouter.post("/:id/request-join", authorize("seller"), createJoinRequest);
conversationRouter.post("/join-requests/:id/approve", authorize("admin"), approveJoinRequest);
conversationRouter.post("/join-requests/:id/reject", authorize("admin"), rejectJoinRequest);
conversationRouter.get("/admin/pending-join-requests", authorize("admin"), getPendingJoinRequests);
conversationRouter.post("/messages", sendMessage);
conversationRouter.delete("/:conversationId/messages/:messageId", deleteMessage);

export default conversationRouter;
