// SECURITY: CSPRNG만 사용. Math.random() 절대 사용 금지.
// noble은 내부적으로 crypto.getRandomValues()(브라우저) / node:crypto(Node)를 사용하는 CSPRNG입니다.
//
// 실 PQC 구현 — @noble/post-quantum (FIPS 204 ML-DSA, FIPS 205 SLH-DSA).
// 브라우저/Node 양쪽에서 동작하며, 서버(pqcrypto/liboqs)와 상호운용됩니다.
import { ml_dsa44, ml_dsa65, ml_dsa87 } from '@noble/post-quantum/ml-dsa.js';
import { slh_dsa_sha2_128s } from '@noble/post-quantum/slh-dsa.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import type { Algorithm } from '../types';

/** 최소 서명자 인터페이스 (noble ML-DSA / SLH-DSA 공통 표면) */
interface Signer {
  keygen: (seed?: Uint8Array) => { publicKey: Uint8Array; secretKey: Uint8Array };
  sign: (msg: Uint8Array, secretKey: Uint8Array) => Uint8Array;
  verify: (sig: Uint8Array, msg: Uint8Array, publicKey: Uint8Array) => boolean;
}

/** 알고리즘 → noble 서명자 매핑 (NIST 표준명만) */
const SIGNERS: Record<Algorithm, Signer> = {
  'ml-dsa-44': ml_dsa44 as unknown as Signer,
  'ml-dsa-65': ml_dsa65 as unknown as Signer,
  'ml-dsa-87': ml_dsa87 as unknown as Signer,
  'slh-dsa-128s': slh_dsa_sha2_128s as unknown as Signer,
};

function getSigner(algorithm: Algorithm): Signer {
  const signer = SIGNERS[algorithm];
  if (!signer) {
    throw new Error(`지원하지 않는 알고리즘: ${algorithm}`);
  }
  return signer;
}

/** 실 PQC 키 쌍 생성 (CSPRNG) → hex 인코딩 */
export function generateKeyPairHex(algorithm: Algorithm): {
  publicKey: string;
  privateKey: string;
} {
  const { publicKey, secretKey } = getSigner(algorithm).keygen();
  return { publicKey: bytesToHex(publicKey), privateKey: bytesToHex(secretKey) };
}

/** 메시지(hex)에 PQC 서명 → 서명(hex). private key는 절대 반환/전송되지 않음 */
export function signHex(
  algorithm: Algorithm,
  messageHex: string,
  privateKeyHex: string,
): string {
  const sig = getSigner(algorithm).sign(hexToBytes(messageHex), hexToBytes(privateKeyHex));
  return bytesToHex(sig);
}

/** 로컬 PQC 서명 검증 (서버 검증과 동일한 결과를 로컬에서 확인용) */
export function verifyHex(
  algorithm: Algorithm,
  signatureHex: string,
  messageHex: string,
  publicKeyHex: string,
): boolean {
  return getSigner(algorithm).verify(
    hexToBytes(signatureHex),
    hexToBytes(messageHex),
    hexToBytes(publicKeyHex),
  );
}

/** combined_hash 생성 — sha256(pqc_sig_hex + ecdsa_sig_hex). 서버/Python SDK와 동일 규약 */
export function combinedHashHex(pqcSignatureHex: string, ecdsaSignatureHex = ''): string {
  return bytesToHex(sha256(new TextEncoder().encode(pqcSignatureHex + ecdsaSignatureHex)));
}
