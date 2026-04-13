import * as Minio from 'minio'
import dotenv from 'dotenv'

dotenv.config()

const BUCKET = process.env.BUCKET_NAME || 'file-uploads-bucket';
const MC_ENDPOINT = process.env.S3_ENDPOINT || 'localhost';
const S3_ACCESSKEY = process.env.S3_ACCESSKEY || 'minioadmin';
const S3_SECRETKEY = process.env.S3_SECRETKEY || 'minioadmin';
const S3_PORT = process.env.S3_PORT || 'minioadmin';

export const minioClient = new Minio.Client({
  endPoint: MC_ENDPOINT,
  port: S3_PORT,
  useSSL: false,
  accessKey: S3_ACCESSKEY,
  secretKey: S3_SECRETKEY
})

export async function ensureBucket() {
  const exists = await minioClient.bucketExists(BUCKET)
  if (!exists) {
    await minioClient.makeBucket(BUCKET)
    console.log(`Bucket ${BUCKET} created.`)
  } else {
    console.log(`Bucket ${BUCKET} exists.`)
  }
}

export async function getFileStream(objectName) {
  return await minioClient.getObject(BUCKET, objectName)
}

export async function uploadObject(objectName, buffer, size, contentType) {
  await minioClient.putObject(
    BUCKET,
    objectName,
    buffer,
    size,
    { 'Content-Type': contentType }
  )
}

export async function deleteObject(objectName) {
  await minioClient.removeObject(BUCKET, objectName)
}