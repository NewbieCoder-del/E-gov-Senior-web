/**
 * Browser-native encryption and decryption using Web Crypto API (AES-GCM).
 * Provides end-to-end client-side data safety for citizen profiles and local storage.
 */

const APP_SECRET = 'egov_secure_vault_aes_key_salt_2026'

async function getEncryptionKey(userId: string): Promise<CryptoKey> {
  const enc = new TextEncoder()
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(APP_SECRET + userId),
    { name: 'PBKDF2' },
    false,
    ['deriveBits', 'deriveKey']
  )
  
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(userId),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

/**
 * Encrypts a plain text string to base64 encrypted data (IV + Ciphertext).
 */
export async function encryptData(text: string, userId: string): Promise<string> {
  if (!text) return ''
  try {
    const key = await getEncryptionKey(userId)
    const enc = new TextEncoder()
    const iv = window.crypto.getRandomValues(new Uint8Array(12))
    const ciphertext = await window.crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv
      },
      key,
      enc.encode(text)
    )
    
    // Combine IV and Ciphertext
    const ivBase64 = btoa(String.fromCharCode(...iv))
    const cipherArray = new Uint8Array(ciphertext)
    const cipherBase64 = btoa(String.fromCharCode(...cipherArray))
    
    return `${ivBase64}:${cipherBase64}`
  } catch (err) {
    console.error('Encryption failed:', err)
    return text
  }
}

/**
 * Decrypts base64 encrypted data back to a plain text string.
 */
export async function decryptData(encryptedStr: string, userId: string): Promise<string> {
  if (!encryptedStr) return ''
  if (!encryptedStr.includes(':')) {
    // Return original if not in encrypted format (fallback for unencrypted legacy data)
    return encryptedStr
  }
  try {
    const [ivBase64, cipherBase64] = encryptedStr.split(':')
    const key = await getEncryptionKey(userId)
    
    const iv = new Uint8Array(
      atob(ivBase64).split('').map(c => c.charCodeAt(0))
    )
    const ciphertext = new Uint8Array(
      atob(cipherBase64).split('').map(c => c.charCodeAt(0))
    )
    
    const decrypted = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv
      },
      key,
      ciphertext
    )
    
    const dec = new TextDecoder()
    return dec.decode(decrypted)
  } catch (err) {
    console.error('Decryption failed:', err)
    return encryptedStr
  }
}
