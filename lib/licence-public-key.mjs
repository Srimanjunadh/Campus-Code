// The public half of the vendor's licence signing key. Licence keys are checked against it.
//
// null means this build does not check licences at all. Run once, on the vendor's PC:
//   node scripts/licence-tool.mjs init
// which keeps the private key outside this repository and writes the public key here.
// Commit this file after that; never commit the private key.
export const LICENCE_PUBLIC_KEY = "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA4BphtIVffSuPHlwrrwAHJWPZFU0n14xUg5fxSBaak3M=\n-----END PUBLIC KEY-----\n";
