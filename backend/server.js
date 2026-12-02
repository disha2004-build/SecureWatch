
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const securityRoutes = require("./routes/SecurityRoutes");

const { connectMySQL } = require("./config/mysql");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/security-events", securityRoutes);

// Test API
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Welcome to SecureWatch API",
        status: "Server is running",
        database: "Connected"
    });
});

// Start server after database connection
const startServer = async () => {
    try {
        await connectMySQL();
        const PORT = process.env.PORT || 5000;

        app.listen(PORT, () => {
            console.log(`SecureWatch running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
