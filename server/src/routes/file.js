import express from 'express'
import multer from 'multer'
import { uploadFile, listFiles, getFile, deleteFile } from '../controllers/file.js'
import authenticateWithJwt from '../middleware/authenticateWithJwt.js'
import authoriseFileAccess from '../middleware/authoriseFileAccess.js'

const router = express.Router()
const upload = multer({ storage: multer.memoryStorage() })

router.use(authenticateWithJwt)
router.all('/:id', authoriseFileAccess)

router.get('/', listFiles)
router.post('/', upload.single('file'), uploadFile)

router.get('/:id', getFile)
router.delete('/:id', deleteFile)

export default router