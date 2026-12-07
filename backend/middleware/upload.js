import path from "path";
import multer from "multer";

const MAX_SIZE = 2 * 1024 * 1024; // 2 MB
const MAX_TASK_IMAGES = 5; // images allowed per upload request (and per task)
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Runs before the file is accepted: checks the extension AND the MIME type
const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const validExtension = ALLOWED_EXTENSIONS.includes(extension);
  const validMime = ALLOWED_MIME_TYPES.includes(file.mimetype);

  if (!validExtension || !validMime) {
    const err = new Error("Only JPG, JPEG, PNG and WEBP images are allowed");
    err.status = 400;
    return cb(err);
  }
  cb(null, true);
};

const upload = multer({
  storage: multer.memoryStorage(), // keep the file in memory, then send it to Cloudinary
  limits: { fileSize: MAX_SIZE, files: 1 },
  fileFilter,
});

// Several images at once (used for task images)
const uploadMany = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE, files: MAX_TASK_IMAGES },
  fileFilter,
});

// A client can fake the extension and MIME type, so also check the real file bytes
const startsWith = (buffer, bytes) => bytes.every((b, i) => buffer[i] === b);

const looksLikeRealImage = (buffer) => {
  if (!buffer || buffer.length < 12) return false;
  const jpeg = startsWith(buffer, [0xff, 0xd8, 0xff]);
  const png = startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const webp = buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  return jpeg || png || webp;
};

// Use this on the route: reads the "image" field and handles every upload error
export const handleImageUpload = (req, res, next) => {
  upload.single("image")(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE")
          return res.status(413).json({ message: "Image is too large. The maximum size is 2 MB." });
        if (err.code === "LIMIT_UNEXPECTED_FILE")
          return res.status(400).json({ message: "Unexpected file field. Use the field name 'image'." });
        return res.status(400).json({ message: err.message });
      }
      // Error from fileFilter (invalid type) or a broken multipart request
      return res.status(err.status || 400).json({ message: err.message });
    }

    if (!req.file)
      return res.status(400).json({ message: "No image uploaded. Send a file in the 'image' field." });

    if (!looksLikeRealImage(req.file.buffer))
      return res.status(400).json({ message: "The file content is not a valid JPG, PNG or WEBP image." });

    next();
  });
};

// Use this on the task image route: reads up to 5 files from the "images" field
export const handleTaskImagesUpload = (req, res, next) => {
  uploadMany.array("images", MAX_TASK_IMAGES)(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE")
          return res.status(413).json({ message: "Each image must be 2 MB or smaller." });
        if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE")
          return res.status(400).json({
            message: `Send at most ${MAX_TASK_IMAGES} images, in a field named 'images'.`,
          });
        return res.status(400).json({ message: err.message });
      }
      return res.status(err.status || 400).json({ message: err.message });
    }

    if (!req.files || req.files.length === 0)
      return res.status(400).json({ message: "No images uploaded. Send files in the 'images' field." });

    if (!req.files.every((file) => looksLikeRealImage(file.buffer)))
      return res.status(400).json({ message: "One of the files is not a valid JPG, PNG or WEBP image." });

    next();
  });
};