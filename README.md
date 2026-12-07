# MedSync

MedSync is a medication and health management web app built with Node.js, Express, MongoDB, and EJS.

## Features

- Track medications, dosage, frequency, and remaining stock
- Add and review upcoming and past appointments
- Save a health profile with emergency contact information
- View an emergency profile with current medications
- Search FDA drug-label information by brand or generic name using the openFDA API

## Requirements

- Node.js and npm
- MongoDB running locally, or a MongoDB connection URI

## Getting started

1. Install dependencies:

   ```sh
   npm install
   ```

2. Optionally create a `.env` file in the project root to configure the server and database:

   ```env
   PORT=3000
   MONGO_URI=mongodb://127.0.0.1:27017/medsync
   ```

   These are the defaults if the variables are not set. Keep `.env` private; it is excluded from Git.

3. Start the app:

   ```sh
   npm start
   ```

   Open [http://localhost:3000](http://localhost:3000). For development with automatic restarts, run `npm run dev`.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Medication dashboard |
| `/appointments` | Manage appointments |
| `/profile` | View and update the health profile |
| `/emergency/:id` | View an emergency profile |
| `/fda` | Search FDA drug-label information |

## Privacy and medical information

This app does not implement user authentication or access controls. Do not expose it publicly or enter real personal health information unless you have added appropriate security and privacy protections. FDA label information is provided for reference only and is not a substitute for advice from a qualified healthcare professional.
