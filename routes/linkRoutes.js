const express = require("express");

const {
    createLink,
    updateLink,
    getLinks,
    getLink,
    getLinkAnalytics,
    deleteLink,
    toggleStatus,
    generateSuggestion,
} = require("../controllers/linkController");

const router = express.Router();

router.post("/generate-suggestion", generateSuggestion);

router.post("/", createLink);

router.get("/", getLinks);

router.get("/:id/analytics", getLinkAnalytics);

router.get("/:id", getLink);

router.put("/:id", updateLink);

router.patch("/:id/status", toggleStatus);

router.delete("/:id", deleteLink);

module.exports = router;
