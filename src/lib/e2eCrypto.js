const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();

const DEVICE_SECRET_KEY = "e2e_device_secret";
const RSA_PRIVATE_KEY = "e2e_rsa_private";
const RSA_PUBLIC_KEY = "e2e_rsa_public";

const toBase64 = (bytes) => {
  let binary = "";
  const uint8 = new Uint8Array(bytes);
  for (let i = 0; i < uint8.length; i += 1) {
    binary += String.fromCharCode(uint8[i]);
  }
  return btoa(binary);
};

const fromBase64 = (value) => {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

// const getOrCreateDeviceSecret = () => {
//   if (typeof window === "undefined") {
//     throw new Error("Crypto is only available in the browser");
//   }

//   let secret = localStorage.getItem(DEVICE_SECRET_KEY);
//   if (!secret) {
//     const random = crypto.getRandomValues(new Uint8Array(32));
//     secret = toBase64(random);
//     localStorage.setItem(DEVICE_SECRET_KEY, secret);
//   }
//   return secret;
// };

const getOrCreateDeviceSecret = () => {
  if (typeof window === "undefined") {
    throw new Error("Crypto is only available in the browser");
  }

  let secret = localStorage.getItem(DEVICE_SECRET_KEY);
  if (!secret) {
    // Generate random secret — it will be saved to server
    // encrypted with KEK via authService.initializeDeviceSecret()
    const random = crypto.getRandomValues(new Uint8Array(32));
    secret = toBase64(random);
    localStorage.setItem(DEVICE_SECRET_KEY, secret);
  }
  return secret;
};

const deriveAesKey = async (scope) => {
  const salt = TEXT_ENCODER.encode(`senin-box:${scope}`);
  const secret = getOrCreateDeviceSecret();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    TEXT_ENCODER.encode(secret),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt,
      iterations: 120000,
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    true, // Make exportable so we can share it
    ["encrypt", "decrypt"],
  );
};

const encodePayload = (nonce, payload) => {
  const nonceBytes = new Uint8Array(nonce);
  const cipherBytes = new Uint8Array(payload);
  const combined = new Uint8Array(nonceBytes.length + cipherBytes.length);
  combined.set(nonceBytes, 0);
  combined.set(cipherBytes, nonceBytes.length);
  return toBase64(combined);
};

const decodePayload = (encoded) => {
  const bytes = fromBase64(encoded);
  const nonce = bytes.slice(0, 12);
  const payload = bytes.slice(12);
  return { nonce, payload };
};

