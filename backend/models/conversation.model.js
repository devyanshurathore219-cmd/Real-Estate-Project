import mongoose from "mongoose";

const participantSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  role: {
    type: String,
    enum: ["buyer", "seller", "admin"],
    required: true,
  },
  joinedAt: {
    type: Date,
    default: Date.now,
  },
  addedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  status: {
    type: String,
    enum: ["active", "removed", "pending"],
    default: "active",
  },
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Property",
  },
  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  conversationType: {
    type: String,
    enum: ["property_mediated", "general"],
    default: "property_mediated",
  },
  status: {
    type: String,
    enum: ["open", "closed", "archived"],
    default: "open",
  },
  participants: [participantSchema],
}, {
  timestamps: true,
});

const Conversation = mongoose.model("Conversation", conversationSchema);
export default Conversation;
