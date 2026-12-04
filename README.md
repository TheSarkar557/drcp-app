# DRCP – Disaster Relief Coordination Platform

A web app for reporting disasters, requesting help, donating to campaigns,
volunteering and coordinating relief. Built with Node.js, Express and MySQL.

## Requirements
- Node.js (LTS)
- XAMPP (MySQL and phpMyAdmin)

## Setup
1. Start **MySQL** in the XAMPP Control Panel (and Apache for phpMyAdmin).
2. Open http://localhost/phpmyadmin, create a database named `drcp`,
   click **Import** and choose `drcp.sql`.
3. In the project folder, run:
   ```
   npm install
   ```
4. Create a `.env` file with:
   ```
   PORT=3000
   DB_HOST=127.0.0.1
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=drcp
   JWT_SECRET=put_a_long_random_text_here
   ```
5. Start the server:
   ```
   npm run dev
   ```
6. Open http://localhost:3000 (health check: http://localhost:3000/api/health).

## Staff accounts
Public sign-up creates citizen, volunteer and donor accounts only.
To make a staff account, register normally, then change its `role` in the
`users` table to `Relief coordinator` or `Administrator` and log in again.

## Features
- Report a disaster, request help, donate to campaigns
- Volunteer profile and activity sign-up
- Track reports and requests, alerts
- Login with hashed passwords and JWT
- Staff-only status changes, alerts and user suspension (checked on the server)