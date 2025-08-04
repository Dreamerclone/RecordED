const {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} = require("firebase/storage");
const { storage, db } = require("../db");
const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed!"), false);
    }
  },
});

const uploadProfilePicture = async (req, res) => {
  try {
    const file = req.file;
    const { idNumber } = req.params;

    if (!file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // Create a reference to the file location in Firebase Storage
    const fileName = `profile-pictures/${idNumber}-${Date.now()}.${file.originalname
      .split(".")
      .pop()}`;
    const storageRef = ref(storage, fileName);

    // Upload the file
    const snapshot = await uploadBytes(storageRef, file.buffer, {
      contentType: file.mimetype,
    });

    // Get the download URL
    const downloadURL = await getDownloadURL(snapshot.ref);

    // Update student record with the image URL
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

    if (!querySnapshot.empty) {
      const studentDoc = querySnapshot.docs[0];
      const studentRef = doc(db, "users", studentDoc.id);
      await updateDoc(studentRef, { profilePictureUrl: downloadURL });

      res.json({
        message: "Profile picture uploaded successfully",
        profilePictureUrl: downloadURL,
      });
    } else {
      res.status(404).json({ error: "Student not found" });
    }
  } catch (error) {
    console.error("Error uploading profile picture:", error);
    res.status(500).json({ error: "Error uploading profile picture" });
  }
};

const deleteProfilePicture = async (req, res) => {
  try {
    const { idNumber } = req.params;

    // Update student record to remove profile picture URL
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

    if (!querySnapshot.empty) {
      const studentDoc = querySnapshot.docs[0];
      const studentRef = doc(db, "users", studentDoc.id);
      await updateDoc(studentRef, { profilePictureUrl: null });

      res.json({ message: "Profile picture removed successfully" });
    } else {
      res.status(404).json({ error: "Student not found" });
    }
  } catch (error) {
    console.error("Error removing profile picture:", error);
    res.status(500).json({ error: "Error removing profile picture" });
  }
};

module.exports = { uploadProfilePicture, deleteProfilePicture, upload };
