// controllers/authController.js
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const { db } = require("../db");
const { sendEmail } = require("../util/email");

const login = async (req, res) => {
  try {
    const { idNumber, password, userDevice } = req.body;
    const { collection, query, where, getDocs } = require("firebase/firestore");

    const q = query(collection(db, "users"), where("idNumber", "==", idNumber));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      console.error("User not found for idNumber:", idNumber);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const userDoc = querySnapshot.docs[0];
    const userData = userDoc.data();

    const validPassword = await bcrypt.compare(password, userData.password);
    if (!validPassword) {
      console.error("Invalid password for idNumber:", idNumber);
      return res.status(401).json({ error: "Invalid credentials" });
    }

    if (userDevice === "mobile") {
      if (userData.role !== "Student") {
        return res.status(403).json({
          error: "Access denied",
          message: "Mobile access is restricted to students only",
        });
      }
    } else if (userDevice === "web") {
      if (userData.role !== "Admin" && userData.role !== "Faculty") {
        return res.status(403).json({
          error: "Access denied",
          message: "Web access is restricted to admin and faculty only",
        });
      }
    } else {
      // If userDevice is not specified or invalid
      return res.status(400).json({
        error: "Invalid request",
        message: "User type must be specified (mobile or web)",
      });
    }

    const token = jwt.sign(
      {
        ...userData,
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );
    delete userData.password;

    res.json({
      token,
      user: userData,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ error: "Login failed" });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { idNumber } = req.body;
    const {
      collection,
      query,
      where,
      getDocs,
      doc,
      updateDoc,
    } = require("firebase/firestore");

    const q = query(collection(db, "users"), where("idNumber", "==", idNumber));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return res.status(404).json({ error: "User not found" });
    }

    const userDoc = querySnapshot.docs[0];
    const userData = userDoc.data();

    if (userData.resetCode && userData.resetCodeExpiry) {
      const now = new Date();
      const expiry = userData.resetCodeExpiry.toDate();

      if (now < expiry) {
        const timeLeftMs = expiry.getTime() - now.getTime();
        const minutes = Math.floor(timeLeftMs / (1000 * 60));
        const seconds = Math.floor((timeLeftMs % (1000 * 60)) / 1000);

        const timeLeftText =
          minutes > 0
            ? `${minutes} minute(s) and ${seconds} second(s)`
            : `${seconds} second(s)`;

        return res.status(400).json({
          error: "Reset code already sent",
          message: `A reset code was already sent to your email. Please check your email or wait ${timeLeftText} before requesting a new code.`,
          timeLeft: {
            minutes: minutes,
            seconds: seconds,
            totalSeconds: Math.floor(timeLeftMs / 1000),
          },
        });
      }
    }

    const resetCode = Array.from({ length: 4 }, () =>
      Math.floor(Math.random() * 10)
    ).join("");
    const resetCodeExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes from now

    const userRef = doc(db, "users", userDoc.id);
    await updateDoc(userRef, {
      resetCode: resetCode,
      resetCodeExpiry: resetCodeExpiry,
    });

    await sendEmail({
      to: userData.email,
      subject: "Password Reset Code",
      text: `Your password reset code is: ${resetCode}\n\nThis code will expire in 5 minutes.\n\nIf you didn't request this reset, please ignore this email.`,
    });

    res.status(200).json({
      message: "Reset code sent to email",
      email: userData.email,
    });
  } catch (error) {
    console.error("Error sending reset code:", error);
    res.status(500).json({ error: "Failed to send reset code" });
  }
};

const verifyResetCode = async (req, res) => {
  try {
    const { idNumber, resetCode } = req.body;
    const { collection, query, where, getDocs } = require("firebase/firestore");

    if (!idNumber || !resetCode) {
      return res
        .status(400)
        .json({ error: "ID Number and reset code are required" });
    }

    const q = query(collection(db, "users"), where("idNumber", "==", idNumber));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return res.status(404).json({ error: "User not found" });
    }

    const userDoc = querySnapshot.docs[0];
    const userData = userDoc.data();

    // Check if reset code exists and matches
    if (!userData.resetCode || userData.resetCode !== resetCode) {
      return res.status(400).json({ error: "Invalid reset code" });
    }

    // Check if reset code has expired
    const now = new Date();
    const expiry = userData.resetCodeExpiry?.toDate();

    if (!expiry || now > expiry) {
      return res.status(400).json({ error: "Reset code has expired" });
    }

    res.status(200).json({
      message: "Reset code verified successfully",
      canResetPassword: true,
    });
  } catch (error) {
    console.error("Error verifying reset code:", error);
    res.status(500).json({ error: "Failed to verify reset code" });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { idNumber, resetCode, newPassword } = req.body;
    const {
      collection,
      query,
      where,
      getDocs,
      doc,
      updateDoc,
    } = require("firebase/firestore");

    if (!idNumber || !resetCode || !newPassword) {
      return res.status(400).json({
        error: "ID Number, reset code, and new password are required",
      });
    }

    const q = query(collection(db, "users"), where("idNumber", "==", idNumber));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return res.status(404).json({ error: "User not found" });
    }

    const userDoc = querySnapshot.docs[0];
    const userData = userDoc.data();

    // Verify reset code again
    if (!userData.resetCode || userData.resetCode !== resetCode) {
      return res.status(400).json({ error: "Invalid reset code" });
    }

    // Check if reset code has expired
    const now = new Date();
    const expiry = userData.resetCodeExpiry?.toDate();

    if (!expiry || now > expiry) {
      return res.status(400).json({ error: "Reset code has expired" });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password and clear reset code
    const userRef = doc(db, "users", userDoc.id);
    await updateDoc(userRef, {
      password: hashedPassword,
      resetCode: null, // Clear the reset code
      resetCodeExpiry: null, // Clear the expiry
    });

    res.status(200).json({ message: "Password reset successfully" });
  } catch (error) {
    console.error("Error resetting password:", error);
    res.status(500).json({ error: "Failed to reset password" });
  }
};

module.exports = {
  login,
  forgotPassword,
  verifyResetCode,
  resetPassword,
};
