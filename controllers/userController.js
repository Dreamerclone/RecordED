"use strict";

const { db } = require("../db");
const User = require("../models/user");
const bcrypt = require("bcrypt");

const addUser = async (req, res) => {
  try {
    const data = req.body;
    const user = req.user; // Assuming user is set by authentication middleware

    if (!data.idNumber || !data.password) {
      return res.status(400).send("ID Number and Password are required");
    }

    // Check if user with same idNumber already exists
    const {
      collection,
      query,
      where,
      getDocs,
      doc,
      setDoc,
    } = require("firebase/firestore");
    const q = query(
      collection(db, "users"),
      where("idNumber", "==", data.idNumber)
    );
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      return res.status(409).send("User with this ID Number already exists");
    }

    const password = data.password;
    const hash = await bcrypt.hash(password, 10);
    data.password = hash;

    const docRef = doc(collection(db, "users"));
    await setDoc(docRef, data);
    res.send("User added successfully");
  } catch (error) {
    console.error("Error adding user:", error);
    res.status(400).send("Error adding user");
  }
};

const getUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { collection, query, where, getDocs } = require("firebase/firestore");
    const q = query(collection(db, "users"), where("idNumber", "==", id));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      const studentDoc = querySnapshot.docs[0];
      res.status(200).json({
        documentId: studentDoc.id,
        ...studentDoc.data(),
      });
    } else {
      res.status(404).send("User not found");
    }
  } catch (error) {
    console.error("Error getting user:", error);
    res.status(400).send("Error getting user");
  }
};

const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const data = req.body;
    const {
      collection,
      query,
      where,
      getDocs,
      doc,
      updateDoc,
    } = require("firebase/firestore");

    const q = query(collection(db, "users"), where("idNumber", "==", id));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      const studentDoc = querySnapshot.docs[0];
      const studentRef = doc(db, "users", studentDoc.id);
      await updateDoc(studentRef, data);
      res.send("User updated successfully");
    } else {
      res.status(404).send("User not found");
    }
  } catch (error) {
    console.error("Error updating user:", error);
    res.status(400).send("Error updating user");
  }
};

module.exports = {
  addUser,
  getUser,
  updateUser,
};
