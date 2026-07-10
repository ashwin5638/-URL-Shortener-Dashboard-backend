const Link = require("../models/Link");
const Click = require("../models/Click");
const generateCode = require("../utils/generateCode");

const URL_REGEX = /^(https?:\/\/)([\w-]+(\.[\w-]+)+)(\/[\w\-./?%&=]*)?$/i;
const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,30}$/;

const parseUA = (ua) => {
  if (!ua) return { browser: null, os: null, device: null };

  let browser = null;
  if (/Edg\//.test(ua)) browser = "Edge";
  else if (/OPR\//.test(ua) || /Opera/.test(ua)) browser = "Opera";
  else if (/Chrome/.test(ua)) browser = "Chrome";
  else if (/Firefox/.test(ua)) browser = "Firefox";
  else if (/Safari/.test(ua)) browser = "Safari";
  else browser = "Other";

  let os = null;
  if (/Windows/.test(ua)) os = "Windows";
  else if (/Mac OS/.test(ua)) os = "macOS";
  else if (/Linux/.test(ua)) os = "Linux";
  else if (/Android/.test(ua)) os = "Android";
  else if (/iPhone|iPad/.test(ua)) os = "iOS";
  else os = "Other";

  let device = "Desktop";
  if (/Mobile|Android|iPhone|iPad/.test(ua)) device = "Mobile";
  else if (/Tablet|iPad/.test(ua)) device = "Tablet";

  return { browser, os, device };
};

// Create Short URL
const createLink = async (req, res) => {
  try {
    const { title, originalUrl, customAlias, expiresAt } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title is required",
      });
    }

    if (!originalUrl || !originalUrl.trim()) {
      return res.status(400).json({
        success: false,
        message: "Original URL is required",
      });
    }

    if (!URL_REGEX.test(originalUrl.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid URL (e.g. https://example.com)",
      });
    }

    if (customAlias && customAlias.trim()) {
      if (!ALIAS_REGEX.test(customAlias.trim())) {
        return res.status(400).json({
          success: false,
          message: "Alias must be 3-30 characters and contain only letters, numbers, hyphens, or underscores",
        });
      }
    }

    let shortCode = customAlias && customAlias.trim() ? customAlias.trim() : generateCode();

    if (customAlias && customAlias.trim()) {
      const existing = await Link.findOne({ shortCode, isDeleted: false });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: "This alias is already taken",
        });
      }
    } else {
      while (await Link.findOne({ shortCode })) {
        shortCode = generateCode();
      }
    }

    let parsedExpiry = null;
    if (expiresAt) {
      parsedExpiry = new Date(expiresAt);
      if (isNaN(parsedExpiry.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid expiry date format",
        });
      }
      if (parsedExpiry <= new Date()) {
        return res.status(400).json({
          success: false,
          message: "Expiry date must be in the future",
        });
      }
    }

    const link = await Link.create({
      title: title.trim(),
      originalUrl: originalUrl.trim(),
      shortCode,
      expiresAt: parsedExpiry,
    });

    res.status(201).json({
      success: true,
      data: link,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update Short URL
const updateLink = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, originalUrl, customAlias, expiresAt } = req.body;

    const link = await Link.findOne({ _id: id, isDeleted: false });

    if (!link) {
      return res.status(404).json({
        success: false,
        message: "Link not found",
      });
    }

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Title cannot be empty",
        });
      }
      link.title = title.trim();
    }

    if (originalUrl !== undefined) {
      if (!originalUrl.trim()) {
        return res.status(400).json({
          success: false,
          message: "Original URL cannot be empty",
        });
      }
      if (!URL_REGEX.test(originalUrl.trim())) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid URL (e.g. https://example.com)",
        });
      }
      link.originalUrl = originalUrl.trim();
    }

    if (customAlias !== undefined) {
      if (customAlias && customAlias.trim()) {
        if (!ALIAS_REGEX.test(customAlias.trim())) {
          return res.status(400).json({
            success: false,
            message: "Alias must be 3-30 characters and contain only letters, numbers, hyphens, or underscores",
          });
        }
        if (customAlias.trim() !== link.shortCode) {
          const existing = await Link.findOne({ shortCode: customAlias.trim(), isDeleted: false });
          if (existing) {
            return res.status(400).json({
              success: false,
              message: "This alias is already taken",
            });
          }
          link.shortCode = customAlias.trim();
        }
      }
    }

    if (expiresAt !== undefined) {
      if (expiresAt === null || expiresAt === "") {
        link.expiresAt = null;
      } else {
        const parsedExpiry = new Date(expiresAt);
        if (isNaN(parsedExpiry.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid expiry date format",
          });
        }
        link.expiresAt = parsedExpiry;
      }
    }

    await link.save();

    res.json({
      success: true,
      data: link,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Single Link by ID
const getLink = async (req, res) => {
  try {
    const link = await Link.findOne({ _id: req.params.id, isDeleted: false });

    if (!link) {
      return res.status(404).json({
        success: false,
        message: "Link not found",
      });
    }

    res.json({
      success: true,
      data: link,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Link Analytics
const getLinkAnalytics = async (req, res) => {
  try {
    const link = await Link.findOne({ _id: req.params.id, isDeleted: false });

    if (!link) {
      return res.status(404).json({
        success: false,
        message: "Link not found",
      });
    }

    const clicks = await Click.find({ linkId: link._id }).sort({ createdAt: -1 }).limit(500);

    const clicksByDate = await Click.aggregate([
      { $match: { linkId: link._id } },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 90 },
    ]);

    const clicksByCountry = await Click.aggregate([
      { $match: { linkId: link._id } },
      {
        $group: {
          _id: { $ifNull: ["$country", "Unknown"] },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    const clicksByBrowser = await Click.aggregate([
      { $match: { linkId: link._id } },
      {
        $group: {
          _id: { $ifNull: ["$browser", "Unknown"] },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    const clicksByDevice = await Click.aggregate([
      { $match: { linkId: link._id } },
      {
        $group: {
          _id: { $ifNull: ["$device", "Unknown"] },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    const clicksByReferrer = await Click.aggregate([
      { $match: { linkId: link._id } },
      {
        $group: {
          _id: { $ifNull: ["$referrer", "Direct"] },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    res.json({
      success: true,
      data: {
        link,
        analytics: {
          totalClicks: link.clickCount,
          clicks,
          clicksByDate: clicksByDate.map((c) => ({ createdAt: c._id, _count: c.count })),
          clicksByCountry: clicksByCountry.map((c) => ({ country: c._id, _count: c.count })),
          clicksByBrowser: clicksByBrowser.map((c) => ({ browser: c._id, _count: c.count })),
          clicksByDevice: clicksByDevice.map((c) => ({ device: c._id, _count: c.count })),
          clicksByReferrer: clicksByReferrer.map((c) => ({ referrer: c._id, _count: c.count })),
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// AI Generate Suggestion (stub)
const generateSuggestion = async (req, res) => {
  try {
    const { title, url } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        message: "URL is required",
      });
    }

    const suggestion = title
      ? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
      : url
          .replace(/^https?:\/\//, "")
          .split("/")[0]
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 20);

    res.json({
      success: true,
      data: suggestion || null,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get All Links (with pagination and search)
const getLinks = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;
    const search = req.query.search ? req.query.search.trim() : "";

    const filter = { isDeleted: false };

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { originalUrl: { $regex: search, $options: "i" } },
        { shortCode: { $regex: search, $options: "i" } },
      ];
    }

    const [links, total] = await Promise.all([
      Link.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Link.countDocuments(filter),
    ]);

    res.json({
      success: true,
      count: links.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: links,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Redirect
const redirectLink = async (req, res) => {
  try {
    const { shortCode } = req.params;

    const link = await Link.findOne({
      shortCode,
      isDeleted: false,
      isActive: true,
    });

    if (!link) {
      return res.status(404).json({
        success: false,
        message: "Short URL not found",
      });
    }

    if (link.expiresAt && new Date() > link.expiresAt) {
      return res.status(410).json({
        success: false,
        message: "This link has expired",
      });
    }

    link.clickCount += 1;
    await link.save();

    const ua = req.headers["user-agent"] || "";
    const { browser, os, device } = parseUA(ua);
    const referrer = req.headers["referer"] || req.headers["referrer"] || null;

    Click.create({
      linkId: link._id,
      browser,
      os,
      device,
      referrer,
      country: null,
    }).catch(() => {});

    res.redirect(link.originalUrl);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Enable / Disable
const toggleStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const link = await Link.findOne({ _id: id, isDeleted: false });

    if (!link) {
      return res.status(404).json({
        success: false,
        message: "Link not found",
      });
    }

    link.isActive = !link.isActive;

    await link.save();

    res.json({
      success: true,
      data: link,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Soft Delete
const deleteLink = async (req, res) => {
  try {
    const { id } = req.params;

    const link = await Link.findOne({ _id: id, isDeleted: false });

    if (!link) {
      return res.status(404).json({
        success: false,
        message: "Link not found",
      });
    }

    link.isDeleted = true;

    await link.save();

    res.json({
      success: true,
      message: "Link deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createLink,
  updateLink,
  getLinks,
  getLink,
  getLinkAnalytics,
  redirectLink,
  toggleStatus,
  deleteLink,
  generateSuggestion,
};
