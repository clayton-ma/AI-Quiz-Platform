import FileModel from '../models/file.js'

const authoriseFileAccess = async (req, res, next) => {
  try {
    const { id } = req.params

    const fileDoc = await FileModel.findById(id)
    if (!fileDoc) return res.status(404).json({ error: 'File not found' })

    if (
      fileDoc.uploadedBy !== req.user.user_id &&
      !req.user.is_admin
    ) {
      return res.status(403).json({ error: 'Forbidden' })
    }

    req.fileDoc = fileDoc;

    next()
  } catch (err) {
    res.status(500).json({ error: 'File access failed', message: err })
  }
}

export default authoriseFileAccess;