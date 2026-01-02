// In-memory data store for demonstration
// In production, this would be replaced with a proper database

class DataStore {
  constructor() {
    this.users = new Map();
    this.loans = new Map();
    this.documents = new Map();
    this.counters = {
      users: 0,
      loans: 0,
      documents: 0
    };
  }

  // User methods
  createUser(userData) {
    const id = ++this.counters.users;
    const user = {
      id: id.toString(),
      ...userData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.users.set(id.toString(), user);
    return user;
  }

  findUserByUsername(username) {
    for (const user of this.users.values()) {
      if (user.username === username) {
        return user;
      }
    }
    return null;
  }

  findUserByEmail(email) {
    for (const user of this.users.values()) {
      if (user.email === email) {
        return user;
      }
    }
    return null;
  }

  findUserById(id) {
    return this.users.get(id.toString());
  }

  // Loan methods
  createLoan(loanData) {
    const id = ++this.counters.loans;
    const loan = {
      id: id.toString(),
      ...loanData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.loans.set(id.toString(), loan);
    return loan;
  }

  findLoanById(id) {
    return this.loans.get(id.toString());
  }

  findLoansByUserId(userId) {
    const userLoans = [];
    for (const loan of this.loans.values()) {
      if (loan.userId === userId) {
        userLoans.push(loan);
      }
    }
    return userLoans.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  updateLoan(id, updateData) {
    const loan = this.loans.get(id.toString());
    if (loan) {
      Object.assign(loan, updateData, { updatedAt: new Date() });
      return loan;
    }
    return null;
  }

  // Document methods
  createDocument(documentData) {
    const id = ++this.counters.documents;
    const document = {
      id: id.toString(),
      ...documentData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.documents.set(id.toString(), document);
    return document;
  }

  findDocumentById(id) {
    return this.documents.get(id.toString());
  }

  findDocumentsByLoanId(loanId) {
    const loanDocuments = [];
    for (const doc of this.documents.values()) {
      if (doc.loanId === loanId) {
        loanDocuments.push(doc);
      }
    }
    return loanDocuments;
  }

  findDocumentsByApplicantId(loanId, applicantId) {
    const applicantDocuments = [];
    for (const doc of this.documents.values()) {
      if (doc.loanId === loanId && doc.applicantId === applicantId) {
        applicantDocuments.push(doc);
      }
    }
    return applicantDocuments;
  }

  deleteDocument(id) {
    return this.documents.delete(id.toString());
  }

  // Utility methods
  generateId() {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  getAllData() {
    return {
      users: Array.from(this.users.values()),
      loans: Array.from(this.loans.values()),
      documents: Array.from(this.documents.values()),
      counters: this.counters
    };
  }
}

// Create singleton instance
const dataStore = new DataStore();

module.exports = dataStore;