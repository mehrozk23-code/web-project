
import Event from "../models/event.js";
import Festival from "../models/festival.js";

const DAY = 24 * 60 * 60 * 1000;
const PAKISTAN_OFFSET = 5 * 60 * 60 * 1000;

const hasMinutePrecision = (date) => {
  return date.getSeconds() === 0 && date.getMilliseconds() === 0;
};

// Get event state
const getEventState = (event, festivalClock) => {
  if (festivalClock < event.openingTime) return "Upcoming";
  if (festivalClock < event.closingTime) return "Open";
  return "Closed";
};

// Get festival boundaries
const getFestivalBoundaries = (festival) => {
  const pakistanDate = new Date(
    festival.firstDate.getTime() + PAKISTAN_OFFSET
  ).toISOString().slice(0, 10);

  const start = new Date(`${pakistanDate}T00:00:00+05:00`);
  const end = new Date(start.getTime() + 3 * DAY);

  return { start, end };
};

// Validate event dates
const validateEventDates = (openingTime, closingTime, festival) => {
  const opening = new Date(openingTime);
  const closing = new Date(closingTime);

  if (
    Number.isNaN(opening.getTime()) ||
    Number.isNaN(closing.getTime())
  ) {
    return "Invalid event date or time.";
  }

  if (closing <= opening) {
    return "Closing time must be after opening time.";
  }

  const { start, end } = getFestivalBoundaries(festival);

  if (opening < start || closing >= end) {
    return "Event must be scheduled within the three festival days.";
  }

  return null;
};

// Check workshop overlap limit
const validateWorkshopLimit = async (
  organizerId,
  openingTime,
  closingTime,
  excludeEventId = null
) => {
  const filter = {
    organizer: organizerId,
    format: "Workshop",
    isPublished: true
  };

  if (excludeEventId) {
    filter._id = { $ne: excludeEventId };
  }

  const workshops = await Event.find(filter);

  const boundaries = [
    {
      start: new Date(openingTime),
      end: new Date(closingTime)
    },
    ...workshops.map((event) => ({
      start: event.openingTime,
      end: event.closingTime
    }))
  ];

  const points = [];

  boundaries.forEach((window) => {
    points.push({ time: window.start, type: 1 });
    points.push({ time: window.end, type: -1 });
  });

  points.sort((a, b) => {
    if (a.time.getTime() !== b.time.getTime()) {
      return a.time - b.time;
    }

    return a.type - b.type;
  });

  let active = 0;

  for (const point of points) {
    active += point.type;

    if (active > 2) {
      return "An organizer can have only two overlapping published workshops.";
    }
  }

  return null;
};

// Create event
export const createEvent = async (req, res) => {
  try {
    const {
      eventCode,
      title,
      description,
      format,
      capacity,
      fee,
      openingTime,
      closingTime
    } = req.body;

    if (
      !eventCode ||
      !title?.trim() ||
      !description?.trim() ||
      !format ||
      capacity === undefined ||
      fee === undefined ||
      !openingTime ||
      !closingTime
    ) {
      return res.status(400).json({
        message: "All event fields are required."
      });
    }

    const code = eventCode.trim().toUpperCase();

    if (!/^[A-Z0-9]+$/.test(code)) {
      return res.status(400).json({
        message: "Event code must contain only English letters and numbers."
      });
    }

    if (!["Workshop", "Competition"].includes(format)) {
      return res.status(400).json({
        message: "Invalid event format."
      });
    }

    if (
      !Number.isInteger(Number(capacity)) ||
      Number(capacity) < 1 ||
      Number(capacity) > 22
    ) {
      return res.status(400).json({
        message: "Capacity must be a whole number from 1 to 22."
      });
    }

    if (
      !Number.isInteger(Number(fee)) ||
      Number(fee) < 0 ||
      Number(fee) > 5000
    ) {
      return res.status(400).json({
        message: "Fee must be a whole number from PKR 0 to 5000."
      });
    }

    const festival = await Festival.findOne();

    if (!festival || !festival.isConfigured) {
      return res.status(400).json({
        message: "Festival must be configured first."
      });
    }

    const dateError = validateEventDates(
      openingTime,
      closingTime,
      festival
    );

    if (dateError) {
      return res.status(400).json({ message: dateError });
    }

    if (
      !hasMinutePrecision(new Date(openingTime)) ||
      !hasMinutePrecision(new Date(closingTime))
    ) {
      return res.status(400).json({
        message: "Event times must use minute precision."
      });
    }

    const event = await Event.create({
      eventCode: code,
      title: title.trim(),
      description: description.trim(),
      format,
      capacity,
      fee,
      openingTime,
      closingTime,
      organizer: req.user._id,
      isPublished: false
    });

    res.status(201).json({
      message: "Event created successfully.",
      event
    });
  } catch (error) {
    res.status(400).json({
      message: "Failed to create event.",
      error: error.message
    });
  }
};

