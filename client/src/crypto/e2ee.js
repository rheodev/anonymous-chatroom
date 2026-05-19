const ECDH_PARAMS = { name: 'ECDH', namedCurve: 'P-256' };
const AES_PARAMS = { name: 'AES-GCM', length: 256 };

export async function generateKeyPair() {
  const keyPair = await crypto.subtle.generateKey(ECDH_PARAMS, true, ['deriveKey']);
  return keyPair;
}

export async function exportPublicKey(publicKey) {
  const exported = await crypto.subtle.exportKey('jwk', publicKey);
  return exported;
}

export async function importPublicKey(jwk) {
  return crypto.subtle.importKey('jwk', jwk, ECDH_PARAMS, true, []);
}

export async function deriveSharedKey(privateKey, peerPublicKey) {
  return crypto.subtle.deriveKey(
    { name: 'ECDH', public: peerPublicKey },
    privateKey,
    AES_PARAMS,
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptMessage(sharedKey, plaintext) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plaintext);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    sharedKey,
    data
  );
  return {
    iv: Array.from(iv),
    ciphertext: Array.from(new Uint8Array(encrypted))
  };
}

export async function decryptMessage(sharedKey, encryptedData) {
  const iv = new Uint8Array(encryptedData.iv);
  const ciphertext = new Uint8Array(encryptedData.ciphertext);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    sharedKey,
    ciphertext
  );
  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}

export async function encryptBinary(sharedKey, arrayBuffer) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    sharedKey,
    arrayBuffer
  );
  return {
    iv: Array.from(iv),
    ciphertext: Array.from(new Uint8Array(encrypted))
  };
}

export async function decryptBinary(sharedKey, encryptedData) {
  const iv = new Uint8Array(encryptedData.iv);
  const ciphertext = new Uint8Array(encryptedData.ciphertext);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    sharedKey,
    ciphertext
  );
  return decrypted;
}

export class E2EEManager {
  constructor() {
    this.keyPair = null;
    this.peerKeys = new Map();
    this.sharedKeys = new Map();
  }

  async initialize() {
    this.keyPair = await generateKeyPair();
    return exportPublicKey(this.keyPair.publicKey);
  }

  async addPeer(socketId, peerPublicKeyJwk) {
    const peerPublicKey = await importPublicKey(peerPublicKeyJwk);
    this.peerKeys.set(socketId, peerPublicKey);
    const sharedKey = await deriveSharedKey(this.keyPair.privateKey, peerPublicKey);
    this.sharedKeys.set(socketId, sharedKey);
  }

  removePeer(socketId) {
    this.peerKeys.delete(socketId);
    this.sharedKeys.delete(socketId);
  }

  async encryptForAll(plaintext) {
    const payloads = {};
    for (const [socketId, sharedKey] of this.sharedKeys) {
      payloads[socketId] = await encryptMessage(sharedKey, plaintext);
    }
    return payloads;
  }

  async encryptBinaryForPeer(socketId, arrayBuffer) {
    const sharedKey = this.sharedKeys.get(socketId);
    if (!sharedKey) return null;
    return encryptBinary(sharedKey, arrayBuffer);
  }

  async decryptFrom(senderSocketId, encryptedData) {
    const sharedKey = this.sharedKeys.get(senderSocketId);
    if (!sharedKey) throw new Error('No shared key for sender');
    return decryptMessage(sharedKey, encryptedData);
  }

  async decryptBinaryFrom(senderSocketId, encryptedData) {
    const sharedKey = this.sharedKeys.get(senderSocketId);
    if (!sharedKey) throw new Error('No shared key for sender');
    return decryptBinary(sharedKey, encryptedData);
  }

  getPeerIds() {
    return Array.from(this.sharedKeys.keys());
  }

  hasPeer(socketId) {
    return this.sharedKeys.has(socketId);
  }

  reset() {
    this.keyPair = null;
    this.peerKeys.clear();
    this.sharedKeys.clear();
  }
}
