
import Event from "../models/event.js";
import Festival from "../models/festival.js";
import Registration from "../models/Registration.js";

// Register participant for an event
export const registerForEvent = async (req, res) => {
  try {
    const { eventId, teamName } = req.body;

    if (!eventId) {
      return res.status(400).json({
        message: "Event ID is required."
      });
    }

    const event = await Event.findById(eventId);

    if (!event || !event.isPublished) {
      return res.status(404).json({
        message: "Published event not found."
      });
    }

    const festival = await Festival.findOne();

    if (!festival || !festival.isConfigured) {
      return res.status(400).json({
        message: "Festival is not configured."
      });
    }

    const clock = festival.festivalClock;

    if (clock < event.openingTime || clock >= event.closingTime) {
      return res.status(400).json({
        message: "Registration is not currently open for this event."
      });
    }

    if (event.format === "Competition" && !teamName?.trim()) {
      return res.status(400).json({
        message: "Team name is required for competition registration."
      });
    }

    const existingRegistration = await Registration.findOne({
      participant: req.user._id,
      event: event._id
    });

    if (existingRegistration) {
      return res.status(400).json({
        message: "You are already registered for this event."
      });
    }

    const registrationCount = await Registration.countDocuments({
      event: event._id
    });

    if (registrationCount >= event.capacity) {
      return res.status(400).json({
        message: "Event capacity is full."
      });
    }

    const registration = await Registration.create({
      participant: req.user._id,
      event: event._id,
      registrationType: event.format,
      ...(event.format === "Competition"
        ? { teamName: teamName.trim() }
        : {})
    });

    res.status(201).json({
      message: "Registration successful.",
      registration
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        message: "You are already registered for this event."
      });
    }

    res.status(500).json({
      message: "Registration failed.",
      error: error.message
    });
  }
};

// Get participant's registrations
export const getMyRegistrations = async (req, res) => {
  try {
    const registrations = await Registration.find({
      participant: req.user._id
    })
      .populate("event", "eventCode title format fee openingTime closingTime")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: registrations.length,
      registrations
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get registrations.",
      error: error.message
    });
  }
};
