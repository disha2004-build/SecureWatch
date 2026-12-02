
const express = require("express");
const router = express.Router();
const { pool } = require("../config/mysql");

// GET ALL SECURITY EVENTS WITH SEARCH AND FILTERS
router.get("/", async (req, res) => {
  try {
    const { search = "", severity = "ALL", status = "ALL" } = req.query;

    let sql = "SELECT * FROM security_events WHERE 1=1";
    const values = [];

    if (search) {
      sql += ` AND (
        username LIKE ? OR
        ip_address LIKE ? OR
        event_type LIKE ? OR
        description LIKE ?
      )`;
      const term = `%${search}%`;
      values.push(term, term, term, term);
    }

    if (severity !== "ALL") {
      sql += " AND severity = ?";
      values.push(severity);
    }

    if (status !== "ALL") {
      sql += " AND status = ?";
      values.push(status);
    }

    sql += " ORDER BY created_at DESC LIMIT 500";

    const [events] = await pool.query(sql, values);

    res.json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not fetch events" });
  }
});


// POST A NEW SECURITY EVENT
router.post("/", async (req, res) => {
  try {
    const {
      eventType,
      username,
      ipAddress,
      status,
      description
    } = req.body;

    if (!eventType || !username || !ipAddress || !status) {
      return res.status(400).json({
        message: "Required event details are missing"
      });
    }

    let severity = "LOW";
    let detection = null;

    if (
      eventType === "LOGIN_FAILED" &&
      status === "FAILED"
    ) {
      const [previous] = await pool.query(
        `SELECT COUNT(*) AS total
         FROM security_events
         WHERE event_type = 'LOGIN_FAILED'
         AND status = 'FAILED'
         AND ip_address = ?
         AND username = ?
         AND created_at >= NOW() - INTERVAL 10 MINUTE`,
        [ipAddress, username]
      );

      const attempts = Number(previous[0].total) + 1;

      if (attempts >= 8) {
        severity = "CRITICAL";
      } else if (attempts >= 5) {
        severity = "HIGH";
      } else if (attempts >= 3) {
        severity = "MEDIUM";
      }

      detection = {
        attempts,
        severity,
        windowMinutes: 10
      };
    }

    const [result] = await pool.query(
      `INSERT INTO security_events
       (event_type, username, ip_address, status, description, severity)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        eventType,
        username,
        ipAddress,
        status,
        description || "",
        severity
      ]
    );

    res.status(201).json({
      success: true,
      message: "Security event recorded",
      id: result.insertId,
      severity,
      detection
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not record event" });
  }
});


// DASHBOARD STATISTICS
router.get("/stats", async (req, res) => {
  try {
    const [[totals]] = await pool.query(`
      SELECT
        COUNT(*) AS totalEvents,
        SUM(status = 'FAILED') AS failedEvents,
        SUM(status = 'SUCCESS') AS successfulEvents,
        SUM(status = 'BLOCKED') AS blockedEvents
      FROM security_events
    `);

    const [severityBreakdown] = await pool.query(`
      SELECT severity, COUNT(*) AS count
      FROM security_events
      GROUP BY severity
    `);

    const [statusBreakdown] = await pool.query(`
      SELECT status, COUNT(*) AS count
      FROM security_events
      GROUP BY status
    `);

const [dailyActivity] = await pool.query(`
  SELECT
    DATE_FORMAT(MIN(created_at), '%Y-%m-%d') AS day,
    COUNT(*) AS total,
    SUM(status = 'FAILED') AS failed
  FROM security_events
  WHERE created_at >= CURDATE() - INTERVAL 6 DAY
  GROUP BY DATE(created_at)
  ORDER BY DATE(created_at)
`);


    const [[alertCount]] = await pool.query(`
      SELECT COUNT(*) AS activeAlerts
      FROM (
        SELECT e.ip_address, e.username
        FROM security_events e
        LEFT JOIN alert_status a
          ON a.ip_address = e.ip_address
          AND a.username = e.username
        WHERE e.event_type = 'LOGIN_FAILED'
          AND e.status = 'FAILED'
          AND e.severity IN ('MEDIUM', 'HIGH', 'CRITICAL')
          AND e.created_at >= NOW() - INTERVAL 24 HOUR
          AND COALESCE(a.status, 'OPEN') <> 'RESOLVED'
        GROUP BY e.ip_address, e.username
      ) AS alert_groups
    `);

    res.json({
      success: true,
      totals: {
        ...totals,
        activeAlerts: alertCount.activeAlerts || 0
      },
      severityBreakdown,
      statusBreakdown,
      dailyActivity
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not fetch statistics" });
  }
});


// GET THREAT ALERTS
router.get("/alerts", async (req, res) => {
  try {
    const [alerts] = await pool.query(`
      SELECT
        e.ip_address,
        e.username,
        COUNT(*) AS failed_attempts,
        MAX(e.created_at) AS last_attempt,

        CASE MAX(
          CASE e.severity
            WHEN 'CRITICAL' THEN 4
            WHEN 'HIGH' THEN 3
            WHEN 'MEDIUM' THEN 2
            ELSE 1
          END
        )
          WHEN 4 THEN 'CRITICAL'
          WHEN 3 THEN 'HIGH'
          WHEN 2 THEN 'MEDIUM'
          ELSE 'LOW'
        END AS severity,

        COALESCE(a.status, 'OPEN') AS alert_status

      FROM security_events e

      LEFT JOIN alert_status a
        ON a.ip_address = e.ip_address
        AND a.username = e.username

      WHERE e.event_type = 'LOGIN_FAILED'
        AND e.status = 'FAILED'
        AND e.created_at >= NOW() - INTERVAL 24 HOUR

      GROUP BY e.ip_address, e.username, a.status

      HAVING MAX(
        CASE e.severity
          WHEN 'CRITICAL' THEN 4
          WHEN 'HIGH' THEN 3
          WHEN 'MEDIUM' THEN 2
          ELSE 1
        END
      ) >= 2

      ORDER BY last_attempt DESC
    `);

    res.json({
      success: true,
      count: alerts.length,
      alerts
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not fetch alerts" });
  }
});


// INVESTIGATE: GET ALL FAILED ATTEMPTS FOR AN IP AND USER
router.get("/alerts/:ip/:username/attempts", async (req, res) => {
  try {
    const { ip, username } = req.params;

    const [events] = await pool.query(`
      SELECT *
      FROM security_events
      WHERE ip_address = ?
        AND username = ?
        AND event_type = 'LOGIN_FAILED'
        AND status = 'FAILED'
      ORDER BY created_at DESC
      LIMIT 100
    `, [ip, username]);

    res.json({
      success: true,
      count: events.length,
      events
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not fetch investigation history" });
  }
});


// ACKNOWLEDGE, RESOLVE OR REOPEN AN ALERT
router.patch("/alerts/:ip/:username/status", async (req, res) => {
  try {
    const { ip, username } = req.params;
    const { status } = req.body;

    const allowedStatuses = [
      "OPEN",
      "ACKNOWLEDGED",
      "RESOLVED"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid alert status"
      });
    }

    await pool.query(`
      INSERT INTO alert_status
        (ip_address, username, status)
      VALUES (?, ?, ?)

      ON DUPLICATE KEY UPDATE
        status = VALUES(status),
        updated_at = CURRENT_TIMESTAMP
    `, [ip, username, status]);

    res.json({
      success: true,
      message: "Alert status updated",
      status
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not update alert" });
  }
});


// EXPORT SECURITY EVENTS AS CSV
router.get("/export", async (req, res) => {
  try {
    const [events] = await pool.query(`
      SELECT
        id,
        event_type,
        username,
        ip_address,
        status,
        severity,
        description,
        created_at
      FROM security_events
      ORDER BY created_at DESC
    `);

    const columns = [
      "id",
      "event_type",
      "username",
      "ip_address",
      "status",
      "severity",
      "description",
      "created_at"
    ];

    const escapeCSV = value =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csv = [
      columns.join(","),
      ...events.map(event =>
        columns.map(column => escapeCSV(event[column])).join(",")
      )
    ].join("\n");

    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=securewatch-events.csv"
    );

    res.send(csv);

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not export events" });
  }
});

module.exports = router;
