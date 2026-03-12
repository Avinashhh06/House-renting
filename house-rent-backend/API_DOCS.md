# 🏠 House Rent API — Documentation

Base URL: `http://localhost:5000/api`

---

## Authentication Routes (`/api/auth`)

| Method | Endpoint                      | Auth | Description             |
|--------|-------------------------------|------|-------------------------|
| POST   | `/auth/register`              | ❌   | Register new user       |
| POST   | `/auth/login`                 | ❌   | Login user              |
| GET    | `/auth/me`                    | ✅   | Get current user        |
| PUT    | `/auth/update-profile`        | ✅   | Update profile          |
| PUT    | `/auth/change-password`       | ✅   | Change password         |
| PUT    | `/auth/save-listing/:houseId` | ✅   | Toggle save a listing   |

### POST /auth/register
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secret123",
  "phone": "9876543210",
  "role": "owner"   // "tenant" | "owner"
}
```

### POST /auth/login
```json
{
  "email": "john@example.com",
  "password": "secret123"
}
```

---

## House Routes (`/api/houses`)

| Method | Endpoint                          | Auth  | Role  | Description           |
|--------|-----------------------------------|-------|-------|-----------------------|
| GET    | `/houses`                         | ❌    | —     | Get all houses        |
| GET    | `/houses/:id`                     | ❌    | —     | Get single house      |
| GET    | `/houses/my-listings`             | ✅    | owner | Owner dashboard       |
| POST   | `/houses`                         | ✅    | owner | Create listing        |
| PUT    | `/houses/:id`                     | ✅    | owner | Update listing        |
| DELETE | `/houses/:id`                     | ✅    | owner | Delete listing        |
| DELETE | `/houses/:id/images/:public_id`   | ✅    | owner | Delete one image      |

### GET /houses — Query Parameters
| Param     | Type   | Example                     |
|-----------|--------|-----------------------------|
| keyword   | string | `?keyword=2bhk+delhi`       |
| city      | string | `?city=mumbai`              |
| type      | string | `?type=apartment`           |
| furnished | string | `?furnished=furnished`      |
| minPrice  | number | `?minPrice=5000`            |
| maxPrice  | number | `?maxPrice=30000`           |
| bedrooms  | number | `?bedrooms=2`               |
| amenities | string | `?amenities=wifi,parking`   |
| sort      | string | `?sort=price_asc`           |
| page      | number | `?page=1`                   |
| limit     | number | `?limit=12`                 |

### POST /houses — Form Data (multipart/form-data)
```
title, description, price, type, bedrooms, bathrooms, area,
furnished, address, city, state, zipCode,
parking, wifi, ac, gym, pool, security, petFriendly, powerBackup,
images (up to 10 files)
```

---

## Standard Response Format

### Success
```json
{
  "success": true,
  "message": "...",
  "data": { ... }
}
```

### Error
```json
{
  "success": false,
  "message": "Error description",
  "stack": "..." // development only
}
```

---

## Authorization Header
```
Authorization: Bearer <your_jwt_token>
```
