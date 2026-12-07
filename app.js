
const express = require('express');
const mongoose = require('mongoose');
const axios = require('axios');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;


app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));


mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/medsync')
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB error:', err));

const medicationSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['tablet', 'capsule', 'liquid', 'injection', 'topical', 'other'], default: 'tablet' },
  dosage: { type: String, required: true },
  frequency: { type: String, required: true },
  stock: { type: Number, required: true },
  maxStock: { type: Number, required: true },
  color: { type: String, default: '#4A90D9' },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const appointmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  doctor: { type: String, required: true },
  location: { type: String, default: '' },
  date: { type: Date, required: true },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});


const profileSchema = new mongoose.Schema({
  name: { type: String, required: true },
  dob: { type: String },
  bloodType: { type: String },
  allergies: { type: String },
  conditions: { type: String },
  emergency: { type: String },
  phone: { type: String },
  updatedAt: { type: Date, default: Date.now }
});

const Medication = mongoose.model('Medication', medicationSchema);
const Appointment = mongoose.model('Appointment', appointmentSchema);
const Profile = mongoose.model('Profile', profileSchema);


function stockPct(med) {
  return Math.min(100, Math.round((med.stock / med.maxStock) * 100));
}

app.get('/', async (req, res) => {
  try {
    const meds = await Medication.find().sort({ createdAt: -1 });
    const appts = await Appointment.find({ date: { $gte: new Date() } }).sort({ date: 1 }).limit(3);


    const medsWithPct = meds.map(m => ({
      ...m.toObject(),
      pct: stockPct(m),
      lowStock: stockPct(m) < 25
    }));

    res.render('dashboard', { meds: medsWithPct, appts, message: req.query.msg || null });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});


app.post('/medications', async (req, res) => {
  try {
    const { name, type, dosage, frequency, stock, maxStock, color, notes } = req.body;
    await Medication.create({
      name, type, dosage, frequency,
      stock: Number(stock), maxStock: Number(maxStock), color, notes
    });
    res.redirect('/?msg=Medication+added+successfully');
  } catch (err) {
    console.error(err);
    res.redirect('/?msg=Error+adding+medication');
  }
});


app.post('/medications/:id/delete', async (req, res) => {
  try {
    await Medication.findByIdAndDelete(req.params.id);
    res.redirect('/?msg=Medication+removed');
  } catch (err) {
    res.redirect('/?msg=Error+removing+medication');
  }
});


app.get('/appointments', async (req, res) => {
  try {
    const upcoming = await Appointment.find({ date: { $gte: new Date() } }).sort({ date: 1 });
    const past = await Appointment.find({ date: { $lt: new Date() } }).sort({ date: -1 }).limit(5);
    res.render('appointments', { upcoming, past, message: req.query.msg || null });
  } catch (err) {
    res.status(500).send('Server error');
  }
});

app.post('/appointments', async (req, res) => {
  try {
    const { title, doctor, location, date, notes } = req.body;
    await Appointment.create({ title, doctor, location, date: new Date(date), notes });
    res.redirect('/appointments?msg=Appointment+added');
  } catch (err) {
    res.redirect('/appointments?msg=Error+adding+appointment');
  }
});


app.post('/appointments/:id/delete', async (req, res) => {
  try {
    await Appointment.findByIdAndDelete(req.params.id);
    res.redirect('/appointments?msg=Appointment+removed');
  } catch (err) {
    res.redirect('/appointments?msg=Error+removing+appointment');
  }
});

app.get('/fda', async (req, res) => {
  const query = req.query.q || '';
  let result = null;
  let error = null;

  if (query) {
    try {
      const url = `https://api.fda.gov/drug/label.json?search=openfda.brand_name:"${encodeURIComponent(query)}"&limit=1`;
      const response = await axios.get(url, { timeout: 8000 });
      const drug = response.data.results?.[0];

      if (drug) {
        result = {
          name: drug.openfda?.brand_name?.[0] || query,
          generic: drug.openfda?.generic_name?.[0] || 'N/A',
          manufacturer: drug.openfda?.manufacturer_name?.[0] || 'N/A',
          purpose: (drug.purpose || drug.indications_and_usage)?.[0] || 'Not available',
          dosage: drug.dosage_and_administration?.[0] || 'Not available',
          warnings: drug.warnings?.[0] || 'Not available',
          sideEffects: (drug.adverse_reactions || drug.side_effects)?.[0] || 'Not available',
          interactions: drug.drug_interactions?.[0] || 'Not available',
        };
      } else {
        error = 'No results found. Try a different medication name or brand name.';
      }
    } catch (e) {

      try {
        const url2 = `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(query)}"&limit=1`;
        const r2 = await axios.get(url2, { timeout: 8000 });
        const drug = r2.data.results?.[0];
        if (drug) {
          result = {
            name: drug.openfda?.brand_name?.[0] || query,
            generic: drug.openfda?.generic_name?.[0] || 'N/A',
            manufacturer: drug.openfda?.manufacturer_name?.[0] || 'N/A',
            purpose: (drug.purpose || drug.indications_and_usage)?.[0] || 'Not available',
            dosage: drug.dosage_and_administration?.[0] || 'Not available',
            warnings: drug.warnings?.[0] || 'Not available',
            sideEffects: (drug.adverse_reactions || drug.side_effects)?.[0] || 'Not available',
            interactions: drug.drug_interactions?.[0] || 'Not available',
          };
        } else {
          error = 'Medication not found in FDA database.';
        }
      } catch {
        error = 'FDA API unavailable. Please try again later.';
      }
    }
  }

  res.render('fda', { query, result, error });
});


app.get('/emergency/:id', async (req, res) => {
  try {
    const profile = await Profile.findById(req.params.id);
    if (!profile) return res.status(404).render('emergency', { profile: null, meds: [] });
    const meds = await Medication.find().select('name dosage frequency type');
    res.render('emergency', { profile, meds });
  } catch (err) {
    res.status(500).send('Error loading emergency profile');
  }
});


app.get('/profile', async (req, res) => {
  try {
    const profile = await Profile.findOne();
    res.render('profile', { profile, message: req.query.msg || null });
  } catch (err) {
    res.status(500).send('Server error');
  }
});

app.post('/profile', async (req, res) => {
  try {
    const { name, dob, bloodType, allergies, conditions, emergency, phone } = req.body;
    const data = { name, dob, bloodType, allergies, conditions, emergency, phone, updatedAt: new Date() };
    const existing = await Profile.findOne();
    if (existing) {
      await Profile.findByIdAndUpdate(existing._id, data);
    } else {
      await Profile.create(data);
    }
    res.redirect('/profile?msg=Profile+saved');
  } catch (err) {
    res.redirect('/profile?msg=Error+saving+profile');
  }
});


app.listen(PORT, () => {
  console.log(` MedSync running at http://localhost:${PORT}`);
});
