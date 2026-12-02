
const mongoose = require("mongoose");

const securityEventSchema = new mongoose.Schema(
    {
        eventType: {
            type: String,
            required: true,
            enum: ["LOGIN_SUCCESS", "LOGIN_FAILED", "SUSPICIOUS_ACTIVITY"]
        },

        username: {
            type: String,
            required: true,
            trim: true
        },

        ipAddress: {
            type: String,
            required: true
        },

        status: {
            type: String,
            enum: ["SUCCESS", "FAILED", "WARNING"],
            required: true
        },

        description: {
            type: String,
            required: true
        },

        severity: {
            type: String,
            enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"],
            default: "LOW"
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("SecurityEvent", securityEventSchema);
