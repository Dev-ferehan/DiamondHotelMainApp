import multer from "multer";
import path from "path";
import fs from "fs";

// uploads folder
const uploadDir = "uploads/guestId";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, {
    recursive: true,
  });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname);

    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed"), false);
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
});

// Keep identity documents outside the public /uploads static directory.
const privateGuestIdDir = path.resolve("private-uploads", "guest-ids");
fs.mkdirSync(privateGuestIdDir, { recursive: true });

const privateGuestIdStorage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, privateGuestIdDir),
  filename: (_req, file, callback) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    callback(null, uniqueName);
  },
});

export const idPhotoUpload = multer({
  storage: privateGuestIdStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});
