# Loan Document Upload API (Simple Version)

A clean and minimal Node.js backend API with **in-memory storage** for the loan application document upload system. Perfect for development and demonstration without requiring MongoDB setup.

## 🚀 Features

- **JWT Authentication** - Secure user registration and login
- **Loan Management** - Create and manage loan applications
- **Multi-Applicant Support** - Add multiple applicants per loan
- **Document Upload** - Multipart file upload with validation
- **File Storage** - Local file storage with metadata in memory
- **RESTful API** - Clean routing and error handling
- **CORS Support** - Ready for frontend integration
- **No Database Required** - Uses in-memory storage for simplicity

## ⚡ Quick Start

### Prerequisites
- Node.js 16+ 
- npm or yarn

### Installation & Run

```bash
cd backend-simple
npm install
npm start
```

The API will be available at `http://localhost:8080`

## 📋 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login

### Loan Applications
- `POST /api/loans` - Create new loan application
- `GET /api/loans` - Get user's loan applications
- `GET /api/loans/:id` - Get specific loan application
- `PUT /api/loans/:id/submit` - Submit loan for review

### Applicants
- `POST /api/loans/:id/applicants` - Add applicant to loan
- `PUT /api/loans/:id/applicants/:applicantId` - Update applicant
- `DELETE /api/loans/:id/applicants/:applicantId` - Remove applicant

### Documents
- `POST /api/documents/upload/:loanId/:applicantId` - Upload document
- `GET /api/documents/loan/:loanId` - Get all loan documents
- `GET /api/documents/applicant/:loanId/:applicantId` - Get applicant documents
- `DELETE /api/documents/:loanId/:applicantId/:documentId` - Delete document

### Health Check
- `GET /health` - API health status

## 🔧 Usage Examples

### Register User
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john@example.com", 
    "password": "password123"
  }'
```

### Login
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "password": "password123"
  }'
```

### Create Loan Application
```bash
curl -X POST http://localhost:8080/api/loans \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "primaryApplicantName": "John Doe"
  }'
```

### Upload Document
```bash
curl -X POST http://localhost:8080/api/documents/upload/LOAN_ID/APPLICANT_ID \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@document.pdf"
```

## 📁 File Upload

- **Supported formats:** PDF, DOC, DOCX, JPG, PNG
- **Max file size:** 10MB
- **Storage:** Local filesystem in `uploads/` directory
- **Naming:** `{applicantId}_{timestamp}.{extension}`
- **Access:** Files served at `/uploads/{filename}`

## 🔒 Security Features

- JWT token authentication with 24h expiration
- Password hashing with bcrypt (10 salt rounds)
- File type and size validation
- Input validation with express-validator
- CORS protection
- Helmet security headers
- User ownership verification

## 💾 Data Storage

This version uses **in-memory storage** for simplicity:
- All data is stored in JavaScript objects/Maps
- Data is lost when server restarts
- Perfect for development and testing
- No database setup required

### Data Structure
```javascript
{
  users: Map(),      // User accounts
  loans: Map(),      // Loan applications  
  documents: Map(),  // Document metadata
  counters: {}       // ID generators
}
```

## 🔄 Integration with Frontend

Update your React frontend to use this API:

1. **Update API base URL:**
   ```javascript
   const API_BASE_URL = 'http://localhost:8080/api';
   ```

2. **Authentication headers:**
   ```javascript
   headers: {
     'Authorization': `Bearer ${token}`,
     'Content-Type': 'application/json'
   }
   ```

3. **File upload:**
   ```javascript
   const formData = new FormData();
   formData.append('file', file);
   
   fetch(`${API_BASE_URL}/documents/upload/${loanId}/${applicantId}`, {
     method: 'POST',
     headers: { 'Authorization': `Bearer ${token}` },
     body: formData
   });
   ```

## 🚀 Production Notes

For production use:
1. Replace in-memory storage with MongoDB/PostgreSQL
2. Add proper logging and monitoring
3. Set up file storage (AWS S3, etc.)
4. Configure environment variables
5. Add rate limiting and security middleware
6. Set up proper error tracking

## 📂 Project Structure

```
backend-simple/
├── data/
│   └── store.js         # In-memory data store
├── middleware/
│   ├── auth.js          # JWT authentication
│   └── upload.js        # File upload handling
├── routes/
│   ├── auth.js          # Authentication routes
│   ├── loans.js         # Loan management routes
│   └── documents.js     # Document upload routes
├── uploads/             # File storage directory
├── server.js            # Application entry point
├── package.json         # Dependencies
└── README.md           # This file
```

## 🎯 Perfect For

- ✅ Development and testing
- ✅ Proof of concepts
- ✅ Learning and tutorials
- ✅ Quick demos
- ✅ Frontend integration testing

This simple backend gets you up and running immediately without any database setup!