const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        const originalURI = process.env.MONGO_URI;

        const match = originalURI.match(
            /^mongodb\+srv:\/\/([^@]+)@([^/?]+)/
        );

        if (!match) {
            throw new Error("Invalid MongoDB connection string");
        }

        const credentials = match[1];

        const directURI =
    `mongodb://${credentials}@ac-yyt5xid-shard-00-00.4n4wfui.mongodb.net:27017/securewatch?tls=true&directConnection=true&authSource=admin`;

        await mongoose.connect(directURI);

        console.log("MongoDB Connected Successfully!");
        console.log("Database:", mongoose.connection.name);

    } catch (error) {
        console.error("MongoDB Connection Failed:", error.message);
        throw error;
    }
};

module.exports = connectDB;