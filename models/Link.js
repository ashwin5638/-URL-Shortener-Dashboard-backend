const mongoose = require("mongoose");

const linkSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
        },

        originalUrl: {
            type: String,
            required: true,
        },

        shortCode: {
            type: String,
            unique: true,
        },

        isActive: {
            type: Boolean,
            default: true,
        },

        isDeleted: {
            type: Boolean,
            default: false,
        },

        clickCount: {
            type: Number,
            default: 0,
        },

        expiresAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Link", linkSchema);
