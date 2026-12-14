const express = require('express');
const router = express.Router();
const prisma = require('../config/database');

router.get('/districts', async (req, res, next) => {
  try {
    const districts = await prisma.district.findMany({
      orderBy: { name: 'asc' },
    });
    res.json({ success: true, data: districts });
  } catch (err) {
    next(err);
  }
});

router.get('/districts/:id/taluks', async (req, res, next) => {
  try {
    const taluks = await prisma.taluk.findMany({
      where: { districtId: Number(req.params.id) },
      orderBy: { name: 'asc' },
    });
    res.json({ success: true, data: taluks });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
