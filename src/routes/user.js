const express = require('express');

const { pool } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { formatDateTime } = require('../utils/formatDateTime');

const router = express.Router();

router.get(
  '/serials/:serial_number',
  asyncHandler(async (req, res) => {
    const serialNumber = req.params.serial_number;
    if (!serialNumber) {
      res.json({ authenticity: false, serial_number: serialNumber || null });
      return;
    }

    const [rows] = await pool.query(
      'SELECT serial_number, activation_time, status, holder_name FROM serial_numbers WHERE serial_number = ? LIMIT 1',
      [serialNumber],
    );

    if (rows.length === 0) {
      res.json({ authenticity: false, serial_number: serialNumber });
      return;
    }

    const row = rows[0];
    res.json({
      authenticity: true,
      serial: {
        serial_number: row.serial_number,
        activation_time: formatDateTime(row.activation_time),
        status: row.status,
        holder_name: row.holder_name,
      },
    });
  }),
);

module.exports = router;

