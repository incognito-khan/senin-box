// Utility functions to convert between ArrayBuffer and Base64URL

export function base64urlToBuffer(base64url) {
  let base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function bufferToBase64url(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

/**
 * Pre-processes Credential Creation options from server before sending to navigator.credentials.create
 */
export function preProcessRegistrationOptions(options) {
  const publicKey = { ...options.publicKey };

  // Convert challenge
  if (typeof publicKey.challenge === "string") {
    publicKey.challenge = base64urlToBuffer(publicKey.challenge);
  }

  // Convert user ID
  if (publicKey.user && typeof publicKey.user.id === "string") {
    publicKey.user.id = base64urlToBuffer(publicKey.user.id);
  }

  // Convert excludeCredentials if present
  if (publicKey.excludeCredentials) {
    publicKey.excludeCredentials = publicKey.excludeCredentials.map(cred => {
      const copy = { ...cred };
      if (typeof copy.id === "string") {
        copy.id = base64urlToBuffer(copy.id);
      }
      return copy;
    });
  }

  return { ...options, publicKey };
}

/**
 * Post-processes Credential response from navigator.credentials.create before sending to server
 */
export function postProcessRegistrationResponse(credential) {
  const response = credential.response;

  const processed = {
    id: credential.id,
    rawId: bufferToBase64url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: bufferToBase64url(response.clientDataJSON),
      attestationObject: bufferToBase64url(response.attestationObject),
    }
  };

  if (typeof response.getTransports === "function") {
    processed.response.transports = response.getTransports();
  }

  return processed;
}

/**
 * Pre-processes Credential Request options from server before sending to navigator.credentials.get
 */
export function preProcessAuthenticationOptions(options) {
  const publicKey = { ...options.publicKey };

  // Convert challenge
  if (typeof publicKey.challenge === "string") {
    publicKey.challenge = base64urlToBuffer(publicKey.challenge);
  }

  // Convert allowCredentials if present
  if (publicKey.allowCredentials) {
    publicKey.allowCredentials = publicKey.allowCredentials.map(cred => {
      const copy = { ...cred };
      if (typeof copy.id === "string") {
        copy.id = base64urlToBuffer(copy.id);
      }
      return copy;
    });
  }

  return { ...options, publicKey };
}

/**
 * Post-processes Credential response from navigator.credentials.get before sending to server
 */
export function postProcessAuthenticationResponse(credential) {
  const response = credential.response;

  const processed = {
    id: credential.id,
    rawId: bufferToBase64url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: bufferToBase64url(response.clientDataJSON),
      authenticatorData: bufferToBase64url(response.authenticatorData),
      signature: bufferToBase64url(response.signature),
      userHandle: response.userHandle ? bufferToBase64url(response.userHandle) : null,
    }
  };

  return processed;
}
