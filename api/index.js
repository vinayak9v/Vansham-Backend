require('dotenv').config();
const express = require('express');
const app = express();
const cors = require('cors');

const authRoutes = require('../routes/authRoutes');
const paymentRoutes = require('../routes/paymentRoutes');
const galleryRoutes = require('../routes/galleryRoutes');
const familyRoutes = require('../routes/familyRoutes');

const KulRatnaRoutes = require('../routes/KulRatnaRoutes');
const dnaRoutes = require('../routes/dnaRoutes');
const documentRoutes = require('../routes/documentRoutes');


// admin


const adminRoutes = require('../routes/admin/adminRoutes');

app.use(cors());
app.use(express.json()); 
app.use(express.urlencoded({ extended: true }));
app.use('/api/family', familyRoutes);
app.use('/api', KulRatnaRoutes);
app.use('/api/dna', dnaRoutes);




app.use('/api/auth', authRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api', galleryRoutes);


app.use('/api/dc', documentRoutes);



//  admin


app.use('/api/admin', adminRoutes);



app.get('/', (req, res) => {
  res.send('Server is working ✅');
});




const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