// Get events with search, filters, sorting and pagination
export const getEvents = async (req, res) => {
  try {
    const festival = await Festival.findOne();

    if (!festival || !festival.isConfigured) {
      return res.status(400).json({
        message: "Festival is not configured."
      });
    }

    const {
      search = "",
      format,
      state,
      sortBy,
      order = "asc",
      page = 1
    } = req.query;

    const pageNumber = Number(page);

    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      return res.status(400).json({
        message: "Invalid page number."
      });
    }

    if (
      format &&
      !["Workshop", "Competition"].includes(format)
    ) {
      return res.status(400).json({
        message: "Invalid event format."
      });
    }

    if (
      state &&
      !["Open", "Closed", "Upcoming"].includes(state)
    ) {
      return res.status(400).json({
        message: "Invalid event state."
      });
    }

    if (
      sortBy &&
      !["fee", "closingTime"].includes(sortBy)
    ) {
      return res.status(400).json({
        message: "Invalid sorting option."
      });
    }

    if (!["asc", "desc"].includes(order)) {
      return res.status(400).json({
        message: "Invalid sorting order."
      });
    }

    const filter = { isPublished: true };

    if (format) filter.format = format;

    const events = await Event.find(filter)
      .populate("organizer", "name");

    let result = events.map((event) => ({
      ...event.toObject(),
      state: getEventState(event, festival.festivalClock)
    }));

    const searchText = search.trim().toLowerCase();

    if (searchText) {
      result = result.filter((event) =>
        event.title.toLowerCase().includes(searchText)
      );
    }

    if (state) {
      result = result.filter((event) => event.state === state);
    }

    if (!sortBy) {
      const stateOrder = {
        Open: 1,
        Closed: 2,
        Upcoming: 3
      };

      result.sort((a, b) => {
        if (stateOrder[a.state] !== stateOrder[b.state]) {
          return stateOrder[a.state] - stateOrder[b.state];
        }

        const difference =
          new Date(a.closingTime) - new Date(b.closingTime);

        return difference || b.eventCode.localeCompare(a.eventCode);
      });
    } else {
      result.sort((a, b) => {
        const difference =
          sortBy === "fee"
            ? a.fee - b.fee
            : new Date(a.closingTime) - new Date(b.closingTime);

        if (difference !== 0) {
          return order === "asc" ? difference : -difference;
        }

        return b.eventCode.localeCompare(a.eventCode);
      });
    }

    const totalResults = result.length;
    const totalPages = Math.ceil(totalResults / 6);
    const startIndex = (pageNumber - 1) * 6;

    res.status(200).json({
      totalResults,
      currentPage: pageNumber,
      totalPages,
      events: result.slice(startIndex, startIndex + 6)
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get events.",
      error: error.message
    });
  }
};

// Get event by code
export const getEventByCode = async (req, res) => {
  try {
    const festival = await Festival.findOne();

    if (!festival || !festival.isConfigured) {
      return res.status(400).json({
        message: "Festival is not configured."
      });
    }

    const event = await Event.findOne({
      eventCode: req.params.code.toUpperCase(),
      isPublished: true
    }).populate("organizer", "name");

    if (!event) {
      return res.status(404).json({
        message: "Event not found."
      });
    }

    res.status(200).json({
      event,
      state: getEventState(event, festival.festivalClock)
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get event details.",
      error: error.message
    });
  }
};

// Get organizer's events
export const getMyEvents = async (req, res) => {
  try {
    const festival = await Festival.findOne();

    if (!festival || !festival.isConfigured) {
      return res.status(400).json({
        message: "Festival is not configured."
      });
    }

    const filter = {
      organizer: req.user._id
    };

    if (req.query.search?.trim()) {
      const search = req.query.search.trim();
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { eventCode: { $regex: search, $options: "i" } }
      ];
    }

    const events = await Event.find(filter);

    const result = events.map((event) => ({
      ...event.toObject(),
      state: event.isPublished
        ? getEventState(event, festival.festivalClock)
        : "Draft"
    }));

    res.status(200).json({
      count: result.length,
      events: result
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get your events.",
      error: error.message
    });
  }
};

// Get all events for the administrator, including drafts
export const getAllEventsForAdmin = async (req, res) => {
  try {
    const festival = await Festival.findOne();

    const events = await Event.find()
      .populate("organizer", "name email");

    const result = events.map((event) => ({
      ...event.toObject(),
      state: event.isPublished && festival?.isConfigured
        ? getEventState(event, festival.festivalClock)
        : "Draft"
    }));

    res.status(200).json({
      count: result.length,
      events: result
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to get all events.",
      error: error.message
    });
  }
};

