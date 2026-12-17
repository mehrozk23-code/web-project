
import User from "../models/users.js";

// Get Logged-in User Profile
export const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found."
      });
    }

    res.status(200).json(user);

  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch profile.",
      error: error.message
    });
  }
};

// Update Participant Profile
export const updateMyProfile = async (req, res) => {
  try {
    const { name, university } = req.body;

    const updates = {};

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          message: "Name cannot be empty."
        });
      }
      updates.name = name.trim();
    }

    if (university !== undefined) {
      if (!university.trim()) {
        return res.status(400).json({
          message: "University cannot be empty."
        });
      }
      updates.university = university.trim();
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    res.status(200).json({
      message: "Profile updated successfully.",
      user
    });

  } catch (error) {
    res.status(500).json({
      message: "Profile update failed.",
      error: error.message
    });
  }
};

// Create Organizer or Judge
export const createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name?.trim() || !email?.trim() || !password || !role) {
      return res.status(400).json({
        message: "All fields are required."
      });
    }

    if (!["organizer", "judge"].includes(role)) {
      return res.status(400).json({
        message: "Admin can create only Organizer and Judge accounts."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email is already registered."
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role
    });

    res.status(201).json({
      message: "User created successfully.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email is already registered."
      });
    }

    res.status(500).json({
      message: "User creation failed.",
      error: error.message
    });
  }
};

// Get All Users
export const getAllUsers = async (req, res) => {
  try {
    const { search, role } = req.query;

    const filter = {};

    if (role) {
      filter.role = role;
    }

    if (search?.trim()) {
      filter.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { email: { $regex: search.trim(), $options: "i" } }
      ];
    }

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: users.length,
      users
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch users.",
      error: error.message
    });
  }
};

