
import Festival from "../models/festival.js";
import Event from "../models/event.js";

const PAKISTAN_OFFSET = 5 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

// Convert a date into Pakistan calendar date
const getPakistanDate = (date) => {
  return new Date(date.getTime() + PAKISTAN_OFFSET)
    .toISOString()
    .slice(0, 10);
};

// Check minute precision
const hasMinutePrecision = (date) => {
  return (
    date.getSeconds() === 0 &&
    date.getMilliseconds() === 0
  );
};

// Get festival end date
const getFestivalEnd = (firstDate) => {
  return new Date(firstDate.getTime() + 3 * DAY);
};

// Validate festival calendar
const validateFestivalCalendar = async (
  firstDate,
  festivalClock
) => {
  const firstDay = getPakistanDate(firstDate);

  const firstDayStart = new Date(
    `${firstDay}T00:00:00+05:00`
  );

  const festivalEnd = getFestivalEnd(firstDayStart);

  if (festivalClock < firstDayStart) {
    return "Festival clock cannot be before the first festival day.";
  }

  if (festivalClock >= festivalEnd) {
    return "Festival clock must remain within the three festival days.";
  }

  const events = await Event.find();

  for (const event of events) {
    const opening = new Date(event.openingTime);
    const closing = new Date(event.closingTime);

    if (
      opening < firstDayStart ||
      closing >= festivalEnd ||
      closing <= opening
    ) {
      return "Festival dates cannot be changed because an event falls outside the three festival days.";
    }
  }

  return null;
};

// Get festival details
export const getFestival = async (req, res) => {
  try {
    const festival = await Festival.findOne();

    if (!festival) {
      return res.status(404).json({
        message: "Festival has not been configured yet."
      });
    }

    res.status(200).json(festival);

  } catch (error) {
    res.status(500).json({
      message: "Failed to get festival details.",
      error: error.message
    });
  }
};

// Configure festival
export const configureFestival = async (req, res) => {
  try {
    const { title, firstDate, festivalClock } = req.body;

    if (!title?.trim() || !firstDate || !festivalClock) {
      return res.status(400).json({
        message: "Title, first date and festival clock are required."
      });
    }

    const parsedFirstDate = new Date(firstDate);
    const parsedClock = new Date(festivalClock);

    if (
      Number.isNaN(parsedFirstDate.getTime()) ||
      Number.isNaN(parsedClock.getTime())
    ) {
      return res.status(400).json({
        message: "Please provide valid dates."
      });
    }

    if (
      !hasMinutePrecision(parsedFirstDate) ||
      !hasMinutePrecision(parsedClock)
    ) {
      return res.status(400).json({
        message: "Dates and times must use minute precision."
      });
    }

    const festival = await Festival.findOne();

    if (festival?.datesLocked) {
      const existingDate = getPakistanDate(festival.firstDate);
      const requestedDate = getPakistanDate(parsedFirstDate);

      if (existingDate !== requestedDate) {
        return res.status(400).json({
          message: "Festival dates are locked after the first event publication."
        });
      }
    }

    if (festival && parsedClock < festival.festivalClock) {
      return res.status(400).json({
        message: "Festival clock cannot move backwards."
      });
    }

    const validationError = await validateFestivalCalendar(
      parsedFirstDate,
      parsedClock
    );

    if (validationError) {
      return res.status(400).json({
        message: validationError
      });
    }

    const updatedFestival = festival
      ? await Festival.findByIdAndUpdate(
          festival._id,
          {
            title: title.trim(),
            firstDate: parsedFirstDate,
            festivalClock: parsedClock,
            isConfigured: true,
            configuredBy: req.user._id
          },
          { new: true, runValidators: true }
        )
      : await Festival.create({
          title: title.trim(),
          firstDate: parsedFirstDate,
          festivalClock: parsedClock,
          isConfigured: true,
          configuredBy: req.user._id
        });

    res.status(200).json({
      message: "Festival configured successfully.",
      festival: updatedFestival
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to configure festival.",
      error: error.message
    });
  }
};

// Advance festival clock
export const advanceClock = async (req, res) => {
  try {
    const { newTime } = req.body;

    if (!newTime) {
      return res.status(400).json({
        message: "New festival time is required."
      });
    }

    const parsedTime = new Date(newTime);

    if (Number.isNaN(parsedTime.getTime())) {
      return res.status(400).json({
        message: "Please provide a valid date and time."
      });
    }

    if (!hasMinutePrecision(parsedTime)) {
      return res.status(400).json({
        message: "Festival clock must use minute precision."
      });
    }

    const festival = await Festival.findOne();

    if (!festival || !festival.isConfigured) {
      return res.status(400).json({
        message: "Configure the festival before advancing its clock."
      });
    }

    if (parsedTime <= festival.festivalClock) {
      return res.status(400).json({
        message: "New festival time must be later than the current time."
      });
    }

    const festivalEnd = getFestivalEnd(
      new Date(
        `${getPakistanDate(festival.firstDate)}T00:00:00+05:00`
      )
    );

    if (parsedTime >= festivalEnd) {
      return res.status(400).json({
        message: "Festival clock cannot go beyond the three festival days."
      });
    }

    festival.festivalClock = parsedTime;
    await festival.save();

    res.status(200).json({
      message: "Festival clock advanced successfully.",
      festivalClock: festival.festivalClock
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to advance festival clock.",
      error: error.message
    });
  }
};