export const e2eCrypto = {
  isAvailable() {
    return typeof window !== "undefined" && !!window.crypto?.subtle;
  },

  async ensureDeviceKey() {
    if (!this.isAvailable()) {
      return null;
    }
    return getOrCreateDeviceSecret();
  },

  async deriveAesKey(scope) {
    return deriveAesKey(scope);
  },

  /**
   * RSA Key Management
   */
  async generateRsaKeyPair() {
    const keyPair = await crypto.subtle.generateKey(
      {
        name: "RSA-OAEP",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true,
      ["encrypt", "decrypt"],
    );

    const publicKeyBuffer = await crypto.subtle.exportKey("spki", keyPair.publicKey);
    const privateKeyBuffer = await crypto.subtle.exportKey("pkcs8", keyPair.privateKey);

    const publicKeyBase64 = toBase64(publicKeyBuffer);
    const privateKeyBase64 = toBase64(privateKeyBuffer);

    localStorage.setItem(RSA_PUBLIC_KEY, publicKeyBase64);
    localStorage.setItem(RSA_PRIVATE_KEY, privateKeyBase64);

    return { publicKey: publicKeyBase64, privateKey: privateKeyBase64 };
  },

  async getStoredPublicKey() {
    return localStorage.getItem(RSA_PUBLIC_KEY);
  },

  async getStoredPrivateKey() {
    const pkBase64 = localStorage.getItem(RSA_PRIVATE_KEY);
    if (!pkBase64) return null;

    return crypto.subtle.importKey(
      "pkcs8",
      fromBase64(pkBase64),
      {
        name: "RSA-OAEP",
        hash: "SHA-256",
      },
      false,
      ["decrypt"],
    );
  },

  async importPublicKey(publicKeyBase64) {
    return crypto.subtle.importKey(
      "spki",
      fromBase64(publicKeyBase64),
      {
        name: "RSA-OAEP",
        hash: "SHA-256",
      },
      false,
      ["encrypt"],
    );
  },

  /**
   * File Encryption/Decryption
   */
  async encryptText(scope, plainText) {
    if (!plainText || !this.isAvailable()) {
      return null;
    }

    const key = await deriveAesKey(scope);
    const nonce = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce },
      key,
      TEXT_ENCODER.encode(plainText),
    );

    return {
      algorithm: "AES-GCM",
      nonce: toBase64(nonce),
      payload: encodePayload(nonce, encrypted),
      keyId: await this.sha256Hex(`scope:${scope}`),
    };
  },

  async decryptText(scope, encryptedContent) {
    if (!encryptedContent || !this.isAvailable()) {
      return null;
    }

    const key = await deriveAesKey(scope);
    const { nonce, payload } = decodePayload(encryptedContent);
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: nonce },
      key,
      payload,
    );

    return TEXT_DECODER.decode(decrypted);
  },

  async encryptFile(scope, file) {
    if (!this.isAvailable()) {
      return {
        encryptedFile: file,
        metadata: null,
      };
    }

    const key = await deriveAesKey(scope);
    const nonce = crypto.getRandomValues(new Uint8Array(12));
    const input = await file.arrayBuffer();
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce },
      key,
      input,
    );

    const encryptedBlob = new Blob([nonce, encrypted], {
      type: "application/octet-stream",
    });

    const encryptedFile = new File([encryptedBlob], file.name, {
      type: "application/octet-stream",
    });

    return {
      encryptedFile,
      metadata: {
        is_encrypted: true,
        encryption_algorithm: "AES-GCM",
        encryption_nonce: toBase64(nonce),
        encryption_key_id: await this.sha256Hex(`scope:${scope}`),
      },
    };
  },

  /**
   * Key Sharing Logic
   */
  async encryptSessionKeyForRecipient(scope, recipientPublicKeyBase64) {
    const aesKey = await deriveAesKey(scope);
    const rawAesKey = await crypto.subtle.exportKey("raw", aesKey);
    const recipientKey = await this.importPublicKey(recipientPublicKeyBase64);

    const encrypted = await crypto.subtle.encrypt(
      { name: "RSA-OAEP" },
      recipientKey,
      rawAesKey,
    );

    return toBase64(encrypted);
  },

  async decryptSessionKey(encryptedSessionKeyBase64) {
    const privateKey = await this.getStoredPrivateKey();
    if (!privateKey) throw new Error("No private key found on this device");

    const decrypted = await crypto.subtle.decrypt(
      { name: "RSA-OAEP" },
      privateKey,
      fromBase64(encryptedSessionKeyBase64),
    );

    return crypto.subtle.importKey(
      "raw",
      decrypted,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"],
    );
  },

  async importRawKey(base64Key) {
    return crypto.subtle.importKey(
      "raw",
      fromBase64(base64Key),
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"],
    );
  },

  async decryptFileWithKey(aesKey, encryptedFileBuffer) {
    const bytes = new Uint8Array(encryptedFileBuffer);
    const nonce = bytes.slice(0, 12);
    const payload = bytes.slice(12);

    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: nonce },
      aesKey,
      payload,
    );

    return decrypted;
  },

  async sha256Hex(text) {
    const hash = await crypto.subtle.digest("SHA-256", TEXT_ENCODER.encode(text));
    const bytes = new Uint8Array(hash);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  },

  async discoverKey(file, user) {
    if (!file?.encryption_key_id) return null;

    // userId as derived by discoverKey via `??` operator
    const userId = user?.id ?? user?.userId ?? user?.user_id ?? "";
    const userEmail = user?.email ?? "";
    const userJSON = JSON.stringify(user ?? {});

    // userId as derived by organizationService/familyService via `||` operator
    // (differs when id=0 which is falsy in JS — falls back to email)
    const userIdOr = user?.id || user?.email || "anon";

    const folderStr =
      file.folder != null ? String(file.folder) : "root";
    const folderIdStr =
      file.folder_id != null ? String(file.folder_id) : folderStr;

    // ── Exact-scope candidates ──────────────────────────────────────────────
    const exactScopes = [
      // Current user via ?? (discoverKey)
      `file:personal:${folderStr}:${userId}`,
      `file:organization:${folderStr}:${userId}`,
      `file:family:${folderStr}:${userId}`,
      `file::${folderStr}:${userId}`,
      `file:personal:${folderStr}:${userEmail}`,
      `file:organization:${folderStr}:${userEmail}`,
      `file:family:${folderStr}:${userEmail}`,
      // Current user via || (organizationService upload pattern)
      `file:personal:${folderStr}:${userIdOr}`,
      `file:organization:${folderStr}:${userIdOr}`,
      `file:family:${folderStr}:${userIdOr}`,
      // With folder_id field instead of folder FK
      `file:personal:${folderIdStr}:${userId}`,
      `file:organization:${folderIdStr}:${userId}`,
      `file:family:${folderIdStr}:${userId}`,
      `file:personal:${folderIdStr}:${userIdOr}`,
      `file:organization:${folderIdStr}:${userIdOr}`,
      `file:family:${folderIdStr}:${userIdOr}`,
    ];

    for (const scope of exactScopes) {
      if (
        (await this.sha256Hex(`scope:${scope}`)) === file.encryption_key_id
      ) {
        console.log("e2eCrypto: EXACT scope match:", scope);
        return await this.deriveAesKey(scope);
      }
    }

    // ── Broader brute-force fallback ────────────────────────────────────────
    const storageTypes = ["personal", "organization", "family", ""];
    const folderIds = [folderStr, folderIdStr, "root", "null", "undefined", "0"];
    const userIdentities = [userId, userEmail, userIdOr, userJSON, "anon"];
    const baseCandidates = ["personal", "file", "encryption", "default"];

    for (const type of storageTypes) {
      for (const fId of folderIds) {
        for (const identity of userIdentities) {
          baseCandidates.push(`file:${type}:${fId}:${identity}`);
          if (type === "") baseCandidates.push(`file::${fId}:${identity}`);
        }
      }
    }

    baseCandidates.push(
      userId,
      userEmail,
      userIdOr,
      `file:personal:${userId}`,
      `file:personal:${userEmail}`,
      `file:personal:${userIdOr}`,
    );

    const candidates = [...new Set(baseCandidates)];
    console.log(
      `e2eCrypto: Brute-forcing ${candidates.length} patterns for key_id: ${file.encryption_key_id}`,
    );

    for (const scope of candidates) {
      if (
        (await this.sha256Hex(`scope:${scope}`)) === file.encryption_key_id
      ) {
        console.log("e2eCrypto: Brute-force match (prefixed):", scope);
        return await this.deriveAesKey(scope);
      }
      if ((await this.sha256Hex(scope)) === file.encryption_key_id) {
        console.log("e2eCrypto: Brute-force match (raw):", scope);
        return await this.deriveAesKey(scope);
      }
    }

    console.warn(
      "e2eCrypto: No matching scope found for key_id:",
      file.encryption_key_id,
    );
    return null;
  },

  async deriveKEK(password, userId) {
    // Key Encryption Key — derived from password, used to wrap/unwrap device secret
    const encoder = new TextEncoder();
    const salt = encoder.encode(`senin-box-kek:${userId}`);

    const baseKey = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt,
        iterations: 200000,
      },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  },

  async encryptDeviceSecretWithKEK(deviceSecret, kek) {
    // Wrap the device secret with the KEK for server storage
    const encoder = new TextEncoder();
    const nonce = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce },
      kek,
      encoder.encode(deviceSecret)
    );

    // Combine nonce + encrypted as base64
    const combined = new Uint8Array(12 + encrypted.byteLength);
    combined.set(nonce, 0);
    combined.set(new Uint8Array(encrypted), 12);
    return btoa(String.fromCharCode(...combined));
  },

  async decryptDeviceSecretWithKEK(encryptedDeviceSecret, kek) {
    // Unwrap the device secret from server using KEK
    const combined = Uint8Array.from(
      atob(encryptedDeviceSecret),
      (c) => c.charCodeAt(0)
    );
    const nonce = combined.slice(0, 12);
    const payload = combined.slice(12);

    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: nonce },
      kek,
      payload
    );

    return new TextDecoder().decode(decrypted);
  },
};