// Update event
export const updateEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        message: "Event not found."
      });
    }

    if (event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You can only edit your own events."
      });
    }

    const festival = await Festival.findOne();

    if (!festival || !festival.isConfigured) {
      return res.status(400).json({
        message: "Festival is not configured."
      });
    }

    const allowedFields =
      event.isPublished &&
      festival.festivalClock >= event.openingTime
        ? ["title", "description"]
        : [
            "title",
            "description",
            "format",
            "capacity",
            "fee",
            "openingTime",
            "closingTime"
          ];

    const updatedValues = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updatedValues[field] = req.body[field];
      }
    });

    const openingTime =
      updatedValues.openingTime || event.openingTime;

    const closingTime =
      updatedValues.closingTime || event.closingTime;

    const dateError = validateEventDates(
      openingTime,
      closingTime,
      festival
    );

    if (dateError) {
      return res.status(400).json({ message: dateError });
    }

    if (
      !hasMinutePrecision(new Date(openingTime)) ||
      !hasMinutePrecision(new Date(closingTime))
    ) {
      return res.status(400).json({
        message: "Event times must use minute precision."
      });
    }

    if (
      updatedValues.format &&
      !["Workshop", "Competition"].includes(updatedValues.format)
    ) {
      return res.status(400).json({
        message: "Invalid event format."
      });
    }

    if (
      updatedValues.capacity !== undefined &&
      (!Number.isInteger(Number(updatedValues.capacity)) ||
        Number(updatedValues.capacity) < 1 ||
        Number(updatedValues.capacity) > 22)
    ) {
      return res.status(400).json({
        message: "Capacity must be a whole number from 1 to 22."
      });
    }

    if (
      updatedValues.fee !== undefined &&
      (!Number.isInteger(Number(updatedValues.fee)) ||
        Number(updatedValues.fee) < 0 ||
        Number(updatedValues.fee) > 5000)
    ) {
      return res.status(400).json({
        message: "Fee must be a whole number from PKR 0 to 5000."
      });
    }

    const candidateFormat = updatedValues.format || event.format;

    if (event.isPublished && candidateFormat === "Workshop") {
      const overlapError = await validateWorkshopLimit(
        event.organizer,
        openingTime,
        closingTime,
        event._id
      );

      if (overlapError) {
        return res.status(400).json({ message: overlapError });
      }
    }

    Object.assign(event, updatedValues);

    await event.save();

    res.status(200).json({
      message: "Event updated successfully.",
      event
    });
  } catch (error) {
    res.status(400).json({
      message: "Failed to update event.",
      error: error.message
    });
  }
};

// Publish event
export const publishEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        message: "Event not found."
      });
    }

    if (event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You can only publish your own events."
      });
    }

    const festival = await Festival.findOne();

    if (!festival || !festival.isConfigured) {
      return res.status(400).json({
        message: "Festival is not configured."
      });
    }

    if (event.isPublished) {
      return res.status(400).json({
        message: "Event is already published."
      });
    }

    if (festival.festivalClock >= event.openingTime) {
      return res.status(400).json({
        message: "Event cannot be published after opening time."
      });
    }

    const dateError = validateEventDates(
      event.openingTime,
      event.closingTime,
      festival
    );

    if (dateError) {
      return res.status(400).json({ message: dateError });
    }

    if (
      !hasMinutePrecision(new Date(event.openingTime)) ||
      !hasMinutePrecision(new Date(event.closingTime))
    ) {
      return res.status(400).json({
        message: "Event times must use minute precision."
      });
    }

    if (event.format === "Workshop") {
      const overlapError = await validateWorkshopLimit(
        event.organizer,
        event.openingTime,
        event.closingTime
      );

      if (overlapError) {
        return res.status(400).json({
          message: overlapError
        });
      }
    }

    event.isPublished = true;
    await event.save();

    if (!festival.datesLocked) {
      festival.datesLocked = true;
      await festival.save();
    }

    res.status(200).json({
      message: "Event published successfully.",
      event
    });
  } catch (error) {
    res.status(400).json({
      message: "Failed to publish event.",
      error: error.message
    });
  }
};

// Unpublish event
export const unpublishEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        message: "Event not found."
      });
    }

    if (event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You can only unpublish your own events."
      });
    }

    const festival = await Festival.findOne();

    if (!festival || !festival.isConfigured) {
      return res.status(400).json({
        message: "Festival is not configured."
      });
    }

    if (!event.isPublished) {
      return res.status(400).json({
        message: "Event is already unpublished."
      });
    }

    if (festival.festivalClock >= event.openingTime) {
      return res.status(400).json({
        message: "Event cannot be unpublished after opening time."
      });
    }

    event.isPublished = false;
    await event.save();

    res.status(200).json({
      message: "Event unpublished successfully.",
      event
    });
  } catch (error) {
    res.status(400).json({
      message: "Failed to unpublish event.",
      error: error.message
    });
  }
};
