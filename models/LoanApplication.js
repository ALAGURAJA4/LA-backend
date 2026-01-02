const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  fileName: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  url: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['uploading', 'completed', 'error'],
    default: 'completed'
  }
}, {
  timestamps: true
});

const applicantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    trim: true
  },
  documents: [documentSchema]
}, {
  timestamps: true
});

const loanApplicationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'submitted', 'approved', 'rejected'],
    default: 'pending'
  },
  applicants: [applicantSchema],
  submittedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Index for better query performance
loanApplicationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('LoanApplication', loanApplicationSchema);