
import User from "../models/users.js";
import jwt from "jsonwebtoken";

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};

// Register Participant
export const register = async (req, res) => {
  try {
    const { name, email, password, university, academicDivision } = req.body;

    if (!name?.trim() || !email?.trim() || !password || !university?.trim() || !academicDivision) {
      return res.status(400).json({
        message: "All fields are required."
      });
    }

    if (!["A", "B", "C"].includes(academicDivision)) {
      return res.status(400).json({
        message: "Academic division must be A, B or C."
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
      university: university.trim(),
      academicDivision,
      role: "participant"
    });

    const token = generateToken(user);

    res.status(201).json({
      message: "Registration successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        university: user.university,
        academicDivision: user.academicDivision
      }
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email is already registered."
      });
    }

    res.status(500).json({
      message: "Registration failed.",
      error: error.message
    });
  }
};

// Sign In
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email?.trim() || !password) {
      return res.status(400).json({
        message: "Email and password are required."
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const token = generateToken(user);

    res.status(200).json({
      message: "Sign in successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    res.status(500).json({
      message: "Sign in failed.",
      error: error.message
    });
  }
};
