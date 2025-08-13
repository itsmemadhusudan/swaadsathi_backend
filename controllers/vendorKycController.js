// controllers/vendorKycController.js
import path from 'path';
import VendorKyc from '../models/VendorKyc.js';

const absUrl = (req, relPath) => {
  if (!relPath) return null;
  const clean = String(relPath).replace(/^\/+/, '').replace(/\\/g, '/');
  return `${req.protocol}://${req.get('host')}/${clean}`;
};

export const submitVendorKyc = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const {
      fullName,
      dob, // yyyy-mm-dd
      motherName,
      fatherName,
      citizenshipNo,
      email,
      province,
      district,
      municipality,
      area,
    } = req.body;

    // validate required fields
    const required = { fullName, dob, motherName, fatherName, citizenshipNo, email, province, district, municipality, area };
    for (const [k, v] of Object.entries(required)) {
      if (!v || String(v).trim() === '') {
        return res.status(400).json({ message: `Field "${k}" is required` });
      }
    }

    // Multer files: we used upload.fields([...]) so expect req.files.photo & req.files.citizenship
    const photoFile = Array.isArray(req.files?.photo) ? req.files.photo[0] : null;
    const citFile   = Array.isArray(req.files?.citizenship) ? req.files.citizenship[0] : null;

    if (!photoFile || !citFile) {
      return res.status(400).json({ message: 'Both photo and citizenship images are required' });
    }

    const photoPath = path.posix.join('uploads', path.basename(photoFile.filename || photoFile.path));
    const citPath   = path.posix.join('uploads', path.basename(citFile.filename || citFile.path));

    // Upsert (one record per vendor)
    const doc = await VendorKyc.findOneAndUpdate(
      { userId },
      {
        userId,
        fullName: String(fullName).trim(),
        dob: new Date(dob),
        motherName: String(motherName).trim(),
        fatherName: String(fatherName).trim(),
        citizenshipNo: String(citizenshipNo).trim(),
        email: String(email).trim().toLowerCase(),
        address: { province, district, municipality, area },
        photo: photoPath,
        citizenshipImage: citPath,
        status: 'pending',
        reviewedAt: null,
        reviewerId: null,
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return res.status(201).json({
      message: 'KYC submitted',
      kyc: {
        ...doc.toObject(),
        photo: absUrl(req, doc.photo),
        citizenshipImage: absUrl(req, doc.citizenshipImage),
      },
    });
  } catch (err) {
    console.error('❌ submitVendorKyc:', err);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
};

export const getMyKyc = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const doc = await VendorKyc.findOne({ userId });
    if (!doc) return res.status(404).json({ message: 'No KYC found' });
    res.json(doc);
  } catch (err) {
    console.error('❌ getMyKyc:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};
