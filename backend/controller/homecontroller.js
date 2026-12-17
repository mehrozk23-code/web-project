
import Event from "../models/event.js";
import Festival from "../models/festival.js";

export const getHomeData = async (req, res) => {
  try {
    const festival = await Festival.findOne();

    if (!festival || !festival.isConfigured) {
      return res.status(404).json({
        message: "Festival has not been configured yet."
      });
    }

    const clock = festival.festivalClock;

    const publishedEventCount = await Event.countDocuments({
      isPublished: true
    });

    const upcomingDeadlines = await Event.find({
      isPublished: true,
      closingTime: { $gt: clock }
    })
      .sort({
        closingTime: 1,
        eventCode: -1
      })
      .limit(3)
      .select("eventCode title format fee closingTime openingTime");

    res.status(200).json({
      festival: {
        title: festival.title,
        firstDate: festival.firstDate,
        festivalClock: festival.festivalClock
      },
      publishedEventCount,
      upcomingDeadlines
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to load home page data.",
      error: error.message
    });
  }
};
