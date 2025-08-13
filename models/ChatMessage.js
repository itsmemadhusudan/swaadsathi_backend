import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema({
  keyword: String,
  response: String
});

export default mongoose.model('ChatMessage', chatMessageSchema);
