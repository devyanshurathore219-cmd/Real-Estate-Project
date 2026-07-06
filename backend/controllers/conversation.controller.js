import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import JoinRequest from "../models/joinRequest.model.js";
import Notification from "../models/notification.model.js";
import Property from "../models/property.models.js";
import User from "../models/user.model.js";

const populateConversation = (query) =>
  query
    .populate("buyer", "name email profilePic role")
    .populate("seller", "name email profilePic role")
    .populate("property", "title price images seller")
    .populate({
      path: "participants.user",
      select: "name email profilePic role",
    });

const createNotification = async ({ userId, type, title, body, metadata }) => {
  if (!userId) {
    return;
  }

  try {
    await Notification.create({
      user: userId,
      type,
      title,
      body,
      metadata,
    });
  } catch (err) {
    console.error("Notification creation failed:", err.message);
  }
};

const canAccessConversation = (conversation, user) => {
  if (!conversation) return false;
  if (user.role === "admin") return true;
  if (user.role === "buyer") {
    return conversation.buyer.toString() === user._id.toString();
  }
  if (user.role === "seller") {
    const isParticipant = conversation.participants.some(
      (participant) =>
        participant.role === "seller" &&
        participant.status === "active" &&
        participant.user?.toString() === user._id.toString()
    );
    return isParticipant;
  }
  return false;
};

