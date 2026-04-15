import dotenv from "dotenv";
import FileModel from "../../../../practical/week3prac/file-upload-server-v1.0.0/src/models/file.js";
import UserModel from "../../../../practical/week3prac/file-upload-server-v1.0.0/src/models/user.js";
import {
  deleteObject,
  uploadObject,
  getFileStream,
} from "../../../../practical/week3prac/file-upload-server-v1.0.0/src/services/files.js";

dotenv.config();

const bucket = process.env.BUCKET_NAME;

export async function getFile(req, res) {
  try {
    // fileDoc is set by the middleware 'authoriseFileAccess'
    const fileDoc = req.fileDoc;

    const stream = await getFileStream(fileDoc.name);

    res.setHeader("Content-Type", fileDoc.contentType);
    res.setHeader("Content-Length", fileDoc.size);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${fileDoc.originalName}"`,
    );

    stream.pipe(res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ errors: "Failed to fetch file" });
  }
}

export async function uploadFile(req, res) {
  try {
    if (!req.file) return res.status(400).json({ errors: "No file uploaded" });

    const objectName = `${Date.now()}-${req.file.originalname}`;

    // Upload to MinIO
    await uploadObject(
      objectName,
      req.file.buffer,
      req.file.size,
      req.file.mimetype,
    );

    // Save metadata in Mongo
    const fileDoc = await FileModel.create({
      name: objectName,
      originalName: req.file.originalname,
      size: req.file.size,
      contentType: req.file.mimetype,
      uploadedBy: req.user.user_id,
      bucket,
    });

    // Update user's total uploaded bytes
    await UserModel.findByIdAndUpdate(req.user.user_id, {
      $inc: { uploaded_bytes: req.file.size },
    });

    res.json({ message: "Upload successful", name: fileDoc.name });
  } catch (err) {
    console.error(err);
    res.status(500).json({ errors: "Upload failed", message: err });
  }
}

export async function listFiles(req, res) {
  console.log(req.user);
  try {
    const query = req.user.is_admin ? {} : { uploadedBy: req.user._id };

    const files = await FileModel.find(query).sort({ createdAt: -1 });

    res.json(files);
  } catch (err) {
    console.errors(err);
    res.status(500).json({ errors: "Failed to list files" });
  }
}

export async function deleteFile(req, res) {
  try {
    const fileDoc = req.fileDoc;
    if (!fileDoc) return res.status(404).json({ errors: "File not found" });

    // Remove from MinIO
    await deleteObject(fileDoc.name);

    // Update uploader's uploaded bytes
    await UserModel.findByIdAndUpdate(fileDoc.uploadedBy, {
      $inc: { uploaded_bytes: -fileDoc.size },
    });

    // Remove metadata
    await fileDoc.deleteOne();

    res.json({ message: "File deleted", name: fileDoc.originalName });
  } catch (err) {
    console.error(err);
    res.status(500).json({ errors: "Failed to delete file" });
  }
}
