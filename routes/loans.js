const express = require('express');
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const LoanApplication = require('../models/LoanApplication');
const dataStore = require('../data/store'); // Fallback storage

const router = express.Router();

// All routes require authentication
router.use(auth);

// Create new loan application
router.post('/', [
  body('primaryApplicantName')
    .notEmpty()
    .trim()
    .withMessage('Primary applicant name is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { primaryApplicantName } = req.body;

    if (global.useMongoDb) {
      // MongoDB implementation
      const loanApplication = new LoanApplication({
        userId: req.user._id,
        status: 'pending',
        applicants: [{
          name: primaryApplicantName,
          email: '',
          phone: '',
          documents: []
        }]
      });

      await loanApplication.save();

      res.status(201).json({
        message: 'Loan application created successfully',
        loanApplication
      });
    } else {
      // In-memory implementation
      const loanApplication = dataStore.createLoan({
        userId: req.user.id,
        status: 'pending',
        applicants: [{
          id: dataStore.generateId(),
          name: primaryApplicantName,
          email: '',
          phone: '',
          documents: []
        }]
      });

      res.status(201).json({
        message: 'Loan application created successfully',
        loanApplication
      });
    }
  } catch (error) {
    console.error('Create loan error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get user's loan applications
router.get('/', async (req, res) => {
  try {
    if (global.useMongoDb) {
      // MongoDB implementation
      const loanApplications = await LoanApplication.find({ userId: req.user._id })
        .sort({ createdAt: -1 });
      res.json(loanApplications);
    } else {
      // In-memory implementation
      const loanApplications = dataStore.findLoansByUserId(req.user.id);
      res.json(loanApplications);
    }
  } catch (error) {
    console.error('Get loans error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get specific loan application
router.get('/:id', async (req, res) => {
  try {
    if (global.useMongoDb) {
      // MongoDB implementation
      const loanApplication = await LoanApplication.findOne({
        _id: req.params.id,
        userId: req.user._id
      });

      if (!loanApplication) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      res.json(loanApplication);
    } else {
      // In-memory implementation
      const loanApplication = dataStore.findLoanById(req.params.id);

      if (!loanApplication || loanApplication.userId !== req.user.id) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      res.json(loanApplication);
    }
  } catch (error) {
    console.error('Get loan error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Submit loan application
router.put('/:id/submit', async (req, res) => {
  try {
    if (global.useMongoDb) {
      // MongoDB implementation
      const loanApplication = await LoanApplication.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { 
          status: 'submitted',
          submittedAt: new Date()
        },
        { new: true }
      );

      if (!loanApplication) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      res.json({
        message: 'Loan application submitted successfully',
        loanApplication
      });
    } else {
      // In-memory implementation
      const loan = dataStore.findLoanById(req.params.id);

      if (!loan || loan.userId !== req.user.id) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      const updatedLoan = dataStore.updateLoan(req.params.id, {
        status: 'submitted',
        submittedAt: new Date()
      });

      res.json({
        message: 'Loan application submitted successfully',
        loanApplication: updatedLoan
      });
    }
  } catch (error) {
    console.error('Submit loan error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add applicant to loan
router.post('/:id/applicants', [
  body('name').notEmpty().trim().withMessage('Applicant name is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, email, phone } = req.body;

    if (global.useMongoDb) {
      // MongoDB implementation
      const loanApplication = await LoanApplication.findOne({
        _id: req.params.id,
        userId: req.user._id
      });

      if (!loanApplication) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      const newApplicant = {
        name,
        email: email || '',
        phone: phone || '',
        documents: []
      };

      loanApplication.applicants.push(newApplicant);
      await loanApplication.save();

      const addedApplicant = loanApplication.applicants[loanApplication.applicants.length - 1];

      res.status(201).json({
        message: 'Applicant added successfully',
        applicant: addedApplicant
      });
    } else {
      // In-memory implementation
      const loan = dataStore.findLoanById(req.params.id);

      if (!loan || loan.userId !== req.user.id) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      const newApplicant = {
        id: dataStore.generateId(),
        name,
        email: email || '',
        phone: phone || '',
        documents: []
      };

      loan.applicants.push(newApplicant);
      loan.updatedAt = new Date();

      res.status(201).json({
        message: 'Applicant added successfully',
        applicant: newApplicant
      });
    }
  } catch (error) {
    console.error('Add applicant error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update applicant
router.put('/:id/applicants/:applicantId', async (req, res) => {
  try {
    const { name, email, phone } = req.body;

    if (global.useMongoDb) {
      // MongoDB implementation
      const loanApplication = await LoanApplication.findOne({
        _id: req.params.id,
        userId: req.user._id
      });

      if (!loanApplication) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      const applicant = loanApplication.applicants.id(req.params.applicantId);
      if (!applicant) {
        return res.status(404).json({ error: 'Applicant not found' });
      }

      if (name) applicant.name = name;
      if (email !== undefined) applicant.email = email;
      if (phone !== undefined) applicant.phone = phone;

      await loanApplication.save();

      res.json({
        message: 'Applicant updated successfully',
        applicant
      });
    } else {
      // In-memory implementation
      const loan = dataStore.findLoanById(req.params.id);

      if (!loan || loan.userId !== req.user.id) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      const applicant = loan.applicants.find(a => a.id === req.params.applicantId);
      if (!applicant) {
        return res.status(404).json({ error: 'Applicant not found' });
      }

      if (name) applicant.name = name;
      if (email !== undefined) applicant.email = email;
      if (phone !== undefined) applicant.phone = phone;

      loan.updatedAt = new Date();

      res.json({
        message: 'Applicant updated successfully',
        applicant
      });
    }
  } catch (error) {
    console.error('Update applicant error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete applicant
router.delete('/:id/applicants/:applicantId', async (req, res) => {
  try {
    if (global.useMongoDb) {
      // MongoDB implementation
      const loanApplication = await LoanApplication.findOne({
        _id: req.params.id,
        userId: req.user._id
      });

      if (!loanApplication) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      // Don't allow deletion if it's the only applicant
      if (loanApplication.applicants.length <= 1) {
        return res.status(400).json({ 
          error: 'Cannot delete the only applicant. At least one applicant is required.' 
        });
      }

      const applicant = loanApplication.applicants.id(req.params.applicantId);
      if (!applicant) {
        return res.status(404).json({ error: 'Applicant not found' });
      }

      // Remove applicant
      loanApplication.applicants.pull(req.params.applicantId);
      await loanApplication.save();

      res.json({ message: 'Applicant deleted successfully' });
    } else {
      // In-memory implementation
      const loan = dataStore.findLoanById(req.params.id);

      if (!loan || loan.userId !== req.user.id) {
        return res.status(404).json({ error: 'Loan application not found' });
      }

      // Don't allow deletion if it's the only applicant
      if (loan.applicants.length <= 1) {
        return res.status(400).json({ 
          error: 'Cannot delete the only applicant. At least one applicant is required.' 
        });
      }

      const applicantIndex = loan.applicants.findIndex(a => a.id === req.params.applicantId);
      if (applicantIndex === -1) {
        return res.status(404).json({ error: 'Applicant not found' });
      }

      // Remove applicant
      loan.applicants.splice(applicantIndex, 1);
      loan.updatedAt = new Date();

      res.json({ message: 'Applicant deleted successfully' });
    }
  } catch (error) {
    console.error('Delete applicant error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;