export const startConversation = async (req, res) => {
  try {
    const buyerId = req.user._id;
    const { propertyId, initialMessage } = req.body;

    if (req.user.role !== "buyer") {
      return res.status(403).json({
        success: false,
        message: "Only buyers can start a new conversation.",
      });
    }

    const property = await Property.findById(propertyId).populate("seller");
    if (!property) {
      return res.status(404).json({
        success: false,
        message: "Property not found.",
      });
    }

    const sellerId = property.seller?._id;
    if (!sellerId) {
      return res.status(400).json({
        success: false,
        message: "Property does not have a seller assigned.",
      });
    }

    let conversation = await Conversation.findOne({
      property: propertyId,
      buyer: buyerId,
      seller: sellerId,
      conversationType: "property_mediated",
    });

    if (!conversation) {
      conversation = await Conversation.create({
        property: propertyId,
        buyer: buyerId,
        seller: sellerId,
        createdBy: buyerId,
        conversationType: "property_mediated",
        participants: [
          {
            user: buyerId,
            role: "buyer",
            addedBy: buyerId,
            status: "active",
          },
          {
            role: "admin",
            status: "active",
          },
        ],
      });

      await Message.create({
        conversation: conversation._id,
        text: "Admin will assist you regarding this property.",
        messageType: "system",
      });
    }

    if (initialMessage) {
      await Message.create({
        conversation: conversation._id,
        sender: buyerId,
        text: initialMessage,
        messageType: "text",
      });
    }

    const populatedConversation = await populateConversation(
      Conversation.findById(conversation._id)
    );
    const messages = await Message.find({ conversation: conversation._id })
      .sort({ createdAt: 1 })
      .populate("sender", "name email profilePic role");

    res.status(201).json({
      success: true,
      conversation: {
        ...populatedConversation.toObject(),
        messages,
      },
    });
  } catch (error) {
    console.error("startConversation error", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getConversation = async (req, res) => {
  try {
    const conversation = await populateConversation(
      Conversation.findById(req.params.id)
    );
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    if (!canAccessConversation(conversation, req.user)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this conversation.",
      });
    }

    res.json({ success: true, conversation });
  } catch (error) {
    console.error("getConversation error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getConversations = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === "buyer") {
      query.buyer = req.user._id;
    } else if (req.user.role === "seller") {
      query.seller = req.user._id;
      query["participants.role"] = "seller";
      query["participants.status"] = "active";
    }

    const conversations = await populateConversation(
      Conversation.find(query).sort({ updatedAt: -1 })
    );

    res.json({ success: true, conversations });
  } catch (error) {
    console.error("getConversations error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addSellerToConversation = async (req, res) => {
  try {
    const { sellerId } = req.body;
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    if (conversation.participants.some((participant) => participant.role === "seller" && participant.status === "active")) {
      return res.status(400).json({ success: false, message: "Seller already part of the conversation." });
    }

    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== "seller") {
      return res.status(404).json({ success: false, message: "Seller not found." });
    }

    conversation.participants.push({
      user: sellerId,
      role: "seller",
      joinedAt: new Date(),
      addedBy: req.user._id,
      status: "active",
    });

    await conversation.save();

    await createNotification({
      userId: sellerId,
      type: "conversation_added",
      title: "Added to buyer conversation",
      body: `You have been added to a buyer conversation for ${conversation._id}.`,
      metadata: { conversationId: conversation._id },
    });

    await createNotification({
      userId: conversation.buyer,
      type: "seller_joined",
      title: "Seller joined the conversation",
      body: "The seller has been added to your conversation.",
      metadata: { conversationId: conversation._id },
    });

    const populatedConversation = await populateConversation(
      Conversation.findById(conversation._id)
    );

    res.json({ success: true, conversation: populatedConversation });
  } catch (error) {
    console.error("addSellerToConversation error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const removeParticipant = async (req, res) => {
  try {
    const { userId } = req.params;
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    if (userId === conversation.buyer.toString()) {
      return res.status(400).json({ success: false, message: "Cannot remove the buyer from the conversation." });
    }

    const participant = conversation.participants.find(
      (p) => p.user?.toString() === userId
    );
    if (!participant) {
      return res.status(404).json({ success: false, message: "Participant not found." });
    }

    participant.status = "removed";
    await conversation.save();

    await createNotification({
      userId: userId,
      type: "conversation_removed",
      title: "Removed from conversation",
      body: "You have been removed from the conversation by an administrator.",
      metadata: { conversationId: conversation._id },
    });

    const populatedConversation = await populateConversation(
      Conversation.findById(conversation._id)
    );
    res.json({ success: true, conversation: populatedConversation });
  } catch (error) {
    console.error("removeParticipant error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createJoinRequest = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    if (req.user.role !== "seller") {
      return res.status(403).json({ success: false, message: "Only sellers can request to join." });
    }

    if (conversation.seller?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "This conversation is not associated with your seller account." });
    }

    const existingParticipant = conversation.participants.some(
      (participant) => participant.role === "seller" && participant.user?.toString() === req.user._id.toString() && participant.status === "active"
    );
    if (existingParticipant) {
      return res.status(400).json({ success: false, message: "You are already part of this conversation." });
    }

    const existingRequest = await JoinRequest.findOne({
      conversation: conversation._id,
      seller: req.user._id,
      status: "pending",
    });
    if (existingRequest) {
      return res.status(400).json({ success: false, message: "A join request is already pending." });
    }

    const joinRequest = await JoinRequest.create({
      conversation: conversation._id,
      seller: req.user._id,
    });

    await createNotification({
      userId: req.user._id,
      type: "join_request_created",
      title: "Seller join request submitted",
      body: "Your request to join the buyer conversation is pending admin approval.",
      metadata: { conversationId: conversation._id, requestId: joinRequest._id },
    });

    await createNotification({
      userId: null,
      type: "new_seller_join_request",
      title: "Seller requested to join a conversation",
      body: `${req.user.name} requested to join conversation for property ${conversation.property}.`,
      metadata: { conversationId: conversation._id, requestId: joinRequest._id },
    });

    res.status(201).json({ success: true, joinRequest });
  } catch (error) {
    console.error("createJoinRequest error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const approveJoinRequest = async (req, res) => {
  try {
    const joinRequest = await JoinRequest.findById(req.params.id).populate("conversation");
    if (!joinRequest) {
      return res.status(404).json({ success: false, message: "Join request not found." });
    }

    if (joinRequest.status !== "pending") {
      return res.status(400).json({ success: false, message: "This request has already been reviewed." });
    }

    const conversation = await Conversation.findById(joinRequest.conversation._id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    const alreadyActive = conversation.participants.some(
      (participant) => participant.role === "seller" && participant.user?.toString() === joinRequest.seller.toString() && participant.status === "active"
    );
    if (!alreadyActive) {
      conversation.participants.push({
        user: joinRequest.seller,
        role: "seller",
        joinedAt: new Date(),
        addedBy: req.user._id,
        status: "active",
      });
      await conversation.save();
    }

    joinRequest.status = "approved";
    joinRequest.reviewedBy = req.user._id;
    joinRequest.reviewedAt = new Date();
    await joinRequest.save();

    await createNotification({
      userId: joinRequest.seller,
      type: "join_request_approved",
      title: "Seller request approved",
      body: "Your request to join the conversation has been approved.",
      metadata: { conversationId: conversation._id, requestId: joinRequest._id },
    });

    await createNotification({
      userId: conversation.buyer,
      type: "seller_joined",
      title: "Seller approved to join",
      body: "The seller has been added to your conversation.",
      metadata: { conversationId: conversation._id, requestId: joinRequest._id },
    });

    const populatedConversation = await populateConversation(
      Conversation.findById(conversation._id)
    );

    res.json({ success: true, conversation: populatedConversation, joinRequest });
  } catch (error) {
    console.error("approveJoinRequest error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const rejectJoinRequest = async (req, res) => {
  try {
    const joinRequest = await JoinRequest.findById(req.params.id);
    if (!joinRequest) {
      return res.status(404).json({ success: false, message: "Join request not found." });
    }

    if (joinRequest.status !== "pending") {
      return res.status(400).json({ success: false, message: "This request has already been reviewed." });
    }

    joinRequest.status = "rejected";
    joinRequest.reviewedBy = req.user._id;
    joinRequest.reviewedAt = new Date();
    await joinRequest.save();

    await createNotification({
      userId: joinRequest.seller,
      type: "join_request_rejected",
      title: "Seller request rejected",
      body: "Your request to join the conversation was rejected by admin.",
      metadata: { requestId: joinRequest._id },
    });

    res.json({ success: true, joinRequest });
  } catch (error) {
    console.error("rejectJoinRequest error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { conversationId, text, attachments } = req.body;
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    const sender = req.user;
    const isBuyer = sender.role === "buyer" && conversation.buyer.toString() === sender._id.toString();
    const isSellerActive = sender.role === "seller" && conversation.participants.some(
      (participant) =>
        participant.role === "seller" &&
        participant.user?.toString() === sender._id.toString() &&
        participant.status === "active"
    );
    const isAdmin = sender.role === "admin";

    if (!isAdmin && !isBuyer && !isSellerActive) {
      return res.status(403).json({ success: false, message: "You are not allowed to send messages in this conversation." });
    }

    const message = await Message.create({
      conversation: conversation._id,
      sender: sender._id,
      text,
      messageType: "text",
      attachments: attachments || [],
    });

    const populatedMessage = await Message.findById(message._id).populate("sender", "name email profilePic role");

    res.status(201).json({ success: true, message: populatedMessage });
  } catch (error) {
    console.error("sendMessage error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getConversationMessages = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    if (!canAccessConversation(conversation, req.user)) {
      return res.status(403).json({ success: false, message: "You are not authorized to view messages." });
    }

    const messages = await Message.find({ conversation: conversation._id })
      .sort({ createdAt: 1 })
      .populate("sender", "name profilePic role");

    res.json({ success: true, messages });
  } catch (error) {
    console.error("getConversationMessages error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteConversation = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    const isBuyer = req.user.role === "buyer" && conversation.buyer.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";
    if (!isBuyer && !isAdmin) {
      return res.status(403).json({ success: false, message: "You are not authorized to delete this conversation." });
    }

    await Message.deleteMany({ conversation: conversation._id });
    await Conversation.findByIdAndDelete(conversation._id);

    res.json({ success: true, message: "Conversation deleted successfully." });
  } catch (error) {
    console.error("deleteConversation error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { conversationId, messageId } = req.params;
    const message = await Message.findOne({ _id: messageId, conversation: conversationId });
    if (!message) {
      return res.status(404).json({ success: false, message: "Message not found." });
    }

    if (message.sender?.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "You are not authorized to delete this message." });
    }

    await message.remove();
    res.json({ success: true, message: "Message deleted successfully." });
  } catch (error) {
    console.error("deleteMessage error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPendingJoinRequests = async (req, res) => {
  try {
    const requests = await JoinRequest.find({ status: "pending" })
      .populate("conversation", "property buyer seller")
      .populate("seller", "name email profilePic");

    res.json({ success: true, pendingRequests: requests });
  } catch (error) {
    console.error("getPendingJoinRequests error", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
