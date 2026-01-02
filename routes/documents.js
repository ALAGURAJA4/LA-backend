const express = require('express');
const fs = require('fs');
const path = require('path');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const LoanApplication = require('../models/LoanApplication');
const dataStore = require('../data/store'); // Add missing import

const router = express.Router();

// All routes require authentication
router.use(auth);

// Upload document
router.post('/upload/:loanId/:applicantId', (req, res, next) => {
  console.log('Upload request received for loan:', req.params.loanId, 'applicant:', req.params.applicantId);
  next();
}, upload.single('file'), async (req, res) => {
  console.log('File upload middleware completed. File:', req.file ? 'received' : 'not received');
  
  try {
    if (!req.file) {
      console.log('No file in request');
      return res.status(400).json({ error: 'No file uploaded' });
    }

    console.log('File details:', {
      filename: req.file.filename,
      originalname: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype
    });

    const { loanId, applicantId } = req.params;

    if (global.useMongoDb) {
      try {
        // MongoDB implementation
        const loanApplication = await LoanApplication.findOne({
          _id: loanId,
          userId: req.user._id
        });

        if (!loanApplication) {
          // Clean up uploaded file
          fs.unlinkSync(req.file.path);
          return res.status(404).json({ error: 'Loan application not found' });
        }

        // Find applicant
        const applicant = loanApplication.applicants.id(applicantId);
        if (!applicant) {
          // Clean up uploaded file
          fs.unlinkSync(req.file.path);
          return res.status(404).json({ error: 'Applicant not found' });
        }

        // Create document object
        const document = {
          fileName: req.file.filename,
          originalName: req.file.originalname,
          fileSize: req.file.size,
          mimeType: req.file.mimetype,
          filePath: req.file.path,
          url: `/uploads/${req.file.filename}`,
          status: 'completed'
        };

        // Add document to applicant
        applicant.documents.push(document);
        await loanApplication.save();

        // Get the added document with its ID
        const addedDocument = applicant.documents[applicant.documents.length - 1];

        res.status(201).json({
          message: 'Document uploaded successfully',
          document: addedDocument
        });
      } catch (mongoError) {
        console.error('MongoDB document upload failed, falling back to in-memory:', mongoError.message);
        // Fall back to in-memory storage
        global.useMongoDb = false;
        
        // Continue with in-memory implementation below
        const loan = dataStore.findLoanById(loanId);
        if (!loan || loan.userId !== req.user.id) {
          // Clean up uploaded file
          fs.unlinkSync(req.file.path);
          return res.status(404).json({ error: 'Loan application not found' });
        }

        // Find applicant
        const applicant = loan.applicants.find(a => a.id === applicantId);
        if (!applicant) {
          // Clean up uploaded file
          fs.unlinkSync(req.file.path);
          return res.status(404).json({ error: 'Applicant not found' });
        }

        // Create document object
        const document = {
          id: dataStore.generateId(),
          loanId: loanId,
          applicantId: applicantId,
          fileName: req.file.filename,
          originalName: req.file.originalname,
          fileSize: req.file.size,
          mimeType: req.file.mimetype,
          filePath: req.file.path,
          url: `/uploads/${req.file.filename}`,
          status: 'completed',
          name: req.file.originalname,
          size: req.file.size,
          type: req.file.mimetype
        };

        // Add document to applicant and data store
        applicant.documents.push(document);
        dataStore.createDocument(document);
        
        // Update loan timestamp
        loan.updatedAt = new Date();

        res.status(201).json({
          message: 'Document uploaded successfully',
          document: document
        });
      }
    } else {
      // In-memory implementation
      const loan = dataStore.findLoanById(loanId);
      if (!loan || loan.userId !== req.user.id) {
        // Clean up uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ error: 'Loan application not found' });
      }

      // Find applicant
      const applicant = loan.applicants.find(a => a.id === applicantId);
      if (!applicant) {
        // Clean up uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ error: 'Applicant not found' });
      }

      // Create document object
      const document = {
        id: dataStore.generateId(),
        loanId: loanId,
        applicantId: applicantId,
        fileName: req.file.filename,
        originalName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        filePath: req.file.path,
        url: `/uploads/${req.file.filename}`,
        status: 'completed',
        name: req.file.originalname,
        size: req.file.size,
        type: req.file.mimetype
      };

      // Add document to applicant and data store
      applicant.documents.push(document);
      dataStore.createDocument(document);
      
      // Update loan timestamp
      loan.updatedAt = new Date();

      res.status(201).json({
        message: 'Document uploaded successfully',
        document: document
      });
    }
  } catch (error) {
    // Clean up uploaded file on error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    console.error('Upload document error:', error);
    
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File size exceeds 10MB limit' });
    }
    
    if (error.message.includes('Invalid file type')) {
      return res.status(400).json({ error: error.message });
    }

    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all documents for a loan
router.get('/loan/:loanId', async (req, res) => {
  try {
    if (global.useMongoDb) {
      try {
        const loanApplication = await LoanApplication.findOne({
          _id: req.params.loanId,
          userId: req.user._id
        });

        if (!loanApplication) {
          return res.status(404).json({ error: 'Loan application not found' });
        }

        // Collect all documents from all applicants
        const allDocuments = [];
        loanApplication.applicants.forEach(applicant => {
          applicant.documents.forEach(doc => {
            allDocuments.push({
              ...doc.toObject(),
              applicantId: applicant._id,
              applicantName: applicant.name
            });
          });
        });

        res.json(allDocuments);
      } catch (mongoError) {
        console.error('MongoDB get documents failed, falling back to in-memory:', mongoError.message);
        global.useMongoDb = false;
        
        // Fall back to in-memory
        const loan = dataStore.findLoanById(req.params.loanId);
        if (!loan || loan.userId !== req.user.id) {
          return res.status(404).json({ error: 'Loan application not found' });
        }

        // Collect all documents from all applicants
        const allDocuments = [];
        loan.applicants.forEach(applicant => {
          applicant.documents.forEach(doc => {
            allDocuments.push({
              ...doc,
              applicantId: applicant.id,
              applicantName: applicant.name
            });
          });
        });

        res.json(allDocuments);
      }
    } else {
      // In-memory implementation
      const loan = dataStore.findLoanById(req.params.loanId);
      if (!loan || loan.userId !== req.user.id) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      // Collect all documents from all applicants
      const allDocuments = [];
      loan.applicants.forEach(applicant => {
        applicant.documents.forEach(doc => {
          allDocuments.push({
            ...doc,
            applicantId: applicant.id,
            applicantName: applicant.name
          });
        });
      });

      res.json(allDocuments);
    }
  } catch (error) {
    console.error('Get loan documents error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get documents for specific applicant
router.get('/applicant/:loanId/:applicantId', async (req, res) => {
  try {
    const { loanId, applicantId } = req.params;

    if (global.useMongoDb) {
      try {
        const loanApplication = await LoanApplication.findOne({
          _id: loanId,
          userId: req.user._id
        });

        if (!loanApplication) {
          return res.status(404).json({ error: 'Loan application not found' });
        }

        const applicant = loanApplication.applicants.id(applicantId);
        if (!applicant) {
          return res.status(404).json({ error: 'Applicant not found' });
        }

        res.json(applicant.documents);
      } catch (mongoError) {
        console.error('MongoDB get applicant documents failed, falling back to in-memory:', mongoError.message);
        global.useMongoDb = false;
        
        // Fall back to in-memory
        const loan = dataStore.findLoanById(loanId);
        if (!loan || loan.userId !== req.user.id) {
          return res.status(404).json({ error: 'Loan application not found' });
        }

        const applicant = loan.applicants.find(a => a.id === applicantId);
        if (!applicant) {
          return res.status(404).json({ error: 'Applicant not found' });
        }

        res.json(applicant.documents);
      }
    } else {
      // In-memory implementation
      const loan = dataStore.findLoanById(loanId);
      if (!loan || loan.userId !== req.user.id) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      const applicant = loan.applicants.find(a => a.id === applicantId);
      if (!applicant) {
        return res.status(404).json({ error: 'Applicant not found' });
      }

      res.json(applicant.documents);
    }
  } catch (error) {
    console.error('Get applicant documents error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete document
router.delete('/:loanId/:applicantId/:documentId', async (req, res) => {
  try {
    const { loanId, applicantId, documentId } = req.params;

    if (global.useMongoDb) {
      try {
        const loanApplication = await LoanApplication.findOne({
          _id: loanId,
          userId: req.user._id
        });

        if (!loanApplication) {
          return res.status(404).json({ error: 'Loan application not found' });
        }

        const applicant = loanApplication.applicants.id(applicantId);
        if (!applicant) {
          return res.status(404).json({ error: 'Applicant not found' });
        }

        const document = applicant.documents.id(documentId);
        if (!document) {
          return res.status(404).json({ error: 'Document not found' });
        }

        // Delete file from filesystem
        const filePath = path.join(__dirname, '../uploads', document.fileName);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }

        // Remove document from database
        applicant.documents.pull(documentId);
        await loanApplication.save();

        res.json({ message: 'Document deleted successfully' });
      } catch (mongoError) {
        console.error('MongoDB delete document failed, falling back to in-memory:', mongoError.message);
        global.useMongoDb = false;
        
        // Fall back to in-memory
        const loan = dataStore.findLoanById(loanId);
        if (!loan || loan.userId !== req.user.id) {
          return res.status(404).json({ error: 'Loan application not found' });
        }

        const applicant = loan.applicants.find(a => a.id === applicantId);
        if (!applicant) {
          return res.status(404).json({ error: 'Applicant not found' });
        }

        const documentIndex = applicant.documents.findIndex(d => d.id === documentId);
        if (documentIndex === -1) {
          return res.status(404).json({ error: 'Document not found' });
        }

        const document = applicant.documents[documentIndex];

        // Delete file from filesystem
        const filePath = path.join(__dirname, '../uploads', document.fileName);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }

        // Remove document from arrays
        applicant.documents.splice(documentIndex, 1);
        dataStore.deleteDocument(documentId);
        
        // Update loan timestamp
        loan.updatedAt = new Date();

        res.json({ message: 'Document deleted successfully' });
      }
    } else {
      // In-memory implementation
      const loan = dataStore.findLoanById(loanId);
      if (!loan || loan.userId !== req.user.id) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      const applicant = loan.applicants.find(a => a.id === applicantId);
      if (!applicant) {
        return res.status(404).json({ error: 'Applicant not found' });
      }

      const documentIndex = applicant.documents.findIndex(d => d.id === documentId);
      if (documentIndex === -1) {
        return res.status(404).json({ error: 'Document not found' });
      }

      const document = applicant.documents[documentIndex];

      // Delete file from filesystem
      const filePath = path.join(__dirname, '../uploads', document.fileName);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }

      // Remove document from arrays
      applicant.documents.splice(documentIndex, 1);
      dataStore.deleteDocument(documentId);
      
      // Update loan timestamp
      loan.updatedAt = new Date();

      res.json({ message: 'Document deleted successfully' });
    }
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;