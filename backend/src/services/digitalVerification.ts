import { S3 } from 'aws-sdk';
import crypto from 'crypto';

const s3 = new S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1',
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET || 'web3bay-digital';

/**
 * Generate a signed URL for digital file download
 * @param fileKey S3 object key
 * @param expiresIn Expiration time in seconds (default 24 hours)
 * @returns Signed URL
 */
export async function generateSignedDownloadUrl(
  fileKey: string,
  expiresIn: number = 86400 // 24 hours
): Promise<string> {
  try {
    const url = await s3.getSignedUrlPromise('getObject', {
      Bucket: BUCKET_NAME,
      Key: fileKey,
      Expires: expiresIn,
    });

    return url;
  } catch (error) {
    console.error('Error generating signed URL:', error);
    throw new Error('Failed to generate download URL');
  }
}

/**
 * Verify digital file download
 * @param fileKey S3 object key
 * @param userId User ID who downloaded
 * @returns Verification result
 */
export async function verifyDigitalDownload(
  fileKey: string,
  userId: string
): Promise<{ verified: boolean; downloadUrl?: string }> {
  try {
    // Check if file exists
    await s3.headObject({
      Bucket: BUCKET_NAME,
      Key: fileKey,
    }).promise();

    // Generate signed URL
    const downloadUrl = await generateSignedDownloadUrl(fileKey);

    // Record download (could be stored in database)
    // await recordDownload(fileKey, userId);

    return {
      verified: true,
      downloadUrl,
    };
  } catch (error) {
    console.error('Error verifying digital download:', error);
    return { verified: false };
  }
}

/**
 * Upload digital file to S3
 */
export async function uploadDigitalFile(
  file: Buffer,
  fileName: string,
  contentType: string
): Promise<{ fileKey: string; url: string }> {
  try {
    const fileKey = `digital/${crypto.randomUUID()}/${fileName}`;

    await s3.putObject({
      Bucket: BUCKET_NAME,
      Key: fileKey,
      Body: file,
      ContentType: contentType,
    }).promise();

    const url = await generateSignedDownloadUrl(fileKey);

    return { fileKey, url };
  } catch (error) {
    console.error('Error uploading digital file:', error);
    throw new Error('Failed to upload file');
  }
}

